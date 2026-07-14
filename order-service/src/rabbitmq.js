import amqp from 'amqplib';

let channel = null;

async function getChannel() {
  if (!channel) {
    const conn = await amqp.connect(`amqp://guest:guest@${process.env.RABBITMQ_HOST || 'localhost'}:5672`);
    channel = await conn.createChannel();
    await channel.assertExchange('order_exchange', 'fanout', { durable: true });
  }
  return channel;
}

export async function publishOrder(order) {
  try {
    const ch = await getChannel();
    ch.publish('order_exchange', '', Buffer.from(JSON.stringify(order)), { persistent: true });
    console.log('Order published to RabbitMQ:', order.orderId);
  } catch (err) {
    console.error('Failed to publish order:', err.message);
  }
}
