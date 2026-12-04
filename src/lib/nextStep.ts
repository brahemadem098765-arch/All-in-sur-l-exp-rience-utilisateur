import type { Language, OracleProfile } from '@/types';

export interface NextStepRecommendation {
  label: { fr: string; en: string };
  speech: { fr: string; en: string };
  to: string;
}

export function getNextBestStep(params: {
  oracle: OracleProfile | null;
  visitedCount: number;
  cardsCount: number;
  lunas: number;
  roundsPlayed: number;
}): NextStepRecommendation {
  if (!params.oracle?.completed) {
    return {
      label: { fr: 'Parle à l’Oracle !', en: 'Ask the Oracle!' },
      speech: {
        fr: 'Commence par répondre aux 3 questions de l’Oracle.',
        en: 'Start by answering the 3 quick Oracle questions.',
      },
      to: '/oracle',
    };
  }

  if (params.visitedCount === 0) {
    return {
      label: { fr: 'Ouvre une carte !', en: 'Explore a card!' },
      speech: {
        fr: 'Retourne une carte d’invention pour gagner des Lunas.',
        en: 'Flip an invention card to earn Lunas.',
      },
      to: '/visiter',
    };
  }

  if (params.roundsPlayed === 0) {
    return {
      label: { fr: 'Tourne la roue !', en: 'Spin the wheel!' },
      speech: {
        fr: 'Fais tourner la roue dans le coin jeu.',
        en: 'Spin the wheel in the play tab.',
      },
      to: '/roue',
    };
  }

  if (params.lunas >= 25 && params.cardsCount < 5) {
    return {
      label: { fr: 'Ouvre un booster !', en: 'Open a pack!' },
      speech: {
        fr: 'Tu as assez de Lunas pour ouvrir un paquet de cartes.',
        en: 'You have enough Lunas to open a card pack.',
      },
      to: '/cartes',
    };
  }

  return {
    label: { fr: 'Trouve le bluff !', en: 'Spot the bluff!' },
    speech: {
      fr: 'Essaie de trouver la fausse phrase du Conservateur.',
      en: 'Try to spot the Curator’s false statement.',
    },
    to: '/bluff',
  };
}

export function formatNextStepText(rec: NextStepRecommendation, lang: Language): string {
  return rec.label[lang];
}
