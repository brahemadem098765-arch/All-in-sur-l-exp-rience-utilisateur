import express from 'express';
import cors from 'cors';

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'arcanum-2046-api', mode: process.env.ANTHROPIC_API_KEY ? 'llm' : 'mock' });
});

app.listen(PORT, () => {
  console.log(`Arcanum 2046 API listening on http://localhost:${PORT}`);
});
