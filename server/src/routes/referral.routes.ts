import { Router } from 'express';
import * as referralController from '../controllers/referral.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

/**
 * @swagger
 * /referrals/code:
 *   post:
 *     tags: [Referrals]
 *     summary: Generate a referral code for the authenticated user
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       201:
 *         description: Referral code generated
 */
router.post('/code', authenticate, referralController.generateReferralCode);

/**
 * @swagger
 * /referrals/info:
 *   get:
 *     tags: [Referrals]
 *     summary: Get referral info and stats for the authenticated user
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User's referral code, stats, and history
 */
router.get('/info', authenticate, referralController.getReferralInfo);

/**
 * @swagger
 * /referrals/apply:
 *   post:
 *     tags: [Referrals]
 *     summary: Apply a referral code
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code]
 *             properties:
 *               code:
 *                 type: string
 *     responses:
 *       201:
 *         description: Referral code applied, discount coupon issued
 */
router.post('/apply', authenticate, referralController.applyReferralCode);

/**
 * @swagger
 * /referrals/leaderboard:
 *   get:
 *     tags: [Referrals]
 *     summary: Get referral leaderboard (Admin)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Top referrers ranked by successful referrals
 */
router.get('/leaderboard', authenticate, requireAdmin, referralController.getReferralLeaderboard);

export default router;
