import './tracing.js';
import express from 'express';
import cors from 'cors';
import { routes } from './routes.js';
import { syncSchema } from './db.js';
import { setupConsumer } from './rabbitmq.js';

await syncSchema();

const app = express();
app.use(cors());
app.use(express.json());
app.use('/', routes);

const PORT = process.env.PORT || 8084;
app.listen(PORT, () => {
  console.log(`${process.env.OTEL_SERVICE_NAME || 'email-service'} listening on ${PORT}`);
});

setupConsumer();
