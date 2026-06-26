import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../config/firebase';
import { COLLECTIONS, ORDER_STATUS_FLOW } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { now } from '../utils/helpers';
import type { Order } from '../types';

/**
 * @description Get deliveries assigned to driver (with ownership check)
 */
export const getMyDeliveries = async (req: Request, res: Response): Promise<void> => {
    try {
        const driverId = req.user?.uid;
        if (!driverId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { status } = req.query;

        let query: admin.firestore.Query = db.collection(COLLECTIONS.ORDERS)
            .where('driverId', '==', driverId);

        if (status) {
            query = query.where('status', '==', status);
        }

        const snapshot = await query.get();
        const deliveries = snapshot.docs.map((doc) => doc.data() as Order);
        deliveries.sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        sendSuccess(res, deliveries, 'Deliveries retrieved');
    } catch (error: unknown) {
        sendError(res, 'Failed to get deliveries', 500);
    }
};

/**
 * @description Update delivery status (driver must be assigned to the order)
 */
export const updateDeliveryStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const driverId = req.user?.uid;
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['out_for_delivery', 'delivered'];
        if (!validStatuses.includes(status)) {
            sendError(res, `Status must be one of: ${validStatuses.join(', ')}`, 400);
            return;
        }

        const orderDoc = await db.collection(COLLECTIONS.ORDERS).doc(id).get();
        if (!orderDoc.exists) {
            sendError(res, 'Order not found', 404);
            return;
        }

        const orderData = orderDoc.data()!;

        // Enforce valid status transitions
        const allowedTransitions = ORDER_STATUS_FLOW[orderData.status] || [];
        if (!allowedTransitions.includes(status)) {
            sendError(res, `Cannot transition from '${orderData.status}' to '${status}'`, 400);
            return;
        }

        // Verify the driver is actually assigned to this order
        if (orderData.driverId !== driverId && req.user?.role !== 'admin') {
            sendError(res, 'You are not assigned to this delivery', 403);
            return;
        }

        const updates: Record<string, unknown> = {
            status,
            updatedAt: now(),
        };

        // Auto-complete COD payment on delivery
        if (status === 'delivered' && orderData.paymentMethod === 'cod') {
            updates.paymentStatus = 'completed';
        }

        await db.collection(COLLECTIONS.ORDERS).doc(id).update(updates);
        const updated = await db.collection(COLLECTIONS.ORDERS).doc(id).get();

        sendSuccess(res, updated.data(), 'Delivery status updated');
    } catch (error: unknown) {
        sendError(res, 'Failed to update delivery status', 500);
    }
};

/**
 * @description Update the driver's live GPS location for active deliveries.
 * Writes the location onto every order currently out_for_delivery and assigned
 * to this driver, so customers can track their delivery in real time.
 */
export const updateLocation = async (req: Request, res: Response): Promise<void> => {
    try {
        const driverId = req.user?.uid;
        if (!driverId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const lat = Number(req.body?.lat);
        const lng = Number(req.body?.lng);

        if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
            sendError(res, 'lat must be a number between -90 and 90', 400);
            return;
        }
        if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
            sendError(res, 'lng must be a number between -180 and 180', 400);
            return;
        }

        const location = { lat, lng, updatedAt: now() };

        // Push location only to this driver's in-flight deliveries.
        const snapshot = await db.collection(COLLECTIONS.ORDERS)
            .where('driverId', '==', driverId)
            .where('status', '==', 'out_for_delivery')
            .get();

        if (snapshot.empty) {
            sendSuccess(res, { updatedOrders: 0, location }, 'No active deliveries to update');
            return;
        }

        const batch = db.batch();
        snapshot.docs.forEach((doc) => {
            batch.update(doc.ref, { driverLocation: location, updatedAt: now() });
        });
        await batch.commit();

        sendSuccess(res, { updatedOrders: snapshot.size, location }, 'Location updated');
    } catch (error: unknown) {
        sendError(res, 'Failed to update location', 500);
    }
};

/**
 * @description Get today's delivery route
 */
export const getTodayRoute = async (req: Request, res: Response): Promise<void> => {
    try {
        const driverId = req.user?.uid;
        if (!driverId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const today = new Date().toISOString().split('T')[0];

        const snapshot = await db.collection(COLLECTIONS.ORDERS)
            .where('driverId', '==', driverId)
            .get();

        const deliveries = snapshot.docs
            .map((doc) => doc.data() as Order)
            .filter((o) =>
                o.deliverySlot?.date === today &&
                ['confirmed', 'processing', 'out_for_delivery'].includes(o.status)
            );

        // Sort by slot: morning -> afternoon -> evening
        const slotOrder: Record<string, number> = { morning: 0, afternoon: 1, evening: 2 };
        deliveries.sort((a, b) =>
            (slotOrder[a.deliverySlot?.slot] ?? 3) - (slotOrder[b.deliverySlot?.slot] ?? 3)
        );

        const route = deliveries.map((d, index) => ({
            stop: index + 1,
            orderId: d.id,
            customerName: d.userName,
            phone: d.userPhone,
            address: d.deliveryAddress,
            slot: d.deliverySlot?.slot,
            itemCount: d.items?.length || 0,
            totalAmount: d.totalAmount,
            paymentMethod: d.paymentMethod,
            status: d.status,
        }));

        sendSuccess(res, {
            date: today,
            totalStops: route.length,
            route,
        }, 'Today\'s route retrieved');
    } catch (error: unknown) {
        sendError(res, 'Failed to get route', 500);
    }
};
