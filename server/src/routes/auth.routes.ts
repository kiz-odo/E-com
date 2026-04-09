import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validateSchema } from '../middleware/validateSchema';
import { authLimiter } from '../middleware/rateLimiter';
import {
	registerSchema,
	loginSchema,
	updateProfileSchema,
	addressSchema,
	passwordResetSchema,
} from '../validators/schemas';

const router = Router();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, name, phone]
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@example.com
 *               name:
 *                 type: string
 *                 example: John Silva
 *               phone:
 *                 type: string
 *                 example: "+94771234567"
 *               preferredLanguage:
 *                 type: string
 *                 enum: [en, si]
 *                 example: en
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Missing required fields
 */
router.post('/register', authLimiter, authenticate, validateSchema(registerSchema), authController.register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@example.com
 *     responses:
 *       200:
 *         description: Login successful
 *       404:
 *         description: User not found
 */
router.post('/login', authLimiter, authenticate, validateSchema(loginSchema), authController.login);

/**
 * @swagger
 * /auth/profile:
 *   get:
 *     tags: [Auth]
 *     summary: Get current user profile
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved
 */
router.get('/profile', authenticate, authController.getProfile);

/**
 * @swagger
 * /auth/profile:
 *   put:
 *     tags: [Auth]
 *     summary: Update user profile
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               phone:
 *                 type: string
 *               preferredLanguage:
 *                 type: string
 *                 enum: [en, si]
 *     responses:
 *       200:
 *         description: Profile updated
 */
router.put('/profile', authenticate, validateSchema(updateProfileSchema), authController.updateProfile);

/**
 * @swagger
 * /auth/address:
 *   post:
 *     tags: [Auth]
 *     summary: Add a delivery address
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [label, addressLine1, city, postalCode]
 *             properties:
 *               label:
 *                 type: string
 *                 example: Home
 *               addressLine1:
 *                 type: string
 *                 example: "123 Galle Road"
 *               addressLine2:
 *                 type: string
 *               city:
 *                 type: string
 *                 example: Colombo
 *               postalCode:
 *                 type: string
 *                 example: "00100"
 *               lat:
 *                 type: number
 *               lng:
 *                 type: number
 *     responses:
 *       201:
 *         description: Address added
 */
router.post('/address', authenticate, validateSchema(addressSchema), authController.addAddress);

/**
 * @swagger
 * /auth/address/{addressId}:
 *   put:
 *     tags: [Auth]
 *     summary: Update an existing address
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: addressId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               label:
 *                 type: string
 *               addressLine1:
 *                 type: string
 *               addressLine2:
 *                 type: string
 *               city:
 *                 type: string
 *               postalCode:
 *                 type: string
 *               lat:
 *                 type: number
 *               lng:
 *                 type: number
 *     responses:
 *       200:
 *         description: Address updated
 *       404:
 *         description: Address not found
 */
router.put('/address/:addressId', authenticate, authController.updateAddress);

/**
 * @swagger
 * /auth/address/{addressId}:
 *   delete:
 *     tags: [Auth]
 *     summary: Delete an address
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: addressId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Address deleted
 *       404:
 *         description: Address not found
 */
router.delete('/address/:addressId', authenticate, authController.deleteAddress);

/**
 * @swagger
 * /auth/password-reset:
 *   post:
 *     tags: [Auth]
 *     summary: Send password reset email
 *     description: Sends a password reset link to the specified email. Always returns success to prevent email enumeration.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@example.com
 *     responses:
 *       200:
 *         description: Password reset link sent (if account exists)
 *       400:
 *         description: Invalid email format
 */
router.post('/password-reset', authLimiter, validateSchema(passwordResetSchema), authController.sendPasswordReset);

/**
 * @swagger
 * /auth/verify-email:
 *   post:
 *     tags: [Auth]
 *     summary: Send email verification link
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Verification email sent
 *       401:
 *         description: Authentication required
 */
router.post('/verify-email', authenticate, authController.sendEmailVerification);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Logout and invalidate current token
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *       401:
 *         description: Authentication required
 */
router.post('/logout', authenticate, authController.logout);

export default router;

