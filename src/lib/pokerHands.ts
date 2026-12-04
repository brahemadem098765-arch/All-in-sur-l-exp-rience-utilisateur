import type { InventorCard } from '@/types';

export interface PokerHandResult {
  handId:
    | 'royal-arcanum'
    | 'chrono-straight'
    | 'four-wing'
    | 'full-house'
    | 'three-wing'
    | 'two-pair'
    | 'pair'
    | 'high-card';
  title: { fr: string; en: string };
  explanation: { fr: string; en: string };
  bonusLunas: number;
}

export function evaluateInventorHand(cards: InventorCard[]): PokerHandResult {
  if (cards.length !== 5) {
    throw new Error('Exactly 5 cards are required to evaluate an Arcanum Poker Hand.');
  }

  const roomCounts = new Map<string, number>();
  for (const c of cards) {
    roomCounts.set(c.room, (roomCounts.get(c.room) || 0) + 1);
  }
  const counts = Array.from(roomCounts.values()).sort((a, b) => b - a);
  const uniqueRooms = roomCounts.size;

  const sortedYears = cards.map((c) => c.year).sort((a, b) => a - b);
  const allDistinctYears = new Set(sortedYears).size === 5;
  const maxGap = sortedYears[4] - sortedYears[0];
  const isChronoStraight = allDistinctYears && maxGap <= 20;
  const hasHighRarity = cards.some((c) => c.rarity === 'legendary' || c.rarity === 'epic');

  if (uniqueRooms === 5 && hasHighRarity) {
    return {
      handId: 'royal-arcanum',
      title: { fr: 'Quinte Royale de l’Arcanum', en: 'Arcanum Royal Flush' },
      explanation: {
        fr: '5 salles différentes réunies avec une carte Épique ou Légendaire : l’équilibre parfait du musée !',
        en: 'All 5 rooms represented alongside an Epic or Legendary card: total museum harmony!',
      },
      bonusLunas: 45,
    };
  }

  if (isChronoStraight) {
    return {
      handId: 'chrono-straight',
      title: {
        fr: `Suite Chronologique (${sortedYears[0]}–${sortedYears[4]})`,
        en: `Chronological Straight (${sortedYears[0]}–${sortedYears[4]})`,
      },
      explanation: {
        fr: '5 années distinctes qui s’enchaînent sur moins de 20 ans — une belle fresque historique.',
        en: '5 distinct invention years spanning 20 years or less — a cohesive timeline streak.',
      },
      bonusLunas: 35,
    };
  }

  if (counts[0] >= 4) {
    return {
      handId: 'four-wing',
      title: { fr: 'Carré d’Aile', en: 'Four of a Wing' },
      explanation: {
        fr: '4 inventions issues de la même aile thématique forment un carré puissant.',
        en: '4 inventions drawn from the same museum wing form a powerful four-of-a-kind.',
      },
      bonusLunas: 30,
    };
  }

  if (counts[0] === 3 && counts[1] === 2) {
    return {
      handId: 'full-house',
      title: { fr: 'Full de l’Atelier', en: 'Curator’s Full House' },
      explanation: {
        fr: 'Un brelan d’une aile associé à une paire d’une autre aile : synergie interdisciplinaire.',
        en: 'Three inventions from one wing paired with two from another: cross-disciplinary synergy.',
      },
      bonusLunas: 25,
    };
  }

  if (counts[0] === 3) {
    return {
      handId: 'three-wing',
      title: { fr: 'Brelan d’Aile', en: 'Three of a Wing' },
      explanation: {
        fr: '3 cartes partageant la même aile thématique.',
        en: '3 cards sharing the same thematic museum wing.',
      },
      bonusLunas: 15,
    };
  }

  if (counts[0] === 2 && counts[1] === 2) {
    return {
      handId: 'two-pair',
      title: { fr: 'Double Paire d’Époque', en: 'Era Two Pair' },
      explanation: {
        fr: 'Deux paires de salles distinctes dialoguent dans votre main.',
        en: 'Two distinct wing pairs dialoguing inside your hand.',
      },
      bonusLunas: 10,
    };
  }

  if (counts[0] === 2) {
    return {
      handId: 'pair',
      title: { fr: 'Paire d’Apprenti', en: 'Apprentice Pair' },
      explanation: {
        fr: 'Deux cartes issues de la même aile se répondent.',
        en: 'Two cards from the same wing echo one another.',
      },
      bonusLunas: 5,
    };
  }

  return {
    handId: 'high-card',
    title: { fr: 'Main Éclectique (Carte Haute)', en: 'Eclectic High Card' },
    explanation: {
      fr: 'Des époques variées sans combinaison majeure — essayez de grouper 2 ou 3 cartes d’une même aile !',
      en: 'Varied eras without a major combo — try grouping 2 or 3 cards from the same wing!',
    },
    bonusLunas: 2,
  };
}
