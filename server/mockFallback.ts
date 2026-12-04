import exhibitsData from '../content/exhibits.json' with { type: 'json' };
import type {
  BluffInput,
  BluffOutput,
  CardAnecdoteInput,
  CardAnecdoteOutput,
  EphemeralInput,
  EphemeralOutput,
  OracleInput,
  OracleOutput,
  SimpleExplainInput,
  SimpleExplainOutput,
} from './schemas';
import type { Exhibit, HouseId, InterestTag, ReadingLevel } from '../src/types';

const exhibits = exhibitsData as Exhibit[];

const HOUSE_BY_INTEREST: Record<InterestTag, HouseId> = {
  ecology: 'etheria',
  mobility: 'forgelume',
  space: 'sideralis',
  knowledge: 'chronovale',
};

const HOUSE_TITLES: Record<HouseId, { fr: string; en: string }> = {
  etheria: { fr: 'Maison Étheria — Gardiens du Vivant', en: 'House Etheria — Guardians of Life' },
  forgelume: { fr: 'Maison Forgelume — Artisans du Mouvement', en: 'House Forgelume — Crafters of Motion' },
  sideralis: { fr: 'Maison Sidéralis — Navigateurs d’Étoiles', en: 'House Sideralis — Star Navigators' },
  chronovale: { fr: 'Maison Chronovale — Tisserands du Savoir', en: 'House Chronovale — Weavers of Wisdom' },
};

const MOTTOS: Record<HouseId, { fr: string; en: string }> = {
  etheria: {
    fr: 'Protéger la nature rend notre futur lumineux.',
    en: 'Caring for nature makes our future bright.',
  },
  forgelume: {
    fr: 'Inventer des chemins simples pour tous.',
    en: 'Building simple paths for every traveler.',
  },
  sideralis: {
    fr: 'Regarder les étoiles aide à protéger la Terre.',
    en: 'Looking at stars helps protect Earth.',
  },
  chronovale: {
    fr: 'Le savoir devient magie quand il est clair.',
    en: 'Knowledge turns magical when made clear.',
  },
};

export function mockOracleProfile(input: OracleInput): OracleOutput {
  const { answers, language } = input;
  const house = HOUSE_BY_INTEREST[answers.interest];

  const reading_level: ReadingLevel =
    answers.comfort === 'extra-clear'
      ? 'falc'
      : answers.comfort === 'simple'
        ? 'child'
        : 'standard';

  const matchingExhibits = exhibits
    .filter((e) => !e.unlockCostLunas && e.tags.includes(answers.interest))
    .map((e) => e.id);
  const fallbacks = exhibits
    .filter((e) => !e.unlockCostLunas && !matchingExhibits.includes(e.id))
    .map((e) => e.id);

  const count = answers.duration === 'quick' ? 3 : answers.duration === 'deep' ? 6 : 5;
  const recommended_route = [...matchingExhibits, ...fallbacks].slice(0, count);

  const a11y_presets = {
    readingLevel: reading_level,
    fontSizeScale: answers.a11yNeed === 'dyslexia-large' ? 1.15 : 1,
    lineHeight:
      answers.a11yNeed === 'dyslexia-large' || reading_level === 'falc'
        ? ('spacious' as const)
        : ('relaxed' as const),
    reducedMotion: answers.a11yNeed === 'calm-motion',
    contrast:
      answers.a11yNeed === 'high-contrast' ? ('high' as const) : ('default' as const),
    dyslexiaFont: answers.a11yNeed === 'dyslexia-large',
  };

  const secondaryMap: Record<InterestTag, InterestTag> = {
    ecology: 'knowledge',
    space: 'mobility',
    mobility: 'ecology',
    knowledge: 'space',
  };

  return {
    house,
    houseTitle: HOUSE_TITLES[house][language],
    interests: [answers.interest, secondaryMap[answers.interest]],
    reading_level,
    recommended_route,
    tone: answers.tone,
    a11y_presets,
    motto: MOTTOS[house][language],
  };
}

