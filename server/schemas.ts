import { z } from 'zod';

export const LanguageSchema = z.enum(['fr', 'en']);
export const ReadingLevelSchema = z.enum(['standard', 'child', 'falc']);
export const HouseSchema = z.enum(['etheria', 'forgelume', 'sideralis', 'chronovale']);
export const InterestSchema = z.enum(['ecology', 'space', 'mobility', 'knowledge']);
export const ToneSchema = z.enum(['poetic', 'playful', 'scientific']);

export const OracleInputSchema = z.object({
  answers: z.object({
    interest: InterestSchema,
    comfort: z.enum(['standard', 'simple', 'extra-clear']),
    duration: z.enum(['quick', 'balanced', 'deep']),
    a11yNeed: z.enum(['none', 'dyslexia-large', 'high-contrast', 'calm-motion']),
    tone: ToneSchema,
  }),
  language: LanguageSchema,
});

export const OracleOutputSchema = z.object({
  house: HouseSchema,
  houseTitle: z.string().min(2).max(80),
  interests: z.array(InterestSchema).min(1).max(4),
  reading_level: ReadingLevelSchema,
  recommended_route: z.array(z.string()).min(3).max(6),
  tone: ToneSchema,
  a11y_presets: z.object({
    readingLevel: ReadingLevelSchema,
    fontSizeScale: z.number().min(0.9).max(1.4),
    lineHeight: z.enum(['normal', 'relaxed', 'spacious']),
    reducedMotion: z.boolean(),
    contrast: z.enum(['default', 'high']),
    dyslexiaFont: z.boolean(),
  }),
  motto: z.string().min(6).max(95),
});

export const SimpleExplainInputSchema = z.object({
  exhibitId: z.string().min(1),
  title: z.string().min(1),
  rawText: z.string().min(1),
  readingLevel: ReadingLevelSchema,
  language: LanguageSchema,
});

export const SimpleExplainOutputSchema = z.object({
  simpleText: z.string().min(8).max(190),
});

export const CardAnecdoteInputSchema = z.object({
  cardId: z.string().min(1),
  cardTitle: z.string().min(1),
  inventor: z.string().min(1),
  year: z.number().int().min(2006).max(2046),
  house: HouseSchema,
  tone: ToneSchema,
  readingLevel: ReadingLevelSchema,
  language: LanguageSchema,
});

export const CardAnecdoteOutputSchema = z.object({
  anecdote: z.string().min(15).max(340),
  magicNote: z.string().min(5).max(140),
});

export const BluffInputSchema = z.object({
  exhibitId: z.string().min(1),
  exhibitTitle: z.string().min(1),
  exhibitSummary: z.string().min(1),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  language: LanguageSchema,
  seed: z.string().optional(),
});

export const BluffOutputSchema = z.object({
  statements: z.tuple([
    z.string().min(10).max(220),
    z.string().min(10).max(220),
    z.string().min(10).max(220),
  ]),
  bluffIndex: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  explanation: z.string().min(15).max(300),
  criticalThinkingTip: z.string().min(10).max(180),
});

export const EphemeralInputSchema = z.object({
  seedTheme: z.string().min(2).max(60),
  dateKey: z.string().min(4).max(20),
  house: HouseSchema,
  readingLevel: ReadingLevelSchema,
  language: LanguageSchema,
});

export const EphemeralOutputSchema = z.object({
  title: z.string().min(4).max(90),
  year: z.number().int().min(2026).max(2046),
  inventor: z.string().min(3).max(70),
  summary: z.string().min(25).max(520),
  magicParallel: z.string().min(10).max(200),
  impact: z.string().min(10).max(240),
  rarity: z.enum(['rare', 'epic', 'legendary']),
});

export type OracleInput = z.infer<typeof OracleInputSchema>;
export type OracleOutput = z.infer<typeof OracleOutputSchema>;
export type CardAnecdoteInput = z.infer<typeof CardAnecdoteInputSchema>;
export type CardAnecdoteOutput = z.infer<typeof CardAnecdoteOutputSchema>;
export type BluffInput = z.infer<typeof BluffInputSchema>;
export type BluffOutput = z.infer<typeof BluffOutputSchema>;
export type EphemeralInput = z.infer<typeof EphemeralInputSchema>;
export type EphemeralOutput = z.infer<typeof EphemeralOutputSchema>;
export type SimpleExplainInput = z.infer<typeof SimpleExplainInputSchema>;
export type SimpleExplainOutput = z.infer<typeof SimpleExplainOutputSchema>;
