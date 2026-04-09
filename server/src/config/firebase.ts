import * as admin from 'firebase-admin';
import logger from './logger';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Firebase Admin SDK
// In development, we use a mock/emulator if no credentials are provided
const privateKey = process.env.FIREBASE_PRIVATE_KEY || '';
const isPlaceholder = !privateKey || privateKey.includes('YOUR_PRIVATE_KEY') || privateKey.length < 100;

if (isPlaceholder) {
    // Initialize without credentials for development/testing
    if (!admin.apps.length) {
        admin.initializeApp({
            projectId: process.env.FIREBASE_PROJECT_ID || 'veggie-ecom-dev',
        });
    }
    logger.warn('Firebase initialized in DEVELOPMENT mode (no credentials)');
    logger.warn('To use Firestore, set up Firebase Emulator or add real credentials to .env');
} else {
    try {
        if (!admin.apps.length) {
            admin.initializeApp({
                credential: admin.credential.cert({
                    projectId: process.env.FIREBASE_PROJECT_ID,
                    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                    privateKey: privateKey.replace(/^"|"$/g, '').replace(/\\n/g, '\n'),
                }),
            });
        }
        logger.info('✅ Firebase initialized with production credentials');
    } catch (error: unknown) {
        logger.error('❌ Firebase credential error:', error instanceof Error ? error.message : String(error));
        logger.info('⚠️  Falling back to development mode...');
        if (!admin.apps.length) {
            admin.initializeApp({
                projectId: process.env.FIREBASE_PROJECT_ID || 'veggie-ecom-dev',
            });
        }
    }
}

export const db = admin.firestore();
export const auth = admin.auth();
export default admin;
