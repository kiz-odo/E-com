import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { auth as firebaseAuth, db } from '../config/firebase';
import { COLLECTIONS, LOW_STOCK_THRESHOLD } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { paginate } from '../utils/helpers';

/**
 * @description Get sales analytics
 */
export const getAnalytics = async (req: Request, res: Response): Promise<void> => {
    try {
        const { period = 'daily' } = req.query;

        if (!['daily', 'weekly', 'monthly'].includes(period as string)) {
            sendError(res, 'Period must be daily, weekly, or monthly', 400);
            return;
        }

        const now = new Date();
        let startDate: Date;

        switch (period) {
            case 'weekly':
                startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                break;
            case 'monthly':
                startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                break;
            default: // daily
                startDate = new Date(now);
                startDate.setHours(0, 0, 0, 0);
        }

        const ordersSnapshot = await db.collection(COLLECTIONS.ORDERS)
            .where('createdAt', '>=', startDate.toISOString())
            .get();
        const filteredOrders = ordersSnapshot.docs.map((doc: admin.firestore.QueryDocumentSnapshot) => doc.data());



        const nonCancelledOrders = filteredOrders.filter(o => o.status !== 'cancelled');
        const totalSales = nonCancelledOrders
            .reduce((sum, o) => sum + ((o.totalAmount as number) || 0), 0);
        const totalOrders = filteredOrders.length;
        const completedOrders = filteredOrders.filter(o => o.status === 'delivered').length;
        const pendingOrders = filteredOrders.filter(o => o.status === 'pending').length;
        const cancelledOrders = filteredOrders.filter(o => o.status === 'cancelled').length;
        const avgOrderValue = nonCancelledOrders.length > 0 ? totalSales / nonCancelledOrders.length : 0;

        // Product popularity
        const productCount: Record<string, { name: string; count: number; revenue: number }> = {};
        filteredOrders.forEach(order => {
            ((order.items as Record<string, unknown>[]) || []).forEach((item: Record<string, unknown>) => {
                const pid = item.productId as string;
                if (!productCount[pid]) {
                    productCount[pid] = { name: item.productName_en as string, count: 0, revenue: 0 };
                }
                productCount[pid].count += item.quantity as number;
                productCount[pid].revenue += item.totalPrice as number;
            });
        });

        const topProducts = Object.entries(productCount)
            .map(([id, data]) => ({ productId: id, ...data }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10);

        // Get total registered users
        const usersSnapshot = await db.collection(COLLECTIONS.USERS).get();

        sendSuccess(res, {
            period,
            totalSales,
            totalOrders,
            completedOrders,
            pendingOrders,
            cancelledOrders,
            averageOrderValue: Math.round(avgOrderValue),
            totalUsers: usersSnapshot.size,
            topProducts,
        }, 'Analytics retrieved');
    } catch (error) {
        sendError(res, 'Failed to get analytics', 500);
    }
};

/**
 * @description Get all users (Admin)
 */
export const getUsers = async (req: Request, res: Response): Promise<void> => {
    try {
        const { page = '1', limit = '20', role } = req.query;

        if (role && !['customer', 'admin', 'driver'].includes(role as string)) {
            sendError(res, 'Role must be customer, admin, or driver', 400);
            return;
        }

        let query: admin.firestore.Query = db.collection(COLLECTIONS.USERS);
        if (role) {
            query = query.where('role', '==', role);
        }

        const snapshot = await query.get();
        const users = snapshot.docs.map((doc: admin.firestore.QueryDocumentSnapshot) => doc.data());
        users.sort((a: Record<string, unknown>, b: Record<string, unknown>) =>
            new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime()
        );

        const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
        const result = paginate(users, pageNum, limitNum);

        sendSuccess(res, result.data, 'Users retrieved', 200, {
            page: pageNum,
            limit: limitNum,
            total: result.total,
            totalPages: result.totalPages,
        });
    } catch (error) {
        sendError(res, 'Failed to get users', 500);
    }
};

/**
 * @description Generate invoice data for an order
 */
export const generateInvoice = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderId } = req.params;
        const orderDoc = await db.collection(COLLECTIONS.ORDERS).doc(orderId).get();

        if (!orderDoc.exists) {
            sendError(res, 'Order not found', 404);
            return;
        }

        const order = orderDoc.data()!;

        const invoice = {
            invoiceNumber: `INV-${orderId.slice(0, 8).toUpperCase()}`,
            date: order.createdAt,
            customerName: order.userName,
            customerPhone: order.userPhone,
            deliveryAddress: order.deliveryAddress,
            items: order.items,
            subtotal: order.subtotal,
            deliveryFee: order.deliveryFee,
            discount: order.discount,
            loyaltyDiscount: order.loyaltyPointsDiscount || 0,
            totalAmount: order.totalAmount,
            paymentMethod: order.paymentMethod,
            paymentStatus: order.paymentStatus,
            orderStatus: order.status,
        };

        sendSuccess(res, invoice, 'Invoice generated');
    } catch (error) {
        sendError(res, 'Failed to generate invoice', 500);
    }
};

/**
 * @description Get dashboard summary
 */
