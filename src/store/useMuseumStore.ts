import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  A11ySettings,
  Language,
  OracleProfile,
} from '@/types';
import { applyEarn, applySpend, LUNAS_RULES } from '@/lib/economy';

export interface LedgerEntry {
  id: string;
  timestamp: number;
  delta: number;
  reason: string;
}

interface MuseumState {
  a11y: A11ySettings;
  oracle: OracleProfile | null;
  lunas: number;
  ledger: LedgerEntry[];
  visitedExhibits: string[];
  solvedQuizzes: string[];
  unlockedVaultExhibits: string[];
  unlockedCards: string[];
  cardCounts: Record<string, number>;
  boostersSinceEpic: number;
  freeSpinsLeft: number;
  wingsSpunBonusGranted: string[];
  bluffScore: number;
  bluffStreak: number;
  claimedEphemeralDates: string[];
  claimedEasterEggs: string[];
  unlockedThemes: Array<A11ySettings['cosmeticTheme']>;
  unlockedAvatars: Array<A11ySettings['avatarId']>;
  completedSetsRewarded: string[];
  pokerHandsClaimed: string[];
  seenTutorials: string[];
  sessionWon: number;
  sessionLost: number;
  roundsPlayed: number;
  lastBreakNudgeAt: number;
  owlToast: string | null;
  liveAnnouncement: string;
  lastGameEvent: { type: 'spin' | 'win' | 'lose' | 'jackpot' | 'card'; ts: number } | null;

  // Actions
  updateA11y: (patch: Partial<A11ySettings>) => void;
  resetA11y: () => void;
  setLanguage: (lang: Language) => void;
  announce: (message: string) => void;
  emitGameEvent: (type: 'spin' | 'win' | 'lose' | 'jackpot' | 'card') => void;
  showOwlToast: (message: string) => void;
  dismissOwlToast: () => void;
  markTutorialSeen: (gameId: string) => void;
  resetTutorial: (gameId: string) => void;
  recordCasinoRound: (netDelta: number) => void;
  dismissBreakNudge: () => void;
  claimPokerHand: (handId: string, bonus: number) => boolean;
  setOracleProfile: (profile: OracleProfile) => void;
  earnLunas: (amount: number, reason: string) => void;
  spendLunas: (cost: number, reason: string) => boolean;
  ensureSafetyFloor: () => void;
  markExhibitVisited: (exhibitId: string, roomId?: string) => boolean;
  markQuizSolved: (exhibitId: string) => boolean;
  unlockVaultExhibit: (exhibitId: string, cost: number) => boolean;
  addCardsToCollection: (
    cardIds: string[],
    refundLunas: number,
    hitEpicOrBetter: boolean
  ) => void;
  consumeFreeSpinOrPay: () => boolean;
  recordBluffResult: (won: boolean, stake: number, payout: number) => void;
  claimEphemeralVisit: (dateKey: string) => boolean;
  claimEasterEgg: (eggId: string, bonusLunas: number, secretCardId?: string) => boolean;
  unlockCosmeticTheme: (theme: A11ySettings['cosmeticTheme'], cost: number) => boolean;
  unlockAvatar: (avatar: A11ySettings['avatarId'], cost: number) => boolean;
  markSetJackpotRewarded: (setId: string) => boolean;
}

function getInitialReducedMotion(): boolean {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export const DEFAULT_A11Y: A11ySettings = {
  dyslexiaFont: false,
  fontSizeScale: 1,
  lineHeight: 'relaxed',
  contrast: 'default',
  theme: 'dark',
  reducedMotion: getInitialReducedMotion(),
  magicEffects: !getInitialReducedMotion(),
  magicWand: !getInitialReducedMotion(),
  showMascots: true,
  soundEnabled: false,
  readingLevel: 'standard',
  gameMode: 'easy',
  autoTts: false,
  language: 'fr',
  cosmeticTheme: 'midnight-gold',
  avatarId: 'owl-scribe',
};

function makeEntry(delta: number, reason: string): LedgerEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    delta,
    reason,
  };
}

