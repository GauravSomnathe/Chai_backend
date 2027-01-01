import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Product from '../models/Product.js';

const SAMPLE_PRODUCTS = [
  {
    name: 'Cutting Chai',
    category: 'Masala Blends',
    description: 'Half-glass kadak chai, just right for a quick break.',
    price: 15,
    weight: '100ml',
    stock: 100,
    image: '/images/cutting-chai.jpg',
    spiceNotes: ['Kadak', 'Milk'],
    isFeatured: true,
  },
  {
    name: 'Masala Chai',
    category: 'Masala Blends',
    description: 'Freshly crushed spices brewed with Assam tea and milk.',
    price: 20,
    weight: '150ml',
    stock: 100,
    image: '/images/masala-chai.jpg',
    spiceNotes: ['Cardamom', 'Cinnamon', 'Clove'],
    isFeatured: true,
  },
  {
    name: 'Adrak Chai',
    category: 'Masala Blends',
    description: 'Simmered with grated fresh ginger for a warm kick.',
    price: 20,
    weight: '150ml',
    stock: 100,
    image: '/images/adrak-chai.jpg',
    spiceNotes: ['Fresh Ginger'],
    isFeatured: true,
  },
  {
    name: 'Elaichi Chai',
    category: 'Masala Blends',
    description: 'Fragrant green cardamom pods steeped in creamy chai.',
    price: 25,
    weight: '150ml',
    stock: 100,
    image: '/images/elaichi-chai.jpg',
    spiceNotes: ['Green Cardamom'],
    isFeatured: true,
  },
];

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
