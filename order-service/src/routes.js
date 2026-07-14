import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { db } from './db.js';
import { orders } from './schema.js';
import { publishOrder } from './rabbitmq.js';

const router = Router();

router.post('/orders', async (req, res) => {
  try {
    const userId = parseInt(req.headers['x-user-id']);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { productId, quantity } = req.body;
    if (!productId || !quantity) return res.status(400).json({ error: 'Missing fields' });

    const total = (quantity * 19.99).toFixed(2);
    const [order] = await db.insert(orders).values({ userId, productId, quantity, total }).returning();

    publishOrder({ orderId: order.id, userId, productId, quantity, total: parseFloat(total) });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const userId = parseInt(req.headers['x-user-id']);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const list = await db.select().from(orders).where(eq(orders.userId, userId));
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/orders/:id', async (req, res) => {
  try {
    const userId = parseInt(req.headers['x-user-id']);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const [order] = await db.select().from(orders).where(eq(orders.id, parseInt(req.params.id)));
    if (!order || order.userId !== userId) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export { router as routes };