export function mockCardAnecdote(input: CardAnecdoteInput): CardAnecdoteOutput {
  const houseLabels: Record<HouseId, { fr: string; en: string }> = {
    etheria: { fr: 'les herboristes d’Étheria', en: 'Etheria herbalists' },
    forgelume: { fr: 'les ateliers Forgelume', en: 'Forgelume workshops' },
    sideralis: { fr: 'la vigie de Sidéralis', en: 'Sideralis lookout' },
    chronovale: { fr: 'les scribes de Chronovale', en: 'Chronovale scribes' },
  };
  const h = houseLabels[input.house][input.language];

  if (input.language === 'fr') {
    if (input.readingLevel === 'falc') {
      return {
        anecdote: `${input.cardTitle} a été créé en ${input.year}. ${input.inventor} a travaillé avec ${h}. Cette idée aide beaucoup de gens.`,
        magicNote: `Inspiré par l’esprit de ${h}.`,
      };
    }
    return {
      anecdote: `En ${input.year}, lorsque ${input.inventor} dévoila « ${input.cardTitle} », ${h} notèrent dans leurs carnets dorés que la patience venait de dépasser l’impossible.`,
      magicNote: `Résonance particulière avec ${h}.`,
    };
  }

  if (input.readingLevel === 'falc') {
    return {
      anecdote: `${input.cardTitle} began in ${input.year}. ${input.inventor} shared it with ${h}. Many people benefit from it.`,
      magicNote: `Guided by ${h}.`,
    };
  }
  return {
    anecdote: `Back in ${input.year}, when ${input.inventor} unveiled "${input.cardTitle}", ${h} recorded in their golden ledgers that patient curiosity had outshone the impossible.`,
    magicNote: `Special resonance with ${h}.`,
  };
}

export function mockBluffChallenge(input: BluffInput): BluffOutput {
  const ex = exhibits.find((e) => e.id === input.exhibitId);
  const title = ex ? ex.title[input.language] : input.exhibitTitle;
  const year = ex ? ex.year : 2034;
  const inventor = ex ? ex.inventor : 'Arcanum Collective';

  // Deterministic pseudo-random rotation from exhibitId + seed
  const hashStr = `${input.exhibitId}:${input.seed || ''}`;
  let hash = 0;
  for (let i = 0; i < hashStr.length; i++) {
    hash = (hash * 31 + hashStr.charCodeAt(i)) >>> 0;
  }
  const bluffIndex = (hash % 3) as 0 | 1 | 2;

  if (input.language === 'fr') {
    const true1 = `L’œuvre « ${title} » est datée de ${year} dans les archives d’Arcanum 2046.`;
    const true2 = `Elle est attribuée au collectif ou inventeur : ${inventor}.`;
    const bluff =
      input.difficulty === 1
        ? `Cet artefact fonctionnait exclusivement grâce à des moteurs à charbon du XIXe siècle.`
        : input.difficulty === 2
          ? `Son accès était réservé aux seuls détenteurs d’un passeport payant à 5 000 Lunas d’or.`
          : `Un décret de 2041 a interdit son usage dans les lieux publics pour limiter son accessibilité.`;

    const statements: [string, string, string] = ['', '', ''];
    statements[bluffIndex] = bluff;
    const otherIdx = [0, 1, 2].filter((i) => i !== bluffIndex);
    statements[otherIdx[0]] = true1;
    statements[otherIdx[1]] = true2;

    return {
      statements,
      bluffIndex,
      explanation: `Le bluff était l’affirmation n°${bluffIndex + 1} : Arcanum 2046 met à l’honneur des inventions durables, ouvertes et accessibles à tous.`,
      criticalThinkingTip: `Croisez toujours la date, la source et la cohérence avec l’objectif d’accessibilité ou d’écologie.`,
    };
  }

  const true1 = `"${title}" is dated to ${year} in the Arcanum 2046 archives.`;
  const true2 = `It is credited to ${inventor}.`;
  const bluff =
    input.difficulty === 1
      ? `This breakthrough relied exclusively on 19th-century coal-burning steam boilers.`
      : input.difficulty === 2
        ? `Access to it required a luxury 5,000-coin private VIP permit.`
        : `A 2041 decree banned it from public venues specifically to reduce accessibility.`;

  const statements: [string, string, string] = ['', '', ''];
  statements[bluffIndex] = bluff;
  const otherIdx = [0, 1, 2].filter((i) => i !== bluffIndex);
  statements[otherIdx[0]] = true1;
  statements[otherIdx[1]] = true2;

  return {
    statements,
    bluffIndex,
    explanation: `Statement #${bluffIndex + 1} was the bluff: Arcanum 2046 showcases sustainable, open, and universally accessible breakthroughs.`,
    criticalThinkingTip: `Always cross-check dates, attribution, and whether a claim contradicts the invention's core purpose.`,
  };
}

