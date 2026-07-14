import amqp from 'amqplib';
import { Resend } from 'resend';
import { db } from './db.js';
import { emails } from './schema.js';

const resend = new Resend(process.env.RESEND_API_KEY);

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
    const { queue } = await channel.assertQueue('email_notification_queue', { durable: true });
    await channel.bindQueue(queue, 'order_exchange', '');

    console.log('Email service listening for order messages...');

    channel.consume(queue, async (msg) => {
      if (!msg) return;
      try {
        const data = JSON.parse(msg.content.toString());
        console.log('Email notification received:', JSON.stringify(data, null, 2));

        const recipient = process.env.DEFAULT_RECIPIENT || `user_${data.userId}@pageturn.com`;
        const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#FFF8F0;font-family:'Inter',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(92,58,33,0.1);">
          <tr>
            <td style="background:#5C3A21;padding:32px 40px;text-align:center;">
              <h1 style="margin:0;font-family:Georgia,serif;color:#D4A853;font-size:24px;">📖 PageTurn</h1>
              <p style="margin:8px 0 0;color:rgba(255,255,255,0.7);font-size:14px;">Order Confirmation</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 20px;font-size:16px;color:#2D1810;">Thank you for your order!</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E8D5C4;border-radius:6px;">
                <tr><td style="padding:16px 20px;background:#FFF8F0;border-bottom:1px solid #E8D5C4;font-size:14px;color:#8B7355;">Order #${data.orderId}</td></tr>
                <tr><td style="padding:12px 20px;border-bottom:1px solid #E8D5C4;font-size:15px;color:#2D1810;"><span style="font-weight:600;">Product:</span> #${data.productId}</td></tr>
                <tr><td style="padding:12px 20px;border-bottom:1px solid #E8D5C4;font-size:15px;color:#2D1810;"><span style="font-weight:600;">Quantity:</span> ${data.quantity}</td></tr>
                <tr><td style="padding:12px 20px;font-size:18px;color:#5C3A21;font-weight:700;">Total: $${data.total}</td></tr>
              </table>
              <p style="margin:24px 0 0;font-size:14px;color:#8B7355;line-height:1.6;">Your order is confirmed and being processed. You'll receive a shipping update soon.</p>
            </td>
          </tr>
          <tr>
            <td style="background:#3D2413;padding:20px 40px;text-align:center;">
              <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.5);">&copy; 2026 PageTurn Bookstore</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

        let resendId = null;
        let status = 'sent';

        if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== 're_xxxxxxxxx') {
          const { data: rd, error } = await resend.emails.send({
            from: 'PageTurn <onboarding@resend.dev>',
            to: [recipient],
            subject: `Order #${data.orderId} Confirmed`,
            html,
          });

          if (error) {
            console.error('Resend error:', error);
            status = 'failed';
          } else {
            resendId = rd.id;
            console.log(`Email sent via Resend: ${rd.id}`);
          }
        } else {
          console.log('Resend API key not configured — email logged only');
        }

        await db.insert(emails).values({
          orderId: data.orderId,
          recipient,
          subject: `Order #${data.orderId} Confirmed`,
          body: html,
          status,
          resendId,
        });

        console.log(`Email record saved for order ${data.orderId} [${status}]`);
        channel.ack(msg);
      } catch (err) {
        console.error('Email consumer error:', err.message);
        channel.ack(msg);
      }
    });
  } catch (err) {
    console.error('RabbitMQ consumer error:', err.message);
  }
}
