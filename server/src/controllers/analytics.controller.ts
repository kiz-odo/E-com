import { Request, Response } from 'express';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import logger from '../config/logger';

/**
 * Enhanced Analytics Controller.
 * Provides detailed revenue, customer, product, and delivery analytics.
 */

/**
 * Revenue analytics with trends and payment method breakdown.
 */
export const getRevenueAnalytics = async (req: Request, res: Response): Promise<void> => {
    try {
        const { period = 'daily', days = '30' } = req.query;
        const daysNum = Math.min(parseInt(days as string, 10) || 30, 365);
        const startDate = new Date(Date.now() - daysNum * 24 * 60 * 60 * 1000);

        const ordersSnap = await db.collection(COLLECTIONS.ORDERS).get();
        const orders = ordersSnap.docs.map(doc => doc.data());
        const filteredOrders = orders.filter(o =>
            o.status !== 'cancelled' && new Date(o.createdAt) >= startDate
        );

        // Revenue by time period
        const revenueByPeriod: Record<string, { revenue: number; orders: number }> = {};
        for (const order of filteredOrders) {
            const date = new Date(order.createdAt);
            let key: string;
            if (period === 'monthly') {
                key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            } else if (period === 'weekly') {
                const weekStart = new Date(date);
                weekStart.setDate(date.getDate() - date.getDay());
                key = weekStart.toISOString().split('T')[0];
            } else {
                key = date.toISOString().split('T')[0];
            }
            if (!revenueByPeriod[key]) revenueByPeriod[key] = { revenue: 0, orders: 0 };
            revenueByPeriod[key].revenue += order.totalAmount || 0;
            revenueByPeriod[key].orders++;
        }

        // Revenue by payment method
        const byPaymentMethod: Record<string, number> = {};
        for (const order of filteredOrders) {
            const method = order.paymentMethod || 'unknown';
            byPaymentMethod[method] = (byPaymentMethod[method] || 0) + (order.totalAmount || 0);
        }

        const totalRevenue = filteredOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
        const avgOrderValue = filteredOrders.length > 0 ? totalRevenue / filteredOrders.length : 0;

        // Growth rate (compare current half vs previous half)
        const midpoint = new Date(startDate.getTime() + (Date.now() - startDate.getTime()) / 2);
        const firstHalf = filteredOrders.filter(o => new Date(o.createdAt) < midpoint);
        const secondHalf = filteredOrders.filter(o => new Date(o.createdAt) >= midpoint);
        const firstRevenue = firstHalf.reduce((s, o) => s + (o.totalAmount || 0), 0);
        const secondRevenue = secondHalf.reduce((s, o) => s + (o.totalAmount || 0), 0);
        const growthRate = firstRevenue > 0 ? ((secondRevenue - firstRevenue) / firstRevenue * 100) : 0;

        sendSuccess(res, {
            period,
            days: daysNum,
            totalRevenue: Math.round(totalRevenue),
            totalOrders: filteredOrders.length,
            avgOrderValue: Math.round(avgOrderValue),
            growthRate: Math.round(growthRate * 10) / 10,
            revenueByPeriod: Object.entries(revenueByPeriod)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([date, data]) => ({ date, ...data })),
            byPaymentMethod,
        }, 'Revenue analytics retrieved');
    } catch (error: unknown) {
        logger.error('Analytics: Revenue error', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to get revenue analytics', 500);
    }
};

/**
 * Customer analytics: new vs returning, CLV, retention.
 */
export const getCustomerAnalytics = async (_req: Request, res: Response): Promise<void> => {
    try {
        const [usersSnap, ordersSnap] = await Promise.all([
            db.collection(COLLECTIONS.USERS).where('role', '==', 'customer').get(),
            db.collection(COLLECTIONS.ORDERS).get(),
        ]);

        const users = usersSnap.docs.map(doc => doc.data());
        const orders = ordersSnap.docs.map(doc => doc.data());

        // Orders per user
        const userOrders: Record<string, { count: number; totalSpend: number; name: string }> = {};
        for (const order of orders) {
            if (order.status === 'cancelled') continue;
            if (!userOrders[order.userId]) {
                userOrders[order.userId] = { count: 0, totalSpend: 0, name: order.userName || 'Unknown' };
            }
            userOrders[order.userId].count++;
            userOrders[order.userId].totalSpend += order.totalAmount || 0;
        }

        const usersWithOrders = Object.values(userOrders);
        const returningCustomers = usersWithOrders.filter(u => u.count > 1).length;
        const totalCustomersWithOrders = usersWithOrders.length;
        const retentionRate = totalCustomersWithOrders > 0
            ? (returningCustomers / totalCustomersWithOrders * 100)
            : 0;

        const avgCLV = usersWithOrders.length > 0
            ? usersWithOrders.reduce((sum, u) => sum + u.totalSpend, 0) / usersWithOrders.length
            : 0;

        // Top 10 customers by spend
        const topCustomers = usersWithOrders
            .sort((a, b) => b.totalSpend - a.totalSpend)
            .slice(0, 10)
            .map(u => ({
                name: u.name,
                orders: u.count,
                totalSpend: Math.round(u.totalSpend),
            }));

        // New customers by month (last 6 months)
        const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
        const newUsersByMonth: Record<string, number> = {};
        for (const user of users) {
            if (!user.createdAt || new Date(user.createdAt) < sixMonthsAgo) continue;
            const month = new Date(user.createdAt).toISOString().slice(0, 7);
            newUsersByMonth[month] = (newUsersByMonth[month] || 0) + 1;
        }

        sendSuccess(res, {
            totalCustomers: users.length,
            customersWithOrders: totalCustomersWithOrders,
            returningCustomers,
            retentionRate: Math.round(retentionRate * 10) / 10,
            avgCustomerLifetimeValue: Math.round(avgCLV),
            topCustomers,
            newUsersByMonth: Object.entries(newUsersByMonth)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([month, count]) => ({ month, count })),
        }, 'Customer analytics retrieved');
    } catch (error: unknown) {
        logger.error('Analytics: Customer error', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to get customer analytics', 500);
    }
};

