import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

const pool = new pg.Pool({
  host: process.env.DB_HOST || 'localhost',
  port: 5432,
  user: 'root',
  password: 'secret_password',
  database: process.env.DB_NAME || 'email_db',
});

export const db = drizzle(pool, { schema });

export async function syncSchema() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS emails (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL,
        recipient VARCHAR(255) NOT NULL,
        subject VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        status VARCHAR(50) DEFAULT 'sent' NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);
    await pool.query(`ALTER TABLE emails ADD COLUMN IF NOT EXISTS resend_id VARCHAR(255);`);
    console.log('Schema synced');
  } catch (err) {
    console.error('Schema sync error:', err.message);
  }
}