export function mockEphemeralExhibit(input: EphemeralInput): EphemeralOutput {
  const cleanSeed = input.seedTheme.trim() || (input.language === 'fr' ? 'Océan Chantant' : 'Singing Ocean');
  let hash = 0;
  for (let i = 0; i < cleanSeed.length + input.dateKey.length; i++) {
    const ch = (cleanSeed + input.dateKey).charCodeAt(i);
    hash = (hash * 33 + ch) >>> 0;
  }
  const year = 2028 + (hash % 18);
  const rarities = ['rare', 'epic', 'legendary'] as const;
  const rarity = rarities[hash % 3];

  if (input.language === 'fr') {
    const summary =
      input.readingLevel === 'falc'
        ? `Voici une invention imaginée autour de « ${cleanSeed} ». Elle aide les humains et la nature. Elle montre un futur calme et joyeux en ${year}.`
        : `Imaginée pour la Salle des Éphémères à partir du thème « ${cleanSeed} », cette création de ${year} unit capteurs doux et entraide locale pour transformer un défi quotidien en bien commun accessible.`;
    return {
      title: `Chronique Éphémère : ${cleanSeed}`,
      year,
      inventor: `Atelier Éphémère-${year} (Spéculation IA)`,
      summary,
      magicParallel: `Comme une lanterne de verre qui prend la couleur exacte de l’idée que vous venez de formuler.`,
      impact: `Inspire les visiteurs à imaginer leurs propres solutions autour de « ${cleanSeed} ».`,
      rarity,
    };
  }

  const summary =
    input.readingLevel === 'falc'
      ? `This is an imagined invention about "${cleanSeed}". It helps people and nature. It shows a peaceful future in ${year}.`
      : `Conjured in the Room of Ephemera from the seed "${cleanSeed}", this ${year} creation pairs gentle sensors with neighborhood cooperation to turn an everyday challenge into an accessible commons.`;

  return {
    title: `Ephemeral Chronicle: ${cleanSeed}`,
    year,
    inventor: `Ephemeral Studio-${year} (AI Speculation)`,
    summary,
    magicParallel: `Like a glass lantern shifting hue to match the exact dream you spoke aloud.`,
    impact: `Invites visitors to sketch their own hopeful prototypes around "${cleanSeed}".`,
    rarity,
  };
}

export function trimWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text.trim();
  return `${words.slice(0, maxWords).join(' ')}…`;
}

export function mockSimpleExplain(input: SimpleExplainInput): SimpleExplainOutput {
  const ex = exhibits.find((e) => e.id === input.exhibitId);
  const base = ex?.whyAwesome?.[input.language];
  if (base) {
    return { simpleText: trimWords(base, 24) };
  }
  const fallback =
    input.language === 'fr'
      ? `${input.title} aide les humains de façon simple. C’est une bonne idée pour 2046.`
      : `${input.title} helps people in a simple way. It builds a kinder 2046.`;
  return { simpleText: trimWords(fallback, 24) };
}
