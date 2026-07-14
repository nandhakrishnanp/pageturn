import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

const pool = new pg.Pool({
  host: process.env.DB_HOST || 'localhost',
  port: 5432,
  user: 'root',
  password: 'secret_password',
  database: process.env.DB_NAME || 'order_db',
});

export const db = drizzle(pool, { schema });

export async function syncSchema() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        total NUMERIC(10,2) NOT NULL,
        status VARCHAR(50) DEFAULT 'confirmed' NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);
    await pool.query(`ALTER TABLE orders ALTER COLUMN status SET DEFAULT 'confirmed';`);
    console.log('Schema synced');
  } catch (err) {
    console.error('Schema sync error:', err.message);
  }
}
