import { Router } from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(requireAdmin);

router.get('/stats', async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  const products = await Product.find();

  const totalRevenue = orders
    .filter((o) => o.paymentStatus === 'paid' || o.status === 'delivered')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const totalOrders = orders.length;
  const paidOrders = orders.filter((o) => o.paymentStatus === 'paid').length;
  const lowStockCount = products.filter((p) => p.stock <= 5).length;

  // Daily revenue for last 7 days
  const revenueByDay = {};
  orders.forEach((o) => {
    const day = o.createdAt.toISOString().slice(0, 10);
    revenueByDay[day] = (revenueByDay[day] || 0) + o.totalAmount;
  });

  res.json({
    totalRevenue,
    totalOrders,
    paidOrders,
    lowStockCount,
    revenueSeries: Object.entries(revenueByDay)
      .slice(-7)
      .map(([date, amount]) => ({ date, amount })),
  });
});

router.get('/orders', async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.json(orders);
});

router.patch('/orders/:id/status', async (req, res) => {
  const { status } = req.body;
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );
  if (!order) return res.status(404).json({ message: 'Order not found' });
  res.json(order);
});

export default router;
