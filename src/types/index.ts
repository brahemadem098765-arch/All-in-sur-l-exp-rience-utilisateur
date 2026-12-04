export type RoomId = 'grand-hall' | 'potions' | 'stars' | 'voyage' | 'library';
export type WingId = Exclude<RoomId, 'grand-hall'>;
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type ReadingLevel = 'standard' | 'child' | 'falc';
export type Language = 'fr' | 'en';
export type HouseId = 'etheria' | 'forgelume' | 'sideralis' | 'chronovale';
export type TonePreference = 'poetic' | 'playful' | 'scientific';
export type InterestTag = 'ecology' | 'space' | 'mobility' | 'knowledge';
export type ExhibitIconTag = 'energy' | 'space' | 'nature' | 'ai' | 'mobility' | 'water';

export interface LocalizedText {
  fr: string;
  en: string;
}

export interface ExhibitQuiz {
  question: LocalizedText;
  options: LocalizedText[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface Exhibit {
  id: string;
  room: RoomId;
  year: number;
  title: LocalizedText;
  shortTitle?: LocalizedText;
  whyAwesome?: LocalizedText;
  iconTag?: ExhibitIconTag;
  inventor: string;
  summary: {
    standard: LocalizedText;
    child: LocalizedText;
    falc: LocalizedText;
  };
  impact: LocalizedText;
  magicParallel: LocalizedText;
  rarity: Rarity;
  svgKey: string;
  altText: LocalizedText;
  audioText: LocalizedText;
  tags: InterestTag[];
  unlockCostLunas?: number;
  quiz: ExhibitQuiz;
}

export interface InventorCard {
  id: string;
  exhibitId?: string;
  room: RoomId | 'ephemeral';
  title: LocalizedText;
  inventor: string;
  year: number;
  rarity: Rarity;
  impactScore: number;
  baseAnecdote: LocalizedText;
  svgKey: string;
  altText: LocalizedText;
  setId: 'potions' | 'stars' | 'voyage' | 'library' | 'arcanum';
  secretOnly?: boolean;
}

export interface A11ySettings {
  dyslexiaFont: boolean;
  fontSizeScale: number;
  lineHeight: 'normal' | 'relaxed' | 'spacious';
  contrast: 'default' | 'high';
  theme: 'dark' | 'light';
  reducedMotion: boolean;
  magicEffects: boolean;
  magicWand: boolean;
  showMascots: boolean;
  soundEnabled: boolean;
  readingLevel: ReadingLevel;
  gameMode: 'easy' | 'expert';
  autoTts: boolean;
  language: Language;
  cosmeticTheme: 'midnight-gold' | 'parchment-ink' | 'nebula-slate';
  avatarId: 'owl-scribe' | 'chrono-compass' | 'star-alchemist' | 'lumen-weaver';
}

export interface OracleProfile {
  completed: boolean;
  house: HouseId;
  houseTitle: LocalizedText;
  interests: InterestTag[];
  reading_level: ReadingLevel;
  recommended_route: string[];
  tone: TonePreference;
  a11y_presets: Partial<
    Pick<A11ySettings, 'readingLevel' | 'fontSizeScale' | 'lineHeight' | 'reducedMotion' | 'contrast'>
  >;
  motto: LocalizedText;
  source: 'llm' | 'mock';
}

export interface EphemeralExhibit {
  title: string;
  year: number;
  inventor: string;
  summary: string;
  magicParallel: string;
  impact: string;
  rarity: 'rare' | 'epic' | 'legendary';
  seedTheme: string;
  dateKey: string;
  source: 'llm' | 'mock';
}

export interface BluffChallenge {
  statements: [string, string, string];
  bluffIndex: 0 | 1 | 2;
  explanation: string;
  criticalThinkingTip: string;
  source: 'llm' | 'mock';
}
