import { Router } from 'express';
import pool from '../db/pool.js';
import productsRouter from './products.js';
import categoriesRouter from './categories.js';
import inquiriesRouter from './inquiries.js';
import authRouter from './auth.js';
import adminRouter from './admin.js';

const router = Router();

router.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'ok' });
  } catch {
    res.status(503).json({ status: 'degraded', db: 'unreachable' });
  }
});

router.use('/products', productsRouter);
router.use('/categories', categoriesRouter);
router.use('/inquiries', inquiriesRouter);
router.use('/auth', authRouter);
router.use('/admin', adminRouter);

// Future: router.use('/orders', ordersRouter);
// Future: router.use('/consultations', consultationsRouter);

export default router;
