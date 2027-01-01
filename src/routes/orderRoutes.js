import { Router } from 'express';
import { body } from 'express-validator';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { orderLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  orderLimiter,
  [
    body('customer.name').notEmpty().withMessage('Customer name is required'),
    body('customer.email').isEmail().withMessage('Valid email is required'),
    body('customer.phone').notEmpty().withMessage('Phone is required'),
    body('customer.address').notEmpty().withMessage('Address is required'),
    body('items').isArray({ min: 1 }).withMessage('Order must contain at least 1 item'),
    body('items.*.productId').isMongoId().withMessage('Invalid product ID'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Item quantity must be a positive integer'),
    body('paymentMethod').isIn(['razorpay', 'cod']).withMessage('Invalid payment method'),
  ],
  validate,
  async (req, res) => {
    const { customer, items, paymentMethod } = req.body;

    // Calculate totals strictly from database prices
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.productId}` });
      }
      const qty = Math.max(1, parseInt(item.quantity, 10));
      if (product.stock < qty) {
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
      }

      product.stock -= qty;
      await product.save();

      totalAmount += product.price * qty;
      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: qty,
      });
    }

    const orderNumber = `CHAI-${Math.floor(1000 + Math.random() * 9000)}-${Date.now()
      .toString()
      .slice(-4)}`;

    const order = await Order.create({
      orderNumber,
      customer,
      items: orderItems,
      totalAmount,
      paymentMethod,
      paymentStatus: 'pending',
      status: 'placed',
    });

    res.status(201).json(order);
  }
);

router.get('/track/:orderNumber', async (req, res) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber });
  if (!order) return res.status(404).json({ message: 'Order not found' });
  res.json(order);
});

export default router;
