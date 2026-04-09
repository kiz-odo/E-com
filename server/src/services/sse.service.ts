import { Request, Response } from 'express';
import logger from '../config/logger';

/**
 * Server-Sent Events (SSE) Service.
 * Real-time updates for admin dashboard and driver tracking.
 */

interface SSEClient {
    id: string;
    userId: string;
    role: string;
    res: Response;
    connectedAt: Date;
}

type EventPayload = string | Record<string, unknown>;

type OrderEvent = {
    id: string;
    userId: string;
    userName?: string;
    totalAmount?: number;
    status: string;
    createdAt?: string;
    updatedAt?: string;
    driverId?: string;
};

const clients = new Map<string, SSEClient>();

/**
 * SSE endpoint handler. Client connects and receives real-time events.
 * Usage: GET /api/events/stream
 */
export function sseHandler(req: Request, res: Response): void {
    const userId = req.user?.uid;
    const role = req.user?.role || 'customer';

    if (!userId) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return;
    }

    // Set SSE headers
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no', // Disable nginx buffering
    });

    const clientId = `${userId}-${Date.now()}`;
    const client: SSEClient = { id: clientId, userId, role, res, connectedAt: new Date() };
    clients.set(clientId, client);

    // Send initial connection event
    res.write(`event: connected\ndata: ${JSON.stringify({ clientId, timestamp: new Date().toISOString() })}\n\n`);

    // Heartbeat every 30 seconds
    const heartbeat = setInterval(() => {
        res.write(`:heartbeat\n\n`);
    }, 30_000);

    // Cleanup on disconnect
    req.on('close', () => {
        clearInterval(heartbeat);
        clients.delete(clientId);
        logger.debug('SSE: Client disconnected', { clientId, userId });
    });

    logger.debug('SSE: Client connected', { clientId, userId, role });
}

/**
 * Broadcast event to all connected admin clients.
 */
export function broadcastToAdmins(event: string, data: EventPayload): void {
    for (const client of clients.values()) {
        if (client.role === 'admin') {
            sendEvent(client, event, data);
        }
    }
}

/**
 * Broadcast event to all connected driver clients.
 */
export function broadcastToDrivers(event: string, data: EventPayload): void {
    for (const client of clients.values()) {
        if (client.role === 'driver' || client.role === 'admin') {
            sendEvent(client, event, data);
        }
    }
}

/**
 * Send event to a specific user.
 */
export function sendToUser(userId: string, event: string, data: EventPayload): void {
    for (const client of clients.values()) {
        if (client.userId === userId) {
            sendEvent(client, event, data);
        }
    }
}

/**
 * Broadcast event to all connected clients.
 */
export function broadcastAll(event: string, data: EventPayload): void {
    for (const client of clients.values()) {
        sendEvent(client, event, data);
    }
}

function sendEvent(client: SSEClient, event: string, data: EventPayload): void {
    try {
        const payload = typeof data === 'string' ? data : JSON.stringify(data);
        client.res.write(`event: ${event}\ndata: ${payload}\n\n`);
    } catch {
        // Client disconnected, clean up
        clients.delete(client.id);
    }
}

// Event helper functions for order lifecycle

export function emitOrderCreated(order: OrderEvent): void {
    broadcastToAdmins('order:created', {
        orderId: order.id,
        customerName: order.userName,
        totalAmount: order.totalAmount,
        status: order.status,
        createdAt: order.createdAt,
    });
    sendToUser(order.userId, 'order:created', { orderId: order.id, status: 'pending' });
}

export function emitOrderStatusUpdate(order: OrderEvent): void {
    broadcastToAdmins('order:updated', {
        orderId: order.id,
        status: order.status,
        updatedAt: order.updatedAt,
    });
    sendToUser(order.userId, 'order:updated', {
        orderId: order.id,
        status: order.status,
    });
    if (order.driverId) {
        sendToUser(order.driverId, 'order:updated', {
            orderId: order.id,
            status: order.status,
        });
    }
}

export function emitPaymentUpdate(orderId: string, userId: string, status: string): void {
    broadcastToAdmins('payment:updated', { orderId, status });
    sendToUser(userId, 'payment:updated', { orderId, status });
}

export function emitStockAlert(productId: string, productName: string, stock: number): void {
    broadcastToAdmins('stock:low', { productId, productName, stock });
}

/**
 * Get SSE connection statistics.
 */
export function getConnectionStats(): {
    totalConnections: number;
    admins: number;
    drivers: number;
    customers: number;
} {
    let admins = 0, drivers = 0, customers = 0;
    for (const client of clients.values()) {
        if (client.role === 'admin') admins++;
        else if (client.role === 'driver') drivers++;
        else customers++;
    }
    return { totalConnections: clients.size, admins, drivers, customers };
}
