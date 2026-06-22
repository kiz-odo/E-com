import express from 'express';
import { handlePayhereNotify, handlePayhereReturn, handlePayhereCancel } from '../controllers/payhere-webhook.controller';
import { sensitiveLimiter } from '../middleware/rateLimiter';
import { webhookIpAllowlist } from '../middleware/webhookIpAllowlist';

const router = express.Router();

/** Read at request time so tests and dynamic config can toggle without reloading the module. */
const rejectWhenOnlinePaymentsDisabled: express.RequestHandler = (_req, res, next) => {
	if (process.env.ENABLE_ONLINE_PAYMENTS === 'true') {
		next();
		return;
	}

	res.status(410).json({
		success: false,
		message: 'Online payments are currently disabled.',
	});
};

/**
 * @swagger
 * /api/payment-webhook/payhere/notify:
 *   post:
 *     tags: [Payment Webhooks]
 *     summary: Payhere payment notification webhook
 *     description: Receives payment status updates from Payhere
 */
router.post('/payhere/notify', webhookIpAllowlist, rejectWhenOnlinePaymentsDisabled, sensitiveLimiter, handlePayhereNotify);

/**
 * @swagger
 * /api/payment-webhook/payhere/return:
 *   get:
 *     tags: [Payment Webhooks]
 *     summary: Payhere payment return URL
 *     description: User redirected here after successful payment
 */
router.get('/payhere/return', rejectWhenOnlinePaymentsDisabled, handlePayhereReturn);

/**
 * @swagger
 * /api/payment-webhook/payhere/cancel:
 *   get:
 *     tags: [Payment Webhooks]
 *     summary: Payhere payment cancel URL
 *     description: User redirected here after cancelling payment
 */
router.get('/payhere/cancel', rejectWhenOnlinePaymentsDisabled, handlePayhereCancel);

export default router;
