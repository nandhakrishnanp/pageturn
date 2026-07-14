import { pgTable, serial, integer, varchar, timestamp } from 'drizzle-orm/pg-core';

export const emails = pgTable('emails', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull(),
  recipient: varchar('recipient', { length: 255 }).notNull(),
  subject: varchar('subject', { length: 255 }).notNull(),
  body: varchar('body', { length: 10000 }).notNull(),
  status: varchar('status', { length: 50 }).default('sent').notNull(),
  resendId: varchar('resend_id', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
