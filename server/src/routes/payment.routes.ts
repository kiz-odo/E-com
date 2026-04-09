import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { sensitiveLimiter } from '../middleware/rateLimiter';
import {
	paymentCODSchema,
	paymentBankTransferSchema,
	paymentOnlineSchema,
	verifyPaymentSchema,
} from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /payments/cod:
 *   post:
 *     tags: [Payments]
 *     summary: Process Cash on Delivery payment
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId]
 *             properties:
 *               orderId:
 *                 type: string
 *     responses:
 *       201:
 *         description: COD payment recorded
 */
router.post('/cod', authenticate, sensitiveLimiter, validateSchema(paymentCODSchema), paymentController.processCOD);

/**
 * @swagger
 * /payments/bank-transfer:
 *   post:
 *     tags: [Payments]
 *     summary: Process bank transfer payment (with receipt upload)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId]
 *             properties:
 *               orderId:
 *                 type: string
 *               receiptUrl:
 *                 type: string
 *                 description: URL of uploaded bank transfer receipt
 *               bankReference:
 *                 type: string
 *     responses:
 *       201:
 *         description: Bank transfer recorded
 */
router.post('/bank-transfer', authenticate, sensitiveLimiter, validateSchema(paymentBankTransferSchema), paymentController.processBankTransfer);

/**
 * @swagger
 * /payments/online:
 *   post:
 *     tags: [Payments]
 *     summary: Process online card payment (Stripe/Payhere)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId]
 *             properties:
 *               orderId:
 *                 type: string
 *               transactionId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Online payment processed
 */
router.post('/online', authenticate, sensitiveLimiter, validateSchema(paymentOnlineSchema), paymentController.processOnlinePayment);

/**
 * @swagger
 * /payments/{id}/verify:
 *   put:
 *     tags: [Payments]
 *     summary: Verify a payment (Admin)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [completed, failed, refunded]
 *     responses:
 *       200:
 *         description: Payment verified
 */
router.put('/:id/verify', authenticate, requireAdmin, validateSchema(verifyPaymentSchema), paymentController.verifyPayment);

/**
 * @swagger
 * /payments/order/{orderId}:
 *   get:
 *     tags: [Payments]
 *     summary: Get payment details by order ID
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payment details
 */
router.get('/order/:orderId', authenticate, paymentController.getPaymentByOrder);

/**
 * @swagger
 * /payments/{id}/retry:
 *   post:
 *     tags: [Payments]
 *     summary: Retry a failed payment
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payment retry scheduled
 */
router.post('/:id/retry', authenticate, sensitiveLimiter, paymentController.retryPayment);

/**
 * @swagger
 * /payments/reconciliation:
 *   get:
 *     tags: [Payments]
 *     summary: Get payment reconciliation report (Admin)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: from
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: to
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *     responses:
 *       200:
 *         description: Reconciliation report
 */
router.get('/reconciliation', authenticate, requireAdmin, paymentController.getReconciliationReport);

export default router;
