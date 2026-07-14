import amqp from 'amqplib';
import { eq } from 'drizzle-orm';
import { db } from './db.js';
import { products } from './schema.js';

async function waitForRabbitMQ(host, retries = 10, delay = 3000) {
  for (let i = 0; i < retries; i++) {
    try {
      const conn = await amqp.connect(`amqp://guest:guest@${host}:5672`);
      await conn.close();
      return;
    } catch {
      console.log(`Waiting for RabbitMQ (attempt ${i + 1}/${retries})...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
  throw new Error('RabbitMQ not reachable');
}

export async function setupConsumer() {
  try {
    await waitForRabbitMQ(process.env.RABBITMQ_HOST || 'localhost');
    const conn = await amqp.connect(`amqp://guest:guest@${process.env.RABBITMQ_HOST || 'localhost'}:5672`);
    const channel = await conn.createChannel();
    await channel.assertExchange('order_exchange', 'fanout', { durable: true });
    const { queue } = await channel.assertQueue('product_stock_queue', { durable: true });
    await channel.bindQueue(queue, 'order_exchange', '');

    console.log('Product service listening for order messages...');

    channel.consume(queue, async (msg) => {
      if (!msg) return;
      try {
        const data = JSON.parse(msg.content.toString());
        console.log('Stock check received:', data);

        const [product] = await db.select().from(products).where(eq(products.id, data.productId));
        if (!product) {
          console.log(`Product ${data.productId} not found`);
        } else if (product.stock >= data.quantity) {
          await db.update(products)
            .set({ stock: product.stock - data.quantity })
            .where(eq(products.id, data.productId));
          console.log(`Stock updated for product ${data.productId}: ${product.stock} -> ${product.stock - data.quantity}`);
        } else {
          console.log(`Insufficient stock for product ${data.productId}: have ${product.stock}, need ${data.quantity}`);
        }
        channel.ack(msg);
      } catch (err) {
        console.error('Stock check error:', err.message);
        channel.ack(msg);
      }
    });
  } catch (err) {
    console.error('RabbitMQ consumer error:', err.message);
  }
}
