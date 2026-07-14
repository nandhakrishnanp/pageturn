import { pgTable, serial, varchar, numeric, integer, timestamp } from 'drizzle-orm/pg-core';

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  author: varchar('author', { length: 255 }).notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  stock: integer('stock').notNull().default(0),
  isbn: varchar('isbn', { length: 20 }),
  coverImage: varchar('cover_image', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