/**
 * Product analytics: top/bottom sellers, category breakdown, stock turnover.
 */
export const getProductAnalytics = async (_req: Request, res: Response): Promise<void> => {
    try {
        const [productsSnap, ordersSnap, categoriesSnap] = await Promise.all([
            db.collection(COLLECTIONS.PRODUCTS).get(),
            db.collection(COLLECTIONS.ORDERS).get(),
            db.collection(COLLECTIONS.CATEGORIES).get(),
        ]);

        const products = productsSnap.docs.map(doc => doc.data());
        const orders = ordersSnap.docs.map(doc => doc.data());
        const categories = categoriesSnap.docs.map(doc => doc.data());

        // Product sales aggregation
        const productSales: Record<string, { name: string; quantity: number; revenue: number; category: string }> = {};
        for (const order of orders) {
            if (order.status === 'cancelled') continue;
            for (const item of order.items || []) {
                if (!productSales[item.productId]) {
                    productSales[item.productId] = {
                        name: item.productName_en,
                        quantity: 0,
                        revenue: 0,
                        category: '',
                    };
                }
                productSales[item.productId].quantity += item.quantity || 0;
                productSales[item.productId].revenue += item.totalPrice || 0;
            }
        }

        // Enrich with category info
        for (const product of products) {
            if (productSales[product.id]) {
                productSales[product.id].category = product.categoryId || '';
            }
        }

        const salesArray = Object.entries(productSales)
            .map(([id, data]) => ({ productId: id, ...data }));

        const topSelling = [...salesArray].sort((a, b) => b.revenue - a.revenue).slice(0, 10);
        const leastSelling = [...salesArray].sort((a, b) => a.revenue - b.revenue).slice(0, 10);

        // Products never ordered
        const orderedProductIds = new Set(Object.keys(productSales));
        const neverOrdered = products
            .filter(p => p.isActive && !orderedProductIds.has(p.id))
            .map(p => ({ id: p.id, name: p.name_en, stock: p.stock }));

        // Category revenue breakdown
        const categoryRevenue: Record<string, { name: string; revenue: number; orders: number }> = {};
        const categoryMap = new Map(categories.map(c => [c.id, c.name_en]));
        for (const sale of salesArray) {
            const catName = categoryMap.get(sale.category) || 'Uncategorized';
            if (!categoryRevenue[catName]) categoryRevenue[catName] = { name: catName, revenue: 0, orders: 0 };
            categoryRevenue[catName].revenue += sale.revenue;
            categoryRevenue[catName].orders += sale.quantity;
        }

        sendSuccess(res, {
            totalProducts: products.length,
            activeProducts: products.filter(p => p.isActive).length,
            topSelling,
            leastSelling,
            neverOrdered,
            categoryBreakdown: Object.values(categoryRevenue).sort((a, b) => b.revenue - a.revenue),
        }, 'Product analytics retrieved');
    } catch (error: unknown) {
        logger.error('Analytics: Product error', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to get product analytics', 500);
    }
};

/**
 * Delivery analytics: slot distribution, area breakdown, driver performance.
 */
export const getDeliveryAnalytics = async (_req: Request, res: Response): Promise<void> => {
    try {
        const ordersSnap = await db.collection(COLLECTIONS.ORDERS).get();
        const orders = ordersSnap.docs.map(doc => doc.data());
        const nonCancelled = orders.filter(o => o.status !== 'cancelled');

        // Orders by delivery slot
        const bySlot: Record<string, number> = { morning: 0, afternoon: 0, evening: 0 };
        for (const order of nonCancelled) {
            const slot = order.deliverySlot?.slot || 'unknown';
            bySlot[slot] = (bySlot[slot] || 0) + 1;
        }

        // Orders by city
        const byCity: Record<string, number> = {};
        for (const order of nonCancelled) {
            const city = order.deliveryAddress?.city || 'Unknown';
            byCity[city] = (byCity[city] || 0) + 1;
        }

        // Driver performance
        const driverStats: Record<string, { deliveries: number; totalOrders: number }> = {};
        for (const order of orders) {
            if (!order.driverId) continue;
            if (!driverStats[order.driverId]) {
                driverStats[order.driverId] = { deliveries: 0, totalOrders: 0 };
            }
            driverStats[order.driverId].totalOrders++;
            if (order.status === 'delivered') driverStats[order.driverId].deliveries++;
        }

        // Delivery success rate
        const delivered = orders.filter(o => o.status === 'delivered').length;
        const successRate = orders.length > 0 ? (delivered / orders.length * 100) : 0;

        // Average delivery time (order created to delivered)
        const deliveryTimes: number[] = [];
        for (const order of orders.filter(o => o.status === 'delivered')) {
            if (order.createdAt && order.updatedAt) {
                const diff = new Date(order.updatedAt).getTime() - new Date(order.createdAt).getTime();
                deliveryTimes.push(diff / (1000 * 60 * 60)); // hours
            }
        }
        const avgDeliveryHours = deliveryTimes.length > 0
            ? deliveryTimes.reduce((a, b) => a + b, 0) / deliveryTimes.length
            : 0;

        sendSuccess(res, {
            totalDelivered: delivered,
            successRate: Math.round(successRate * 10) / 10,
            avgDeliveryTimeHours: Math.round(avgDeliveryHours * 10) / 10,
            bySlot,
            topCities: Object.entries(byCity)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10)
                .map(([city, count]) => ({ city, count })),
            driverPerformance: Object.entries(driverStats)
                .map(([driverId, stats]) => ({
                    driverId,
                    ...stats,
                    successRate: stats.totalOrders > 0
                        ? Math.round(stats.deliveries / stats.totalOrders * 100)
                        : 0,
                }))
                .sort((a, b) => b.deliveries - a.deliveries),
        }, 'Delivery analytics retrieved');
    } catch (error: unknown) {
        logger.error('Analytics: Delivery error', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to get delivery analytics', 500);
    }
};

/**
 * Financial summary: revenue, loyalty, fees, cancellations.
 */
export const getFinancialSummary = async (_req: Request, res: Response): Promise<void> => {
    try {
        const [ordersSnap, paymentsSnap, loyaltySnap] = await Promise.all([
            db.collection(COLLECTIONS.ORDERS).get(),
            db.collection(COLLECTIONS.PAYMENTS).get(),
            db.collection(COLLECTIONS.LOYALTY_TRANSACTIONS).get(),
        ]);

        const orders = ordersSnap.docs.map(doc => doc.data());
        const payments = paymentsSnap.docs.map(doc => doc.data());
        const loyaltyTxs = loyaltySnap.docs.map(doc => doc.data());

        const nonCancelled = orders.filter(o => o.status !== 'cancelled');
        const totalRevenue = nonCancelled.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
        const totalDeliveryFees = nonCancelled.reduce((sum, o) => sum + (o.deliveryFee || 0), 0);

        // Loyalty points
        const pointsIssued = loyaltyTxs.filter(t => t.points > 0).reduce((sum, t) => sum + t.points, 0);
        const pointsRedeemed = loyaltyTxs.filter(t => t.points < 0).reduce((sum, t) => sum + Math.abs(t.points), 0);

        // Cancellation rate
        const cancelled = orders.filter(o => o.status === 'cancelled').length;
        const cancellationRate = orders.length > 0 ? (cancelled / orders.length * 100) : 0;

        // Pending bank transfers
        const pendingPayments = payments.filter(p => p.status === 'pending' && p.method === 'bank_transfer');

        sendSuccess(res, {
            totalRevenue: Math.round(totalRevenue),
            totalOrders: orders.length,
            avgOrderValue: Math.round(nonCancelled.length > 0 ? totalRevenue / nonCancelled.length : 0),
            totalDeliveryFeeRevenue: Math.round(totalDeliveryFees),
            loyaltyPointsIssued: pointsIssued,
            loyaltyPointsRedeemed: pointsRedeemed,
            loyaltyPointsOutstanding: pointsIssued - pointsRedeemed,
            cancellationRate: Math.round(cancellationRate * 10) / 10,
            cancelledOrders: cancelled,
            pendingBankTransfers: pendingPayments.length,
            pendingBankTransferAmount: pendingPayments.reduce((sum, p) => sum + (p.amount || 0), 0),
            paymentMethodBreakdown: {
                cod: payments.filter(p => p.method === 'cod').length,
                bankTransfer: payments.filter(p => p.method === 'bank_transfer').length,
                online: payments.filter(p => p.method === 'online').length,
            },
        }, 'Financial summary retrieved');
    } catch (error: unknown) {
        logger.error('Analytics: Financial error', { error: (error instanceof Error ? error.message : 'Unknown error') });
        sendError(res, 'Failed to get financial summary', 500);
    }
};
