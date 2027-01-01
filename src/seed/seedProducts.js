import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Product from '../models/Product.js';
import { SAMPLE_PRODUCTS } from './products.js';

async function seedProducts() {
  try {
    await connectDB();

    for (const product of SAMPLE_PRODUCTS) {
      await Product.findOneAndUpdate(
        { name: product.name },
        { $setOnInsert: product },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
    console.log(`Ensured ${SAMPLE_PRODUCTS.length} catalog products exist`);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

seedProducts().catch((error) => {
  console.error('Failed to seed catalog products:', error);
  process.exitCode = 1;
});