export const getDashboardSummary = async (req: Request, res: Response): Promise<void> => {
    try {
        const [ordersSnap, productsSnap, usersSnap] = await Promise.all([
            db.collection(COLLECTIONS.ORDERS).get(),
            db.collection(COLLECTIONS.PRODUCTS).get(),
            db.collection(COLLECTIONS.USERS).get(),
        ]);

        const orders = ordersSnap.docs.map((doc: admin.firestore.QueryDocumentSnapshot) => doc.data());
        const today = new Date().toISOString().split('T')[0];
        const todayOrders = orders.filter((o: Record<string, unknown>) => (o.createdAt as string)?.startsWith(today));

        const nonCancelledOrders = orders.filter((o: Record<string, unknown>) => o.status !== 'cancelled');
        const totalSales = nonCancelledOrders.reduce((sum: number, o: Record<string, unknown>) => sum + ((o.totalAmount as number) || 0), 0);
        const completedOrders = orders.filter((o: Record<string, unknown>) => o.status === 'delivered').length;
        const cancelledOrders = orders.filter((o: Record<string, unknown>) => o.status === 'cancelled').length;
        const avgOrderValue = nonCancelledOrders.length > 0 ? totalSales / nonCancelledOrders.length : 0;

        // Top products by revenue
        const productCount: Record<string, { name: string; count: number; revenue: number }> = {};
        orders.forEach((order: Record<string, unknown>) => {
            ((order.items as Record<string, unknown>[]) || []).forEach((item: Record<string, unknown>) => {
                const pid = item.productId as string;
                if (!productCount[pid]) {
                    productCount[pid] = { name: (item.productName_en || item.productName) as string, count: 0, revenue: 0 };
                }
                productCount[pid].count += (item.quantity as number) || 0;
                productCount[pid].revenue += (item.totalPrice as number) || 0;
            });
        });
        const topProducts = Object.values(productCount)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5);

        // Recent orders sorted by date
        const recentOrders = [...orders]
            .sort((a, b) => new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime())
            .slice(0, 5)
            .map((o: Record<string, unknown>) => ({
                id: o.id as string,
                customerName: (o.userName || o.userEmail || 'Customer') as string,
                total: (o.totalAmount as number) || 0,
                status: o.status as string,
                createdAt: o.createdAt as string,
            }));

        const lowStockProducts = productsSnap.docs
            .map((doc: admin.firestore.QueryDocumentSnapshot) => doc.data())
            .filter((p: Record<string, unknown>) => (p.stock as number) < LOW_STOCK_THRESHOLD && p.isActive)
            .map((p: Record<string, unknown>) => ({ id: p.id, name_en: p.name_en, stock: p.stock }));

        sendSuccess(res, {
            totalProducts: productsSnap.size,
            totalUsers: usersSnap.size,
            totalOrders: ordersSnap.size,
            todayOrders: todayOrders.length,
            todayRevenue: todayOrders
                .filter((o: Record<string, unknown>) => o.status !== 'cancelled')
                .reduce((sum: number, o: Record<string, unknown>) => sum + ((o.totalAmount as number) || 0), 0),
            pendingOrders: orders.filter((o: Record<string, unknown>) => o.status === 'pending').length,
            totalSales,
            completedOrders,
            cancelledOrders,
            avgOrderValue: Math.round(avgOrderValue),
            topProducts,
            recentOrders,
            lowStockProducts,
        }, 'Dashboard summary');
    } catch (error) {
        sendError(res, 'Failed to get dashboard', 500);
    }
};

/**
 * @description Update user role (Admin)
 */
export const updateUserRole = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        const validRoles = ['customer', 'admin', 'driver'];
        if (!role || !validRoles.includes(role)) {
            sendError(res, `role must be one of: ${validRoles.join(', ')}`, 400);
            return;
        }

        // Prevent admin from changing own role
        if (userId === req.user?.uid) {
            sendError(res, 'Cannot change your own role', 400);
            return;
        }

        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();
        if (!userDoc.exists) {
            sendError(res, 'User not found', 404);
            return;
        }

        await db.collection(COLLECTIONS.USERS).doc(userId).update({
            role,
            updatedAt: new Date().toISOString(),
        });

        // Keep Firebase custom claims in sync so `authenticate` can enforce role-based access.
        await firebaseAuth.setCustomUserClaims(userId, { role });

        sendSuccess(res, { uid: userId, role }, `User role updated to ${role}`);
    } catch (error) {
        sendError(res, 'Failed to update user role', 500);
    }
};

/**
 * @description Activate or deactivate a user (Admin)
 */
export const toggleUserActive = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== 'boolean') {
            sendError(res, 'isActive must be a boolean', 400);
            return;
        }

        // Prevent admin from deactivating themselves
        if (userId === req.user?.uid && !isActive) {
            sendError(res, 'Cannot deactivate your own account', 400);
            return;
        }

        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();
        if (!userDoc.exists) {
            sendError(res, 'User not found', 404);
            return;
        }

        await db.collection(COLLECTIONS.USERS).doc(userId).update({
            isActive,
            updatedAt: new Date().toISOString(),
        });

        sendSuccess(res, { uid: userId, isActive }, `User ${isActive ? 'activated' : 'deactivated'}`);
    } catch (error) {
        sendError(res, 'Failed to update user status', 500);
    }
};
