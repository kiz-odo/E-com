import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { auth, db } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';
import { sendSuccess, sendError } from '../utils/response';
import { generateId, now } from '../utils/helpers';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/email.service';
import { blacklistToken } from '../middleware/auth';
import logger from '../config/logger';

// Fields allowed in profile updates (whitelist approach)
const ALLOWED_PROFILE_FIELDS = ['name', 'phone', 'preferredLanguage', 'avatar'];
const ALLOWED_ADDRESS_FIELDS = ['label', 'addressLine1', 'addressLine2', 'city', 'postalCode', 'lat', 'lng'];

// Validation helpers
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,15}$/;

const isValidEmail = (email: string): boolean => EMAIL_REGEX.test(email);
const isValidPhone = (phone: string): boolean => PHONE_REGEX.test(phone);

type Dict = Record<string, unknown>;

/**
 * @description Register a new user
 */
export const register = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        const tokenEmail = req.user?.email;
        const { email, name, phone, preferredLanguage = 'en' } = req.body;

        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const finalEmail = tokenEmail || email;
        if (!finalEmail || !name || !phone) {
            sendError(res, 'email, name, and phone are required', 400);
            return;
        }

        if (!isValidEmail(finalEmail)) {
            sendError(res, 'Invalid email format', 400);
            return;
        }

        if (!isValidPhone(phone)) {
            sendError(res, 'Invalid phone format. Use a valid phone number (e.g., +94771234567)', 400);
            return;
        }

        const timestamp = now();

        const userRef = db.collection(COLLECTIONS.USERS).doc(userId);
        const existingDoc = await userRef.get();
        const existingData = existingDoc.exists ? existingDoc.data() : null;

        // Create/Upsert the Firestore profile doc keyed by Firebase UID.
        const userData = {
            uid: userId,
            email: finalEmail,
            name,
            phone,
            role: 'customer',
            addresses: existingData?.addresses || [],
            loyaltyPoints: existingData?.loyaltyPoints ?? 0,
            preferredLanguage,
            isActive: existingData?.isActive ?? true,
            createdAt: existingData?.createdAt ?? timestamp,
            updatedAt: timestamp,
        };

        await userRef.set(userData, { merge: true });

        // Ensure Firebase token carries the role for `requireAdmin/requireDriver`.
        await auth.setCustomUserClaims(userId, { role: 'customer' });

        const savedDoc = await userRef.get();
        const savedData = savedDoc.data();
        if (!savedData) {
            sendError(res, 'Failed to create user profile', 500);
            return;
        }

        const profile: Dict = { ...savedData };
        delete profile.createdAt;
        delete profile.updatedAt;
        sendSuccess(res, profile, 'User registered successfully', 201);
    } catch (error: unknown) {
        sendError(res, 'Registration failed', 500);
    }
};

/**
 * @description Login user (simplified - in production use Firebase Auth)
 */
export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();
        if (!userDoc.exists) {
            sendError(res, 'User not found', 404);
            return;
        }

        const user = userDoc.data();
        if (!user) {
            sendError(res, 'User not found', 404);
            return;
        }

        // Block deactivated users
        if (!user.isActive) {
            sendError(res, 'Account is deactivated. Contact support.', 403);
            return;
        }

        const profile: Dict = { ...user };
        delete profile.createdAt;
        delete profile.updatedAt;
        sendSuccess(res, profile, 'Login successful');
    } catch (error) {
        sendError(res, 'Login failed', 500);
    }
};

/**
 * @description Get user profile
 */
export const getProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();

        if (!userDoc.exists) {
            sendError(res, 'User not found', 404);
            return;
        }

        const data = userDoc.data()!;
        // Exclude sensitive/internal fields
        const profile: Dict = { ...data };
        delete profile.createdAt;
        delete profile.updatedAt;
        sendSuccess(res, profile, 'Profile retrieved');
    } catch (error: unknown) {
        sendError(res, 'Failed to get profile', 500);
    }
};

/**
 * @description Update user profile (whitelisted fields only)
 */
export const updateProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        // Only pick whitelisted fields
        const body = req.body as Dict;
        const updates: Dict = { updatedAt: now() };
        for (const field of ALLOWED_PROFILE_FIELDS) {
            if (body[field] !== undefined) {
                updates[field] = body[field];
            }
        }

        if (Object.keys(updates).length <= 1) {
            sendError(res, 'No valid fields to update', 400);
            return;
        }

        await db.collection(COLLECTIONS.USERS).doc(userId).update(updates);
        const updatedDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();

        sendSuccess(res, updatedDoc.data(), 'Profile updated');
    } catch (error: unknown) {
        sendError(res, 'Failed to update profile', 500);
    }
};

/**
 * @description Add address to user profile (whitelisted fields only)
 */
export const addAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();

        if (!userDoc.exists) {
            sendError(res, 'User not found', 404);
            return;
        }

        // Only pick whitelisted address fields
        const body = req.body as Dict;
        const newAddress: Dict = { id: generateId() };
        for (const field of ALLOWED_ADDRESS_FIELDS) {
            if (body[field] !== undefined) {
                newAddress[field] = body[field];
            }
        }

        if (!newAddress.addressLine1 || !newAddress.city) {
            sendError(res, 'addressLine1 and city are required', 400);
            return;
        }

        await db.collection(COLLECTIONS.USERS).doc(userId).update({
            addresses: admin.firestore.FieldValue.arrayUnion(newAddress),
            updatedAt: now(),
        });

        sendSuccess(res, newAddress, 'Address added successfully', 201);
    } catch (error: unknown) {
        sendError(res, 'Failed to add address', 500);
    }
};

