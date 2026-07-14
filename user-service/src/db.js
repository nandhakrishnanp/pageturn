import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

const pool = new pg.Pool({
  host: process.env.DB_HOST || 'localhost',
  port: 5432,
  user: 'root',
  password: 'secret_password',
  database: process.env.DB_NAME || 'user_db',
});

export const db = drizzle(pool, { schema });

export async function syncSchema() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS profiles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL UNIQUE,
        full_name VARCHAR(255),
        address VARCHAR(500),
        phone VARCHAR(50),
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);
    console.log('Schema synced');
  } catch (err) {
    console.error('Schema sync error:', err.message);
  }
}
