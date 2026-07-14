import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { db } from './db.js';
import { products } from './schema.js';

const router = Router();

router.get('/products', async (req, res) => {
  try {
    const list = await db.select().from(products);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const SEED_BOOKS = [
  { title: 'Brave New World', author: 'Aldous Huxley', price: 12.99, stock: 10, isbn: '9780060850524', coverImage: 'https://covers.openlibrary.org/b/isbn/9780060850524-L.jpg' },
  { title: 'Jane Eyre', author: 'Charlotte Brontë', price: 10.99, stock: 22, isbn: '9780141441146', coverImage: 'https://covers.openlibrary.org/b/isbn/9780141441146-L.jpg' },
  { title: 'The Hobbit', author: 'J.R.R. Tolkien', price: 15.99, stock: 30, isbn: '9780547928227', coverImage: 'https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg' },
  { title: '1984', author: 'George Orwell', price: 11.99, stock: 18, isbn: '9780451524935', coverImage: 'https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg' },
  { title: 'Pride and Prejudice', author: 'Jane Austen', price: 10.99, stock: 25, isbn: '9780141439518', coverImage: 'https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg' },
  { title: 'The Catcher in the Rye', author: 'J.D. Salinger', price: 13.99, stock: 12, isbn: '9780316769488', coverImage: 'https://covers.openlibrary.org/b/isbn/9780316769488-L.jpg' },
  { title: 'Fahrenheit 451', author: 'Ray Bradbury', price: 11.99, stock: 14, isbn: '9781451673319', coverImage: 'https://covers.openlibrary.org/b/isbn/9781451673319-L.jpg' },
  { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', price: 12.99, stock: 15, isbn: '9780743273565', coverImage: 'https://covers.openlibrary.org/b/isbn/9780743273565-L.jpg' },
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', price: 14.99, stock: 20, isbn: '9780061120084', coverImage: 'https://covers.openlibrary.org/b/isbn/9780061120084-L.jpg' },
  { title: 'Moby-Dick', author: 'Herman Melville', price: 13.99, stock: 8, isbn: '9781503280786', coverImage: 'https://covers.openlibrary.org/b/isbn/9781503280786-L.jpg' },
];

router.post('/products/seed', async (req, res) => {
  try {
    const existing = await db.select().from(products);
    if (existing.length > 0) return res.json({ message: 'Already seeded', count: existing.length });

    for (const book of SEED_BOOKS) {
      await db.insert(products).values(book);
    }
    const count = (await db.select().from(products)).length;
    res.status(201).json({ message: 'Seed complete', count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/products/:id', async (req, res) => {
  try {
    const [product] = await db.select().from(products).where(eq(products.id, parseInt(req.params.id)));
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/products', async (req, res) => {
  try {
    const { title, author, price, stock } = req.body;
    if (!title || !author || price == null) return res.status(400).json({ error: 'Missing fields' });

    const [product] = await db.insert(products).values({ title, author, price, stock: stock || 0 }).returning();
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/products/:id', async (req, res) => {
  try {
    const { title, author, price, stock } = req.body;
    const [product] = await db.update(products)
      .set({ title, author, price, stock })
      .where(eq(products.id, parseInt(req.params.id)))
      .returning();
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    const [product] = await db.delete(products).where(eq(products.id, parseInt(req.params.id))).returning();
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export { router as routes };
