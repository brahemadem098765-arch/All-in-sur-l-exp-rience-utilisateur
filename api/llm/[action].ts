import { handleLlmAction, type LlmAction } from '../../server/adapter';

const VALID = new Set<LlmAction>([
  'oracle-profile',
  'card-anecdote',
  'bluff-challenge',
  'ephemeral-exhibit',
  'simple-explain',
]);

export default async function handler(req: { method?: string; query?: { action?: string }; body?: unknown }, res: { status: (code: number) => { json: (data: unknown) => void } }) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const action = req.query?.action as LlmAction;
  if (!VALID.has(action)) {
    res.status(404).json({ error: 'Unknown LLM action' });
    return;
  }
  try {
    const result = await handleLlmAction(action, req.body);
    res.status(200).json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Bad request' });
  }
}
