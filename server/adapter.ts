import { z } from 'zod';
import exhibitsData from '../content/exhibits.json' with { type: 'json' };
import { llmServerCache } from './cache';
import {
  buildBluffPrompt,
  buildCardAnecdotePrompt,
  buildEphemeralPrompt,
  buildOraclePrompt,
  buildSimpleExplainPrompt,
} from './prompts';
import {
  mockBluffChallenge,
  mockCardAnecdote,
  mockEphemeralExhibit,
  mockOracleProfile,
  mockSimpleExplain,
  trimWords,
} from './mockFallback';
import {
  BluffInputSchema,
  BluffOutputSchema,
  CardAnecdoteInputSchema,
  CardAnecdoteOutputSchema,
  EphemeralInputSchema,
  EphemeralOutputSchema,
  OracleInputSchema,
  OracleOutputSchema,
  SimpleExplainInputSchema,
  SimpleExplainOutputSchema,
} from './schemas';
import type { Exhibit } from '../src/types';

const exhibits = exhibitsData as Exhibit[];
const CATALOG_IDS = exhibits.filter((e) => !e.unlockCostLunas).map((e) => e.id);

export type LlmAction =
  | 'oracle-profile'
  | 'card-anecdote'
  | 'bluff-challenge'
  | 'ephemeral-exhibit'
  | 'simple-explain';

function extractJson(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function callAnthropic(system: string, user: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }
  const model = process.env.LLM_MODEL || 'claude-3-5-haiku-latest';

  const attempt = async (): Promise<string> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 700,
          temperature: 0.5,
          system,
          messages: [{ role: 'user', content: user }],
        }),
        signal: controller.signal,
      });
      if (!resp.ok) {
        throw new Error(`HTTP_${resp.status}`);
      }
      const data = (await resp.json()) as {
        content?: Array<{ type: string; text?: string }>;
      };
      const text = data.content?.find((c) => c.type === 'text')?.text;
      if (!text) throw new Error('EMPTY_RESPONSE');
      return text;
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    return await attempt();
  } catch {
    return await attempt();
  }
}

async function executeWithFallback<TIn, TOut>(opts: {
  cacheKey: string;
  inputSchema: z.ZodType<TIn>;
  outputSchema: z.ZodType<TOut>;
  rawInput: unknown;
  buildPrompt: (input: TIn) => { system: string; user: string };
  mockFn: (input: TIn) => TOut;
}): Promise<{ data: TOut; source: 'llm' | 'mock'; cached: boolean }> {
  const parsedInput = opts.inputSchema.parse(opts.rawInput);
  const hit = llmServerCache.get(opts.cacheKey) as
    | { data: TOut; source: 'llm' | 'mock' }
    | undefined;
  if (hit) {
    return { ...hit, cached: true };
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    const data = opts.outputSchema.parse(opts.mockFn(parsedInput));
    llmServerCache.set(opts.cacheKey, { data, source: 'mock' });
    return { data, source: 'mock', cached: false };
  }

  try {
    const { system, user } = opts.buildPrompt(parsedInput);
    const raw = await callAnthropic(system, user);
    const json = extractJson(raw);
    const validated = opts.outputSchema.parse(json);
    llmServerCache.set(opts.cacheKey, { data: validated, source: 'llm' });
    return { data: validated, source: 'llm', cached: false };
  } catch {
    const data = opts.outputSchema.parse(opts.mockFn(parsedInput));
    llmServerCache.set(opts.cacheKey, { data, source: 'mock' });
    return { data, source: 'mock', cached: false };
  }
}

export async function handleLlmAction(action: LlmAction, body: unknown) {
  switch (action) {
    case 'oracle-profile': {
      const key = `oracle:${JSON.stringify(body)}`;
      return executeWithFallback({
        cacheKey: key,
        inputSchema: OracleInputSchema,
        outputSchema: OracleOutputSchema,
        rawInput: body,
        buildPrompt: (inp) => buildOraclePrompt(inp, CATALOG_IDS),
        mockFn: mockOracleProfile,
      });
    }
    case 'card-anecdote': {
      const key = `card:${JSON.stringify(body)}`;
      return executeWithFallback({
        cacheKey: key,
        inputSchema: CardAnecdoteInputSchema,
        outputSchema: CardAnecdoteOutputSchema,
        rawInput: body,
        buildPrompt: buildCardAnecdotePrompt,
        mockFn: mockCardAnecdote,
      });
    }
    case 'bluff-challenge': {
      const key = `bluff:${JSON.stringify(body)}`;
      return executeWithFallback({
        cacheKey: key,
        inputSchema: BluffInputSchema,
        outputSchema: BluffOutputSchema,
        rawInput: body,
        buildPrompt: buildBluffPrompt,
        mockFn: mockBluffChallenge,
      });
    }
    case 'ephemeral-exhibit': {
      const key = `ephemeral:${JSON.stringify(body)}`;
      return executeWithFallback({
        cacheKey: key,
        inputSchema: EphemeralInputSchema,
        outputSchema: EphemeralOutputSchema,
        rawInput: body,
        buildPrompt: buildEphemeralPrompt,
        mockFn: mockEphemeralExhibit,
      });
    }
    case 'simple-explain': {
      const key = `simple:${JSON.stringify(body)}`;
      const res = await executeWithFallback({
        cacheKey: key,
        inputSchema: SimpleExplainInputSchema,
        outputSchema: SimpleExplainOutputSchema,
        rawInput: body,
        buildPrompt: buildSimpleExplainPrompt,
        mockFn: mockSimpleExplain,
      });
      return {
        ...res,
        data: { simpleText: trimWords(res.data.simpleText, 24) },
      };
    }
  }
}
