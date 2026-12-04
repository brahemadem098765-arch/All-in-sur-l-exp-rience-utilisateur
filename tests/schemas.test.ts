import { describe, expect, it } from 'vitest';
import exhibitsData from '@content/exhibits.json';
import cardsData from '@content/cards.json';
import { handleLlmAction } from '../server/adapter';

const FORBIDDEN_TERMS = ['hogwarts', 'poudlard', 'choixpeau', 'galleon', 'gryffindor', 'slytherin', 'voldemort'];

describe('LLM adapter schemas, offline mock fallback, and IP guardrails', () => {
  it('contains zero trademarked franchise terms in static content', () => {
    const blob = (JSON.stringify(exhibitsData) + JSON.stringify(cardsData)).toLowerCase();
    for (const term of FORBIDDEN_TERMS) {
      expect(blob).not.toContain(term);
    }
  });

  it('returns validated oracle-profile in mock mode', async () => {
    const res = await handleLlmAction('oracle-profile', {
      answers: {
        interest: 'ecology',
        comfort: 'extra-clear',
        duration: 'balanced',
        a11yNeed: 'dyslexia-large',
        tone: 'poetic',
      },
      language: 'fr',
    });
    expect(res.source).toBe('mock');
    expect(res.data).toMatchObject({
      house: 'etheria',
      reading_level: 'falc',
    });
  });

  it('returns validated card-anecdote, bluff-challenge, and ephemeral-exhibit', async () => {
    const cardRes = await handleLlmAction('card-anecdote', {
      cardId: 'card-01',
      cardTitle: 'Astrolabe',
      inventor: 'Collectif',
      year: 2006,
      house: 'chronovale',
      tone: 'poetic',
      readingLevel: 'standard',
      language: 'en',
    });
    expect(cardRes.data).toHaveProperty('anecdote');

    const bluffRes = await handleLlmAction('bluff-challenge', {
      exhibitId: 'potions-03',
      exhibitTitle: 'Micro-Algae Streetlamps',
      exhibitSummary: 'Algae absorb CO2 by day and glow at night.',
      difficulty: 2,
      language: 'en',
    });
    expect((bluffRes.data as { statements: string[] }).statements).toHaveLength(3);

    const ephRes = await handleLlmAction('ephemeral-exhibit', {
      seedTheme: 'Singing Bridges',
      dateKey: '2026-12-03',
      house: 'forgelume',
      readingLevel: 'falc',
      language: 'fr',
    });
    expect((ephRes.data as { year: number }).year).toBeGreaterThanOrEqual(2026);

    const simpleRes = await handleLlmAction('simple-explain', {
      exhibitId: 'potions-03',
      title: 'Lampes aux algues',
      rawText: 'Long scientific text',
      readingLevel: 'falc',
      language: 'fr',
    });
    const simpleWords = (simpleRes.data as { simpleText: string }).simpleText.trim().split(/\s+/);
    expect(simpleWords.length).toBeLessThanOrEqual(24);
  });
});
