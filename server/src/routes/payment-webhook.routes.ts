import express from 'express';
import { handlePayhereNotify, handlePayhereReturn, handlePayhereCancel } from '../controllers/payhere-webhook.controller';
import { sensitiveLimiter } from '../middleware/rateLimiter';

const router = express.Router();

/**
 * @swagger
 * /api/payment-webhook/payhere/notify:
 *   post:
 *     tags: [Payment Webhooks]
 *     summary: Payhere payment notification webhook
 *     description: Receives payment status updates from Payhere
 */
router.post('/payhere/notify', sensitiveLimiter, handlePayhereNotify);

/**
 * @swagger
 * /api/payment-webhook/payhere/return:
 *   get:
 *     tags: [Payment Webhooks]
 *     summary: Payhere payment return URL
 *     description: User redirected here after successful payment
 */
router.get('/payhere/return', handlePayhereReturn);

/**
 * @swagger
 * /api/payment-webhook/payhere/cancel:
 *   get:
 *     tags: [Payment Webhooks]
 *     summary: Payhere payment cancel URL
 *     description: User redirected here after cancelling payment
 */
router.get('/payhere/cancel', handlePayhereCancel);

export default router;
