import type {
  BluffChallenge,
  EphemeralExhibit,
  HouseId,
  Language,
  OracleProfile,
  ReadingLevel,
  TonePreference,
} from '@/types';
import {
  mockBluffChallenge,
  mockCardAnecdote,
  mockEphemeralExhibit,
  mockOracleProfile,
  mockSimpleExplain,
  trimWords,
} from '../../server/mockFallback';
import type {
  BluffInput,
  CardAnecdoteInput,
  CardAnecdoteOutput,
  EphemeralInput,
  OracleInput,
  OracleOutput,
  SimpleExplainInput,
  SimpleExplainOutput,
} from '../../server/schemas';
import { HOUSE_LABELS } from '@/features/a11y/i18n';

const CACHE_STORAGE_KEY = 'arcanum-llm-cache-v1';

function readClientCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, T>;
    return parsed[key] ?? null;
  } catch {
    return null;
  }
}

function writeClientCache<T>(key: string, value: T): void {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const keys = Object.keys(parsed);
    if (keys.length > 80) {
      delete parsed[keys[0]];
    }
    parsed[key] = value;
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage quota issues
  }
}

async function postLlm<TOut>(
  action: string,
  payload: unknown,
  cacheKey: string,
  offlineFn: () => TOut
): Promise<{ data: TOut; source: 'llm' | 'mock' }> {
  const cached = readClientCache<{ data: TOut; source: 'llm' | 'mock' }>(cacheKey);
  if (cached) return cached;

  try {
    const resp = await fetch(`/api/llm/${action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = (await resp.json()) as { data: TOut; source: 'llm' | 'mock' };
    writeClientCache(cacheKey, json);
    return json;
  } catch {
    const data = offlineFn();
    const res = { data, source: 'mock' as const };
    writeClientCache(cacheKey, res);
    return res;
  }
}

export async function fetchOracleProfile(input: OracleInput): Promise<OracleProfile> {
  const cacheKey = `oracle:${JSON.stringify(input)}`;
  const { data, source } = await postLlm<OracleOutput>(
    'oracle-profile',
    input,
    cacheKey,
    () => mockOracleProfile(input)
  );
  return {
    completed: true,
    house: data.house,
    houseTitle: {
      fr: input.language === 'fr' ? data.houseTitle : HOUSE_LABELS[data.house].fr,
      en: input.language === 'en' ? data.houseTitle : HOUSE_LABELS[data.house].en,
    },
    interests: data.interests,
    reading_level: data.reading_level,
    recommended_route: data.recommended_route,
    tone: data.tone,
    a11y_presets: data.a11y_presets,
    motto: {
      fr: data.motto,
      en: data.motto,
    },
    source,
  };
}

export async function fetchCardAnecdote(
  input: CardAnecdoteInput
): Promise<CardAnecdoteOutput & { source: 'llm' | 'mock' }> {
  const cacheKey = `card:${input.cardId}:${input.house}:${input.readingLevel}:${input.language}`;
  const { data, source } = await postLlm<CardAnecdoteOutput>(
    'card-anecdote',
    input,
    cacheKey,
    () => mockCardAnecdote(input)
  );
  return { ...data, source };
}

export async function fetchBluffChallenge(input: BluffInput): Promise<BluffChallenge> {
  const cacheKey = `bluff:${input.exhibitId}:d${input.difficulty}:${input.language}:${input.seed || '0'}`;
  const { data, source } = await postLlm(
    'bluff-challenge',
    input,
    cacheKey,
    () => mockBluffChallenge(input)
  );
  return { ...data, source };
}

export async function fetchEphemeralExhibit(params: {
  seedTheme: string;
  dateKey: string;
  house: HouseId;
  readingLevel: ReadingLevel;
  language: Language;
}): Promise<EphemeralExhibit> {
  const input: EphemeralInput = params;
  const cacheKey = `ephemeral:${params.dateKey}:${params.seedTheme.toLowerCase()}:${params.readingLevel}:${params.language}`;
  const { data, source } = await postLlm(
    'ephemeral-exhibit',
    input,
    cacheKey,
    () => mockEphemeralExhibit(input)
  );
  return {
    ...data,
    seedTheme: params.seedTheme,
    dateKey: params.dateKey,
    source,
  };
}

export async function fetchSimpleExplain(
  input: SimpleExplainInput
): Promise<SimpleExplainOutput & { source: 'llm' | 'mock' }> {
  const cacheKey = `simple:${input.exhibitId}:${input.readingLevel}:${input.language}`;
  const { data, source } = await postLlm<SimpleExplainOutput>(
    'simple-explain',
    input,
    cacheKey,
    () => mockSimpleExplain(input)
  );
  return { simpleText: trimWords(data.simpleText, 24), source };
}

export function getDefaultOracleMeta(): { house: HouseId; tone: TonePreference } {
  return { house: 'chronovale', tone: 'poetic' };
}
