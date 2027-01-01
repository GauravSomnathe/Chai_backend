import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Masala Blends', 'Single Origin', 'Concentrates', 'Teaware'],
      required: true,
    },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    weight: { type: String, default: '250g' },
    stock: { type: Number, required: true, min: 0, default: 25 },
    image: { type: String, required: true },
    spiceNotes: [{ type: String }],
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
