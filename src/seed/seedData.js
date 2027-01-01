import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import { SAMPLE_PRODUCTS } from './products.js';

async function seed() {
  await connectDB();

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@chai.in';
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: 'CHAI Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
    });
    console.log(`Admin created: ${adminEmail}`);
  }

  for (const product of SAMPLE_PRODUCTS) {
    await Product.findOneAndUpdate(
      { name: product.name },
      { $set: product },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  console.log(`Synced ${SAMPLE_PRODUCTS.length} products`);

  await mongoose.disconnect();
  console.log('Seed complete');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
