import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

const MARKETPLACES = ['UK','US','DE','FR','IT','ES','NL','SE','PL','BE','CA','MX','BR','AU','JP','SG','IN','AE','SA','TR','EG'];
app.get('/api/marketplaces', (_req, res) => res.json(MARKETPLACES));

app.get('/api/sp-api/products', (_req, res) => {
  res.json({ message: 'SP-API live wiring pending credentials', fallback: true });
});

app.use((err: any, _req: any, res: any, _next: any) => {
  res.status(500).json({ error: err.message });
});

export default app;
