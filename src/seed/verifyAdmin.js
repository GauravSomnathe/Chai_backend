import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

async function verifyAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment.');
  }

  try {
    await connectDB();

    const admin = await User.findOne({ email });
    if (!admin) {
      console.error('Admin check failed: no account matches ADMIN_EMAIL.');
      process.exitCode = 1;
      return;
    }
    if (admin.role !== 'admin') {
      console.error('Admin check failed: matching account does not have the admin role.');
      process.exitCode = 1;
      return;
    }
    if (!(await admin.comparePassword(password))) {
      console.error('Admin check failed: ADMIN_PASSWORD does not match the stored password.');
      process.exitCode = 1;
      return;
    }

    console.log('Admin check passed: account, role, and password match this environment.');
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

verifyAdmin().catch((error) => {
  console.error('Failed to verify admin credentials:', error.message);
  process.exitCode = 1;
});
