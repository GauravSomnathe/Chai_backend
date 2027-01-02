import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

async function syncAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password || password.length < 6) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 6 characters in the environment.');
  }

  try {
    await connectDB();

    let admin = await User.findOne({ email });
    if (admin) {
      admin.name = 'CHAI Admin';
      admin.password = password;
      admin.role = 'admin';
    } else {
      admin = new User({
        name: 'CHAI Admin',
        email,
        password,
        role: 'admin',
      });
    }

    await admin.save();
    console.log(`Admin credentials synced for ${email}`);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

syncAdmin().catch((error) => {
  console.error('Failed to sync admin credentials:', error);
  process.exitCode = 1;
});
