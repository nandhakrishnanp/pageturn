import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { db } from './db.js';
import { profiles } from './schema.js';

const router = Router();

router.get('/users/profile', async (req, res) => {
  try {
    const userId = parseInt(req.headers['x-user-id']);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/users/profile', async (req, res) => {
  try {
    const userId = parseInt(req.headers['x-user-id']);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { fullName, address, phone } = req.body;
    const existing = await db.select().from(profiles).where(eq(profiles.userId, userId));

    let profile;
    if (existing.length > 0) {
      [profile] = await db.update(profiles)
        .set({ fullName, address, phone })
        .where(eq(profiles.userId, userId))
        .returning();
    } else {
      [profile] = await db.insert(profiles)
        .values({ userId, fullName, address, phone })
        .returning();
    }
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/users/profile', async (req, res) => {
  try {
    const userId = parseInt(req.headers['x-user-id']);
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const [profile] = await db.delete(profiles).where(eq(profiles.userId, userId)).returning();
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export { router as routes };
