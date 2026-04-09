import { auth, db } from '../config/firebase';
import dotenv from 'dotenv';
dotenv.config();

async function resetAdminPassword() {
  const email = process.env.ADMIN_EMAIL || 'admin@veggie-ecom.lk';
  const newPassword = process.env.ADMIN_PASSWORD;

  if (!newPassword || newPassword.length < 12) {
    console.error('❌ ADMIN_PASSWORD must be provided and at least 12 characters long.');
    process.exit(1);
  }

  console.log(`🔍 Looking for user: ${email}...`);

  try {
    // 1. Try to get user
    const userRecord = await auth.getUserByEmail(email);
    console.log(`✅ Found user: ${userRecord.uid}. Updating password...`);

    // 2. Update their password
    await auth.updateUser(userRecord.uid, {
      password: newPassword,
    });

  } catch (error: unknown) {
    const errorCode = (error as { code?: string })?.code;
    if (errorCode === 'auth/user-not-found') {
      console.log(`⚠️ User not found in Firebase Auth. Creating user now...`);
      const newUser = await auth.createUser({
        email: email,
        password: newPassword,
        displayName: 'Admin User',
        emailVerified: true
      });
      // Ensure they exist in Firestore too
      await db.collection('users').doc(newUser.uid).set({
        email: email,
        name: 'Admin User',
        role: 'admin',
        isActive: true,
        uid: newUser.uid
      }, { merge: true });
      
      console.log(`✅ Created user: ${newUser.uid}`);
    } else {
      console.error('❌ Failed:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  }

  console.log('🎉 Successfully set up admin credentials!');
  console.log('----------------------------------------');
  console.log(`📧 Email: ${email}`);
  console.log('🔑 Password: [REDACTED]');
  console.log('----------------------------------------');
  process.exit(0);
}

resetAdminPassword();
