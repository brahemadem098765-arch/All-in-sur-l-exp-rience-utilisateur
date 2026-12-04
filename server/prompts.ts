import type {
  BluffInput,
  CardAnecdoteInput,
  EphemeralInput,
  OracleInput,
  SimpleExplainInput,
} from './schemas';

const IP_GUARDRAIL =
  'IMPORTANT: Never use any trademarked Harry Potter terms (no Hogwarts, Poudlard, Choixpeau, Galleon, Gryffindor, etc.). Use original Arcanum 2046 academy names only (Etheria, Forgelume, Sideralis, Chronovale). Return ONLY raw valid JSON without markdown code fences.';

export function buildOraclePrompt(input: OracleInput, catalogIds: string[]): { system: string; user: string } {
  return {
    system: `You are "Le Chapeau Oracle" of Arcanum 2046. Map answers to a house (etheria|forgelume|sideralis|chronovale), 5 exhibit IDs, reading_level, and a11y_presets. Write a VERY SHORT motto (MAX 10 WORDS) in ${input.language}. ${IP_GUARDRAIL}`,
    user: `Answers: ${JSON.stringify(input.answers)}. IDs: ${catalogIds.join(', ')}. Output JSON matching {house, houseTitle, interests, reading_level, recommended_route, tone, a11y_presets, motto}.`,
  };
}

export function buildSimpleExplainPrompt(input: SimpleExplainInput): { system: string; user: string } {
  return {
    system: `Explain this invention in ${input.language} using A2-simple words, active voice, MAX 2 SHORT SENTENCES, and STRICTLY UNDER 24 WORDS total. ${IP_GUARDRAIL}`,
    user: `Invention "${input.title}" (${input.readingLevel}): ${input.rawText}. Output JSON: {simpleText}.`,
  };
}

export function buildCardAnecdotePrompt(input: CardAnecdoteInput): { system: string; user: string } {
  return {
    system: `You are the Curator of Arcanum 2046. Write a warm, witty fictional 2006–2046 micro-anecdote (max 45 words) and a 1-line academy magic note in ${input.language}, tailored to House ${input.house}, tone ${input.tone}, and reading level ${input.readingLevel} (if falc, use short simple sentences). ${IP_GUARDRAIL}`,
    user: `Card: "${input.cardTitle}" (${input.year}, by ${input.inventor}). Output JSON: {anecdote, magicNote}.`,
  };
}

export function buildBluffPrompt(input: BluffInput): { system: string; user: string } {
  const diffHint =
    input.difficulty === 1
      ? 'Make the bluff clearly implausible with basic reasoning.'
      : input.difficulty === 2
        ? 'Make the bluff moderately tricky so the reader has to think carefully.'
        : 'Make the bluff subtle and believable-sounding unless checked closely against the exhibit.';
  return {
    system: `You are playing "Le Bluff du Conservateur" in Arcanum 2046 to teach critical thinking in ${input.language}. Given an exhibit summary, output 3 concise statements: 2 consistent with the exhibit and 1 false bluff. ${diffHint} ${IP_GUARDRAIL}`,
    user: `Exhibit "${input.exhibitTitle}": ${input.exhibitSummary}. Output JSON: {statements: [s0, s1, s2], bluffIndex: 0|1|2, explanation, criticalThinkingTip}.`,
  };
}

export function buildEphemeralPrompt(input: EphemeralInput): { system: string; user: string } {
  return {
    system: `You conjure a temporary exhibit for "La Salle des Éphémères" in Arcanum 2046 in ${input.language}. Invent an optimistic, accessible humanity breakthrough (year 2026–2046) inspired by the theme seed, adapted to reading level ${input.readingLevel} (falc = very short plain sentences). ${IP_GUARDRAIL}`,
    user: `Theme seed: "${input.seedTheme}", Date: ${input.dateKey}, Visitor House: ${input.house}. Output JSON: {title, year, inventor, summary, magicParallel, impact, rarity}.`,
  };
}
