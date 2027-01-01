import crypto from 'crypto';
import express, { Router } from 'express';
import Razorpay from 'razorpay';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';

const router = Router();

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (
    !keyId ||
    !keySecret ||
    keyId.includes('your_key_id') ||
    keySecret.includes('your_razorpay')
  ) {
    return null;
  }
  return { keyId, keySecret };
}

function getRazorpayClient({ keyId, keySecret }) {
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

// Create Razorpay order on server
router.post('/razorpay/order', async (req, res, next) => {
  try {
    const { orderId } = req.body;
    if (!/^[a-f\d]{24}$/i.test(orderId || '')) {
      return res.status(400).json({ message: 'A valid order ID is required' });
    }

    const credentials = getRazorpayCredentials();
    if (!credentials) {
      return res.status(503).json({
        message: 'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the backend environment.',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.paymentMethod !== 'razorpay') {
      return res.status(400).json({ message: 'This order is not configured for Razorpay payment' });
    }

    const razorpay = getRazorpayClient(credentials);
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(order.totalAmount * 100), // paise
      currency: 'INR',
      receipt: order.orderNumber,
    });

    await Payment.create({
      order: order._id,
      razorpayOrderId: rzpOrder.id,
      amount: order.totalAmount,
      currency: 'INR',
      status: 'created',
    });

    res.json({
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: credentials.keyId,
    });
  } catch (error) {
    next(error);
  }
});

// Verify Razorpay payment signature
router.post('/razorpay/verify', async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expected !== razorpay_signature) {
    return res.status(400).json({ message: 'Invalid payment signature' });
  }

  await Payment.findOneAndUpdate(
    { razorpayOrderId: razorpay_order_id },
    {
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      status: 'captured',
    }
  );

  await Order.findByIdAndUpdate(orderId, { paymentStatus: 'paid' });
  res.json({ verified: true });
});

// Razorpay webhook (uses raw body)
router.post(
  '/razorpay/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const signature = req.headers['x-razorpay-signature'];
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    const expected = crypto
      .createHmac('sha256', secret)
      .update(req.body)
      .digest('hex');

    if (expected !== signature) {
      return res.status(400).json({ message: 'Invalid webhook signature' });
    }

    const event = JSON.parse(req.body.toString());
    if (event.event === 'payment.captured') {
      const entity = event.payload.payment.entity;
      const payment = await Payment.findOneAndUpdate(
        { razorpayOrderId: entity.order_id },
        { razorpayPaymentId: entity.id, status: 'captured' },
        { new: true }
      );
      if (payment) {
        await Order.findByIdAndUpdate(payment.order, { paymentStatus: 'paid' });
      }
    }

    res.json({ status: 'ok' });
  }
);

export default router;
