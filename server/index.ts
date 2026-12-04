import express from 'express';
import cors from 'cors';
import { ZodError } from 'zod';
import { handleLlmAction, type LlmAction } from './adapter';
import { casinoRouter } from './casinoRoutes';

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/api', casinoRouter);

const VALID_ACTIONS = new Set<LlmAction>([
  'oracle-profile',
  'card-anecdote',
  'bluff-challenge',
  'ephemeral-exhibit',
  'simple-explain',
]);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'arcanum-2046-api',
    mode: process.env.ANTHROPIC_API_KEY ? 'llm' : 'mock',
  });
});

app.post('/api/llm/:action', async (req, res) => {
  const action = req.params.action as LlmAction;
  if (!VALID_ACTIONS.has(action)) {
    res.status(404).json({ error: 'Unknown LLM action' });
    return;
  }
  try {
    const result = await handleLlmAction(action, req.body);
    res.json(result);
  } catch (err) {
    if (err instanceof ZodError) {
      res.status(400).json({ error: 'Invalid request payload', details: err.issues });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Arcanum 2046 API listening on http://localhost:${PORT}`);
});
