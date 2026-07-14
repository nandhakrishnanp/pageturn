import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

const pool = new pg.Pool({
  host: process.env.DB_HOST || 'localhost',
  port: 5432,
  user: 'root',
  password: 'secret_password',
  database: process.env.DB_NAME || 'product_db',
});

export const db = drizzle(pool, { schema });

export async function syncSchema() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        author VARCHAR(255) NOT NULL,
        price NUMERIC(10,2) NOT NULL,
        stock INTEGER DEFAULT 0 NOT NULL,
        isbn VARCHAR(20),
        cover_image VARCHAR(500),
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS isbn VARCHAR(20);`);
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS cover_image VARCHAR(500);`);
    console.log('Schema synced');
  } catch (err) {
    console.error('Schema sync error:', err.message);
  }
}