export const useMuseumStore = create<MuseumState>()(
  persist(
    (set, get) => ({
      a11y: DEFAULT_A11Y,
      oracle: null,
      lunas: LUNAS_RULES.INITIAL_POUCH,
      ledger: [makeEntry(LUNAS_RULES.INITIAL_POUCH, 'Bourse de bienvenue / Welcome pouch')],
      visitedExhibits: [],
      solvedQuizzes: [],
      unlockedVaultExhibits: [],
      unlockedCards: [],
      cardCounts: {},
      boostersSinceEpic: 0,
      freeSpinsLeft: 1,
      wingsSpunBonusGranted: [],
      bluffScore: 0,
      bluffStreak: 0,
      claimedEphemeralDates: [],
      claimedEasterEggs: [],
      unlockedThemes: ['midnight-gold'],
      unlockedAvatars: ['owl-scribe'],
      completedSetsRewarded: [],
      pokerHandsClaimed: [],
      seenTutorials: [],
      sessionWon: 0,
      sessionLost: 0,
      roundsPlayed: 0,
      lastBreakNudgeAt: 0,
      owlToast: null,
      liveAnnouncement: '',
      lastGameEvent: null,

      updateA11y: (patch) =>
        set((state) => ({
          a11y: { ...state.a11y, ...patch },
        })),

      resetA11y: () =>
        set(() => ({
          a11y: {
            ...DEFAULT_A11Y,
            reducedMotion: getInitialReducedMotion(),
            magicEffects: !getInitialReducedMotion(),
            magicWand: !getInitialReducedMotion(),
          },
        })),

      setLanguage: (language) =>
        set((state) => ({
          a11y: { ...state.a11y, language },
        })),

      announce: (message) =>
        set(() => ({
          liveAnnouncement: message,
        })),

      emitGameEvent: (type) =>
        set(() => ({
          lastGameEvent: { type, ts: Date.now() },
        })),

      showOwlToast: (message) =>
        set(() => ({
          owlToast: message,
          liveAnnouncement: message,
        })),

      dismissOwlToast: () =>
        set(() => ({
          owlToast: null,
        })),

      markTutorialSeen: (gameId) =>
        set((state) => ({
          seenTutorials: state.seenTutorials.includes(gameId)
            ? state.seenTutorials
            : [...state.seenTutorials, gameId],
        })),

      resetTutorial: (gameId) =>
        set((state) => ({
          seenTutorials: state.seenTutorials.filter((id) => id !== gameId),
        })),

      recordCasinoRound: (netDelta) =>
        set((state) => ({
          roundsPlayed: state.roundsPlayed + 1,
          sessionWon: netDelta > 0 ? state.sessionWon + netDelta : state.sessionWon,
          sessionLost: netDelta < 0 ? state.sessionLost + Math.abs(netDelta) : state.sessionLost,
        })),

      dismissBreakNudge: () =>
        set((state) => ({
          lastBreakNudgeAt: state.roundsPlayed,
        })),

      claimPokerHand: (handId, bonus) => {
        const state = get();
        if (state.pokerHandsClaimed.includes(handId)) return false;
        set({
          pokerHandsClaimed: [...state.pokerHandsClaimed, handId],
          lunas: applyEarn(state.lunas, bonus),
          ledger: [makeEntry(bonus, `Main de Poker: ${handId}`), ...state.ledger].slice(0, 30),
        });
        return true;
      },

      setOracleProfile: (profile) =>
        set((state) => {
          const firstTime = !state.oracle?.completed;
          const nextLunas = firstTime
            ? applyEarn(state.lunas, LUNAS_RULES.ORACLE_COMPLETE)
            : state.lunas;
          const nextLedger = firstTime
            ? [makeEntry(LUNAS_RULES.ORACLE_COMPLETE, 'Chapeau Oracle'), ...state.ledger].slice(0, 30)
            : state.ledger;
          return {
            oracle: profile,
            lunas: nextLunas,
            ledger: nextLedger,
            a11y: {
              ...state.a11y,
              readingLevel: profile.reading_level,
              ...(profile.a11y_presets || {}),
            },
          };
        }),

      earnLunas: (amount, reason) =>
        set((state) => ({
          lunas: applyEarn(state.lunas, amount),
          ledger: [makeEntry(amount, reason), ...state.ledger].slice(0, 30),
        })),

      spendLunas: (cost, reason) => {
        const state = get();
        const res = applySpend(state.lunas, cost);
        if (!res.ok) return false;
        set({
          lunas: res.nextBalance,
          ledger: [makeEntry(-cost, reason), ...state.ledger].slice(0, 30),
        });
        return true;
      },

      ensureSafetyFloor: () =>
        set((state) => {
          if (state.lunas > 0) return state;
          return {
            lunas: LUNAS_RULES.SAFETY_FLOOR_GRANT,
            ledger: [
              makeEntry(LUNAS_RULES.SAFETY_FLOOR_GRANT, 'Bourse solidaire / Solidarity grant'),
              ...state.ledger,
            ].slice(0, 30),
          };
        }),

      markExhibitVisited: (exhibitId, roomId) => {
        const state = get();
        if (state.visitedExhibits.includes(exhibitId)) return false;
        const grantFreeSpin =
          roomId &&
          roomId !== 'grand-hall' &&
          !state.wingsSpunBonusGranted.includes(roomId);
        set({
          visitedExhibits: [...state.visitedExhibits, exhibitId],
          lunas: applyEarn(state.lunas, LUNAS_RULES.EXHIBIT_DISCOVER),
          ledger: [
            makeEntry(LUNAS_RULES.EXHIBIT_DISCOVER, `Découverte / Discovery: ${exhibitId}`),
            ...state.ledger,
          ].slice(0, 30),
          freeSpinsLeft: grantFreeSpin ? state.freeSpinsLeft + 1 : state.freeSpinsLeft,
          wingsSpunBonusGranted: grantFreeSpin && roomId
            ? [...state.wingsSpunBonusGranted, roomId]
            : state.wingsSpunBonusGranted,
        });
        return true;
      },

      markQuizSolved: (exhibitId) => {
        const state = get();
        if (state.solvedQuizzes.includes(exhibitId)) return false;
        set({
          solvedQuizzes: [...state.solvedQuizzes, exhibitId],
          lunas: applyEarn(state.lunas, LUNAS_RULES.QUIZ_CORRECT),
          ledger: [
            makeEntry(LUNAS_RULES.QUIZ_CORRECT, `Quiz: ${exhibitId}`),
            ...state.ledger,
          ].slice(0, 30),
        });
        return true;
      },

      unlockVaultExhibit: (exhibitId, cost) => {
        const state = get();
        if (state.unlockedVaultExhibits.includes(exhibitId)) return true;
        const res = applySpend(state.lunas, cost);
        if (!res.ok) return false;
        set({
          lunas: res.nextBalance,
          unlockedVaultExhibits: [...state.unlockedVaultExhibits, exhibitId],
          ledger: [
            makeEntry(-cost, `Coffre / Vault: ${exhibitId}`),
            ...state.ledger,
          ].slice(0, 30),
        });
        return true;
      },

      addCardsToCollection: (cardIds, refundLunas, hitEpicOrBetter) =>
        set((state) => {
          const nextCounts = { ...state.cardCounts };
          const nextUnlocked = new Set(state.unlockedCards);
          for (const id of cardIds) {
            nextCounts[id] = (nextCounts[id] || 0) + 1;
            nextUnlocked.add(id);
          }
          const nextLunas =
            refundLunas > 0 ? applyEarn(state.lunas, refundLunas) : state.lunas;
          const nextLedger =
            refundLunas > 0
              ? [makeEntry(refundLunas, 'Doublons Cartes / Duplicate refund'), ...state.ledger].slice(0, 30)
              : state.ledger;
          return {
            unlockedCards: Array.from(nextUnlocked),
            cardCounts: nextCounts,
            lunas: nextLunas,
            ledger: nextLedger,
            boostersSinceEpic: hitEpicOrBetter ? 0 : state.boostersSinceEpic + 1,
          };
        }),

      consumeFreeSpinOrPay: () => {
        const state = get();
        if (state.freeSpinsLeft > 0) {
          set({ freeSpinsLeft: state.freeSpinsLeft - 1 });
          return true;
        }
        const res = applySpend(state.lunas, LUNAS_RULES.WHEEL_EXTRA_SPIN_COST);
        if (!res.ok) return false;
        set({
          lunas: res.nextBalance,
          ledger: [
            makeEntry(-LUNAS_RULES.WHEEL_EXTRA_SPIN_COST, 'Tour de Roue / Wheel spin'),
            ...state.ledger,
          ].slice(0, 30),
        });
        return true;
      },

      recordBluffResult: (won, stake, payout) =>
        set((state) => {
          const delta = won ? payout - stake : -stake;
          const nextLunas = Math.max(0, state.lunas + delta);
          const nextStreak = won ? state.bluffStreak + 1 : 0;
          const nextScore = won ? state.bluffScore + 1 : state.bluffScore;
          return {
            lunas: nextLunas,
            bluffScore: nextScore,
            bluffStreak: nextStreak,
            ledger: [
              makeEntry(delta, won ? 'Bluff remporté / Bluff won' : 'Bluff manqué / Bluff missed'),
              ...state.ledger,
            ].slice(0, 30),
          };
        }),

      claimEphemeralVisit: (dateKey) => {
        const state = get();
        if (state.claimedEphemeralDates.includes(dateKey)) return false;
        set({
          claimedEphemeralDates: [...state.claimedEphemeralDates, dateKey],
          lunas: applyEarn(state.lunas, LUNAS_RULES.EPHEMERAL_INSPECT),
          ledger: [
            makeEntry(LUNAS_RULES.EPHEMERAL_INSPECT, `Salle des Éphémères (${dateKey})`),
            ...state.ledger,
          ].slice(0, 30),
        });
        return true;
      },

      claimEasterEgg: (eggId, bonusLunas, secretCardId) => {
        const state = get();
        if (state.claimedEasterEggs.includes(eggId)) return false;
        const nextUnlocked = secretCardId
          ? Array.from(new Set([...state.unlockedCards, secretCardId]))
          : state.unlockedCards;
        const nextCounts = secretCardId
          ? { ...state.cardCounts, [secretCardId]: (state.cardCounts[secretCardId] || 0) + 1 }
          : state.cardCounts;
        set({
          claimedEasterEggs: [...state.claimedEasterEggs, eggId],
          unlockedCards: nextUnlocked,
          cardCounts: nextCounts,
          lunas: applyEarn(state.lunas, bonusLunas),
          ledger: [
            makeEntry(bonusLunas, `Secret d'Arcanum: ${eggId}`),
            ...state.ledger,
          ].slice(0, 30),
        });
        return true;
      },

      unlockCosmeticTheme: (theme, cost) => {
        const state = get();
        if (state.unlockedThemes.includes(theme)) {
          set({ a11y: { ...state.a11y, cosmeticTheme: theme } });
          return true;
        }
        const res = applySpend(state.lunas, cost);
        if (!res.ok) return false;
        set({
          lunas: res.nextBalance,
          unlockedThemes: [...state.unlockedThemes, theme],
          a11y: { ...state.a11y, cosmeticTheme: theme },
          ledger: [makeEntry(-cost, `Thème / Theme: ${theme}`), ...state.ledger].slice(0, 30),
        });
        return true;
      },

      unlockAvatar: (avatar, cost) => {
        const state = get();
        if (state.unlockedAvatars.includes(avatar)) {
          set({ a11y: { ...state.a11y, avatarId: avatar } });
          return true;
        }
        const res = applySpend(state.lunas, cost);
        if (!res.ok) return false;
        set({
          lunas: res.nextBalance,
          unlockedAvatars: [...state.unlockedAvatars, avatar],
          a11y: { ...state.a11y, avatarId: avatar },
          ledger: [makeEntry(-cost, `Avatar: ${avatar}`), ...state.ledger].slice(0, 30),
        });
        return true;
      },

      markSetJackpotRewarded: (setId) => {
        const state = get();
        if (state.completedSetsRewarded.includes(setId)) return false;
        set({
          completedSetsRewarded: [...state.completedSetsRewarded, setId],
          lunas: applyEarn(state.lunas, LUNAS_RULES.SET_COMPLETION_JACKPOT),
          ledger: [
            makeEntry(LUNAS_RULES.SET_COMPLETION_JACKPOT, `Jackpot Collection: ${setId}`),
            ...state.ledger,
          ].slice(0, 30),
        });
        return true;
      },
    }),
    {
      name: 'arcanum-2046-state-v1',
      partialize: (state) => ({
        a11y: state.a11y,
        oracle: state.oracle,
        lunas: state.lunas,
        ledger: state.ledger,
        visitedExhibits: state.visitedExhibits,
        solvedQuizzes: state.solvedQuizzes,
        unlockedVaultExhibits: state.unlockedVaultExhibits,
        unlockedCards: state.unlockedCards,
        cardCounts: state.cardCounts,
        boostersSinceEpic: state.boostersSinceEpic,
        freeSpinsLeft: state.freeSpinsLeft,
        wingsSpunBonusGranted: state.wingsSpunBonusGranted,
        bluffScore: state.bluffScore,
        bluffStreak: state.bluffStreak,
        claimedEphemeralDates: state.claimedEphemeralDates,
        claimedEasterEggs: state.claimedEasterEggs,
        unlockedThemes: state.unlockedThemes,
        unlockedAvatars: state.unlockedAvatars,
        completedSetsRewarded: state.completedSetsRewarded,
        pokerHandsClaimed: state.pokerHandsClaimed,
        seenTutorials: state.seenTutorials,
      }),
    }
  )
);