/**
 * @description Update an existing address (whitelisted fields only)
 */
export const updateAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { addressId } = req.params;
        let updatedAddress: Dict = {};
        const body = req.body as Dict;

        await db.runTransaction(async (transaction) => {
            const userRef = db.collection(COLLECTIONS.USERS).doc(userId);
            const userDoc = await transaction.get(userRef);

            if (!userDoc.exists) {
                throw new Error('User not found');
            }

            const addresses = (userDoc.data()?.addresses as Dict[] | undefined) || [];
            const addressIndex = addresses.findIndex((a) => (a.id as string | undefined) === addressId);

            if (addressIndex < 0) {
                throw new Error('Address not found');
            }

            // Only pick whitelisted fields for update
            updatedAddress = { ...addresses[addressIndex] };
            for (const field of ALLOWED_ADDRESS_FIELDS) {
                if (body[field] !== undefined) {
                    updatedAddress[field] = body[field];
                }
            }

            addresses[addressIndex] = updatedAddress;

            transaction.update(userRef, {
                addresses,
                updatedAt: now(),
            });
        });

        sendSuccess(res, updatedAddress, 'Address updated');
    } catch (error: unknown) {
        if ((error instanceof Error ? error.message : 'Unknown error') === 'User not found' || (error instanceof Error ? error.message : 'Unknown error') === 'Address not found') {
            sendError(res, (error instanceof Error ? error.message : 'Unknown error'), 404);
            return;
        }
        sendError(res, 'Failed to update address', 500);
    }
};

/**
 * @description Delete an address from user profile
 */
export const deleteAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const { addressId } = req.params;

        await db.runTransaction(async (transaction) => {
            const userRef = db.collection(COLLECTIONS.USERS).doc(userId);
            const userDoc = await transaction.get(userRef);

            if (!userDoc.exists) {
                throw new Error('User not found');
            }

            const addresses = (userDoc.data()?.addresses as Dict[] | undefined) || [];
            const filteredAddresses = addresses.filter((a) => (a.id as string | undefined) !== addressId);

            if (filteredAddresses.length === addresses.length) {
                throw new Error('Address not found');
            }

            transaction.update(userRef, {
                addresses: filteredAddresses,
                updatedAt: now(),
            });
        });

        sendSuccess(res, null, 'Address deleted');
    } catch (error: unknown) {
        if ((error instanceof Error ? error.message : 'Unknown error') === 'User not found' || (error instanceof Error ? error.message : 'Unknown error') === 'Address not found') {
            sendError(res, (error instanceof Error ? error.message : 'Unknown error'), 404);
            return;
        }
        sendError(res, 'Failed to delete address', 500);
    }
};

/**
 * @description Send password reset email via Firebase Auth
 */
export const sendPasswordReset = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email } = req.body;

        if (!email) {
            sendError(res, 'Email is required', 400);
            return;
        }

        if (!isValidEmail(email)) {
            sendError(res, 'Invalid email format', 400);
            return;
        }

        try {
            // Generate password reset link via Firebase Admin
            const resetLink = await auth.generatePasswordResetLink(email, {
                url: process.env.CORS_ORIGINS?.split(',')[0] || 'http://localhost:3000',
            });

            await sendPasswordResetEmail(email, resetLink);
        } catch {
            // Don't reveal whether the email exists — always return success
        }

        // Always return success to prevent email enumeration
        sendSuccess(res, null, 'If an account with that email exists, a password reset link has been sent.');
    } catch (error) {
        sendError(res, 'Failed to process password reset request', 500);
    }
};

/**
 * @description Send email verification link via Firebase Auth
 */
export const sendEmailVerification = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.uid;
        if (!userId) {
            sendError(res, 'Authentication required', 401);
            return;
        }

        const userDoc = await db.collection(COLLECTIONS.USERS).doc(userId).get();
        if (!userDoc.exists) {
            sendError(res, 'User not found', 404);
            return;
        }

        const userData = userDoc.data()!;

        try {
            const verificationLink = await auth.generateEmailVerificationLink(userData.email, {
                url: process.env.CORS_ORIGINS?.split(',')[0] || 'http://localhost:3000',
            });

            // In production, send this via email service
            if (process.env.NODE_ENV === 'development') {
                logger.info(`[DEV] Verification link for ${userData.email}: ${verificationLink}`);
            }

            await sendVerificationEmail(userData.email, verificationLink);

            sendSuccess(res, null, 'Verification email sent successfully.');
        } catch (_firebaseError: unknown) {
            sendError(res, 'Failed to generate verification link', 500);
        }
    } catch (error) {
        sendError(res, 'Failed to send verification email', 500);
    }
};

/**
 * @description Logout — blacklist current token so it cannot be reused
 */
export const logout = async (req: Request, res: Response): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.split('Bearer ')[1];
            if (token) {
                // Blacklist for 1 hour (default Firebase token lifetime)
                await blacklistToken(token, 3600000);
            }
        }
        sendSuccess(res, null, 'Logged out successfully');
    } catch (error) {
        sendError(res, 'Logout failed', 500);
    }
};
