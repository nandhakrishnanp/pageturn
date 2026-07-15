import './tracing.js';
import express from 'express';
import cors from 'cors';
import { routes } from './routes.js';
import { syncSchema } from './db.js';

await syncSchema();

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', routes);

const PORT = process.env.PORT || 8082;
app.listen(PORT, () => {
  console.log(`${process.env.OTEL_SERVICE_NAME || 'order-service'} listening on ${PORT}`);
});
