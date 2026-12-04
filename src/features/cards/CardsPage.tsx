import { useEffect, useMemo, useState } from 'react';
import { HelpCircle, Palette, Spade, Sparkles, Volume2 } from 'lucide-react';
import cardsData from '@content/cards.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import {
  BOOSTER_ODDS,
  DUPLICATE_REFUND_TABLE,
  openBoosterPack,
  type BoosterTier,
} from '@/lib/probability';
import { AVATAR_CATALOG, COSMETIC_CATALOG, LUNAS_RULES } from '@/lib/economy';
import { evaluateInventorHand, type PokerHandResult } from '@/lib/pokerHands';
import { fetchCardAnecdote, fetchSimpleExplain, getDefaultOracleMeta } from '@/lib/llmClient';
import { ApprenticeAvatarSvg, ExhibitSvg } from '@/components/SvgArt';
import { WaxSealIcon } from '@/components/ArcanumIcons';
import { GhostTutorial, type GhostStep } from '@/components/GhostTutorial';
import { RARITY_LABELS } from '@/features/a11y/i18n';
import { isTtsSupported, speakText } from '@/lib/tts';
import { playSfx } from '@/lib/sfx';
import type { InventorCard } from '@/types';

const cards = cardsData as InventorCard[];
const SETS = ['potions', 'stars', 'voyage', 'library', 'arcanum'] as const;

const CARDS_TUTORIAL: [GhostStep, GhostStep, GhostStep] = [
  { targetLabel: { fr: 'Paquet', en: 'Pack' }, hint: { fr: 'Tape OUVRIR.', en: 'Tap OPEN.' } },
  { targetLabel: { fr: 'Carte', en: 'Card' }, hint: { fr: 'Retourne-la !', en: 'Flip it!' } },
  { targetLabel: { fr: 'Voix', en: 'Audio' }, hint: { fr: 'Tape 🔊.', en: 'Tap 🔊.' } },
];

export function CardsPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const lunas = useMuseumStore((s) => s.lunas);
  const ledger = useMuseumStore((s) => s.ledger);
  const unlockedCards = useMuseumStore((s) => s.unlockedCards);
  const cardCounts = useMuseumStore((s) => s.cardCounts);
  const boostersSinceEpic = useMuseumStore((s) => s.boostersSinceEpic);
  const unlockedThemes = useMuseumStore((s) => s.unlockedThemes);
  const unlockedAvatars = useMuseumStore((s) => s.unlockedAvatars);
  const completedSetsRewarded = useMuseumStore((s) => s.completedSetsRewarded);
  const updateA11y = useMuseumStore((s) => s.updateA11y);
  const spendLunas = useMuseumStore((s) => s.spendLunas);
  const addCardsToCollection = useMuseumStore((s) => s.addCardsToCollection);
  const unlockCosmeticTheme = useMuseumStore((s) => s.unlockCosmeticTheme);
  const unlockAvatar = useMuseumStore((s) => s.unlockAvatar);
  const markSetJackpotRewarded = useMuseumStore((s) => s.markSetJackpotRewarded);
  const claimPokerHand = useMuseumStore((s) => s.claimPokerHand);
  const recordCasinoRound = useMuseumStore((s) => s.recordCasinoRound);
  const emitGameEvent = useMuseumStore((s) => s.emitGameEvent);
  const showOwlToast = useMuseumStore((s) => s.showOwlToast);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;
  const isExpert = a11y.gameMode === 'expert';

  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [aiAnecdotes, setAiAnecdotes] = useState<Record<string, string>>({});
  const [recentPack, setRecentPack] = useState<{ cards: InventorCard[]; refundLunas: number } | null>(null);
  const [showOdds, setShowOdds] = useState(false);
  const [setFilter, setSetFilter] = useState<'all' | (typeof SETS)[number]>('all');
  const [handIds, setHandIds] = useState<string[]>([]);
  const [handResult, setHandResult] = useState<PokerHandResult | null>(null);

  const visibleCards = useMemo(() => {
    const base = isExpert
      ? cards
      : cards.filter((c) => unlockedCards.includes(c.id));
    return base.filter((c) => setFilter === 'all' || c.setId === setFilter);
  }, [isExpert, unlockedCards, setFilter]);

  useEffect(() => {
    for (const setId of SETS) {
      const inSet = cards.filter((c) => c.setId === setId && !c.secretOnly);
      if (inSet.length > 0 && inSet.every((c) => unlockedCards.includes(c.id)) && !completedSetsRewarded.includes(setId)) {
        if (markSetJackpotRewarded(setId)) {
          playSfx('jackpot', a11y.soundEnabled);
          showOwlToast(`JACKPOT ${setId.toUpperCase()} +${LUNAS_RULES.SET_COMPLETION_JACKPOT} L!`);
        }
      }
    }
  }, [unlockedCards, completedSetsRewarded, markSetJackpotRewarded, a11y.soundEnabled, showOwlToast]);

  const handleBuyBooster = (tier: BoosterTier) => {
    const cost = tier === 'standard' ? LUNAS_RULES.STANDARD_BOOSTER_COST : LUNAS_RULES.ARCANUM_BOOSTER_COST;
    if (!spendLunas(cost, `Booster ${tier}`)) return;

    const result = openBoosterPack(tier, cards, unlockedCards, boostersSinceEpic);
    addCardsToCollection(result.drawnCards.map((c) => c.id), result.refundLunas, result.hitEpicOrBetter);
    recordCasinoRound(result.refundLunas - cost);
    setRecentPack({ cards: result.drawnCards, refundLunas: result.refundLunas });
    emitGameEvent(result.hitEpicOrBetter ? 'jackpot' : 'card');
    playSfx(result.hitEpicOrBetter ? 'jackpot' : 'flip', a11y.soundEnabled);
    announce(result.drawnCards.map((c) => c.title[lang]).join(', '));
  };

  const handleFlipCard = async (card: InventorCard) => {
    if (flippedIds.includes(card.id)) {
      setFlippedIds((prev) => prev.filter((id) => id !== card.id));
      return;
    }
    setFlippedIds((prev) => [...prev, card.id]);
    playSfx('flip', a11y.soundEnabled);

    if (!aiAnecdotes[card.id]) {
      const defaults = getDefaultOracleMeta();
      const res = await fetchCardAnecdote({
        cardId: card.id,
        cardTitle: card.title[lang],
        inventor: card.inventor,
        year: card.year,
        house: oracle?.house || defaults.house,
        tone: oracle?.tone || defaults.tone,
        readingLevel: a11y.readingLevel,
        language: lang,
      });
      setAiAnecdotes((prev) => ({ ...prev, [card.id]: res.anecdote }));
    }
  };

  const handleSimplify = async (card: InventorCard) => {
    const res = await fetchSimpleExplain({
      exhibitId: card.exhibitId || card.id,
      title: card.title[lang],
      rawText: card.baseAnecdote[lang],
      readingLevel: a11y.readingLevel,
      language: lang,
    });
    setAiAnecdotes((prev) => ({ ...prev, [card.id]: res.simpleText }));
  };

  const handleScoreHand = () => {
    const selected = handIds.map((id) => cards.find((c) => c.id === id)).filter((c): c is InventorCard => Boolean(c));
    if (selected.length !== 5) return;
    const res = evaluateInventorHand(selected);
    claimPokerHand(res.handId, res.bonusLunas);
    setHandResult(res);
    playSfx('jackpot', a11y.soundEnabled);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.6rem' }}>
          {lang === 'fr' ? 'Mes cartes' : 'My Cards'} ({unlockedCards.length}/{cards.length})
        </h1>
        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
          <GhostTutorial gameId="cards" steps={CARDS_TUTORIAL} />
          <button
            type="button"
            className={`btn ${isExpert ? 'btn-primary' : ''}`}
            aria-pressed={isExpert}
            onClick={() => updateA11y({ gameMode: isExpert ? 'easy' : 'expert' })}
          >
            {isExpert ? 'Expert' : lang === 'fr' ? 'Facile' : 'Easy'}
          </button>
        </div>
      </header>

      {/* Big One-Button Booster Opener */}
      <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem', textAlign: 'center' }}>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-wax"
            style={{ fontSize: '1.1rem', paddingInline: '2rem' }}
            disabled={lunas < LUNAS_RULES.STANDARD_BOOSTER_COST}
            onClick={() => handleBuyBooster('standard')}
          >
            <WaxSealIcon size={18} />
            {lang === 'fr'
              ? `OUVRIR (${LUNAS_RULES.STANDARD_BOOSTER_COST} L)`
              : `OPEN (${LUNAS_RULES.STANDARD_BOOSTER_COST} L)`}
          </button>

          {isExpert && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={lunas < LUNAS_RULES.ARCANUM_BOOSTER_COST}
              onClick={() => handleBuyBooster('arcanum')}
            >
              <Sparkles size={16} aria-hidden="true" />
              Arcanum ({LUNAS_RULES.ARCANUM_BOOSTER_COST} L)
            </button>
          )}
        </div>

        {/* Visual Rarity Odds Bar */}
        <div style={{ width: '100%', maxWidth: '420px' }}>
          <div style={{ display: 'flex', height: '10px', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--brass-trim)' }} aria-hidden="true">
            <div style={{ width: '62%', background: '#94a3b8' }} />
            <div style={{ width: '26%', background: '#60a5fa' }} />
            <div style={{ width: '9%', background: '#c084fc' }} />
            <div style={{ width: '3%', background: '#fbbf24' }} />
          </div>
        </div>

        {recentPack && (
          <div className="parchment-card" aria-live="polite" style={{ color: 'var(--text-primary)', width: '100%' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', justifyContent: 'center' }}>
              {recentPack.cards.map((c, idx) => (
                <span key={`${c.id}-${idx}`} className={`badge rarity-${c.rarity} ${c.rarity === 'epic' || c.rarity === 'legendary' ? 'holo-card' : ''}`}>
                  {c.title[lang]} · {RARITY_LABELS[c.rarity][lang]}
                </span>
              ))}
            </div>
          </div>
        )}

        <button type="button" className="btn btn-ghost" style={{ color: '#fff' }} aria-expanded={showOdds} onClick={() => setShowOdds((v) => !v)}>
          <HelpCircle size={15} aria-hidden="true" />
          {lang === 'fr' ? 'Pourquoi ces chances ?' : 'Why these odds?'}
        </button>

        {showOdds && (
          <div style={{ width: '100%', overflowX: 'auto', background: 'rgba(0,0,0,0.3)', padding: '0.6rem', borderRadius: '0.6rem' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr>
                  <th>{lang === 'fr' ? 'Rareté' : 'Rarity'}</th>
                  <th>Standard</th>
                  <th>Arcanum</th>
                  <th>{lang === 'fr' ? 'Doublon' : 'Dup.'}</th>
                </tr>
              </thead>
              <tbody>
                {(['common', 'rare', 'epic', 'legendary'] as const).map((r) => (
                  <tr key={r}>
                    <td>{RARITY_LABELS[r][lang]}</td>
                    <td>{Math.round(BOOSTER_ODDS.standard[r] * 100)}%</td>
                    <td>{Math.round(BOOSTER_ODDS.arcanum[r] * 100)}%</td>
                    <td>+{DUPLICATE_REFUND_TABLE[r]} L</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Expert Poker Hand Builder */}
      {isExpert && (
        <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#fde047' }}>
              <Spade size={17} aria-hidden="true" /> {lang === 'fr' ? 'Main Poker (5)' : 'Poker Hand (5)'} · {handIds.length}/5
            </h2>
            <button type="button" className="btn btn-wax" disabled={handIds.length !== 5} onClick={handleScoreHand}>
              {lang === 'fr' ? 'Évaluer' : 'Score'}
            </button>
          </div>
          {handResult && (
            <div className="parchment-card" style={{ color: 'var(--text-primary)' }}>
              <strong>{handResult.title[lang]} (+{handResult.bonusLunas} L)</strong> — {handResult.explanation[lang]}
            </div>
          )}
        </section>
      )}

      {/* Owned Cards Grid */}
      {visibleCards.length === 0 ? (
        <p className="parchment-card" style={{ textAlign: 'center', fontWeight: 600 }}>
          {lang === 'fr' ? 'Ouvre ton premier paquet !' : 'Open your first card pack!'}
        </p>
      ) : (
        <div className="grid-3">
          {visibleCards.map((card) => {
            const owned = unlockedCards.includes(card.id);
            const flipped = flippedIds.includes(card.id);
            const isHolo = card.rarity === 'epic' || card.rarity === 'legendary';
            const inHand = handIds.includes(card.id);

            if (!owned) {
              return (
                <article key={card.id} className="card" style={{ opacity: 0.55, textAlign: 'center', padding: '1rem' }}>
                  <span className={`badge rarity-${card.rarity}`}>{RARITY_LABELS[card.rarity][lang]}</span>
                  <p style={{ margin: '0.5rem 0 0', fontWeight: 700 }}>{card.title[lang]}</p>
                </article>
              );
            }

            return (
              <article key={card.id} className={`glass-card tilt-card ${isHolo ? 'holo-card' : ''}`} data-magic="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`badge rarity-${card.rarity}`}>{RARITY_LABELS[card.rarity][lang]}</span>
                  <span className="badge">×{cardCounts[card.id] || 1}</span>
                </div>

                {!flipped ? (
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <ExhibitSvg svgKey={card.svgKey} alt={card.altText[lang]} size={72} />
                    <div>
                      <h2 style={{ fontSize: '1rem', margin: 0 }}>{card.title[lang]}</h2>
                      <small style={{ color: 'var(--text-muted)' }}>{card.year}</small>
                    </div>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.95rem' }}>
                    {aiAnecdotes[card.id] || card.baseAnecdote[lang]}
                  </p>
                )}

                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: 'auto' }}>
                  <button type="button" className="btn" style={{ flex: 1 }} onClick={() => void handleFlipCard(card)}>
                    {flipped ? '↺' : lang === 'fr' ? 'Voir' : 'Flip'}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={!isTtsSupported()}
                    aria-label={lang === 'fr' ? 'Écouter' : 'Listen'}
                    onClick={() => speakText(aiAnecdotes[card.id] || card.baseAnecdote[lang], lang)}
                  >
                    <Volume2 size={15} aria-hidden="true" />
                  </button>
                  {flipped && (
                    <button type="button" className="btn" onClick={() => void handleSimplify(card)}>
                      {lang === 'fr' ? 'Simplifier' : 'Simplify'}
                    </button>
                  )}
                  {isExpert && (
                    <button
                      type="button"
                      className={`btn ${inHand ? 'btn-primary' : ''}`}
                      onClick={() =>
                        setHandIds((prev) =>
                          prev.includes(card.id) ? prev.filter((id) => id !== card.id) : prev.length < 5 ? [...prev, card.id] : prev
                        )
                      }
                    >
                      {inHand ? '✓' : '+'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Expert Cosmetics & Ledger */}
      {isExpert && (
        <section className="grid-2">
          <div className="parchment-card">
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
              {(['all', ...SETS] as const).map((s) => (
                <button key={s} type="button" className={`btn ${setFilter === s ? 'btn-primary' : ''}`} onClick={() => setSetFilter(s)}>
                  {s.toUpperCase()}
                </button>
              ))}
            </div>
            <h2 style={{ fontSize: '1.1rem', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <Palette size={17} aria-hidden="true" /> {lang === 'fr' ? 'Thèmes & Avatars' : 'Themes & Avatars'}
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.75rem' }}>
              {COSMETIC_CATALOG.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`btn ${a11y.cosmeticTheme === item.id ? 'btn-primary' : ''}`}
                  disabled={!unlockedThemes.includes(item.id) && lunas < item.cost}
                  onClick={() => unlockCosmeticTheme(item.id, item.cost)}
                >
                  {item.label[lang]}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {AVATAR_CATALOG.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  className={`btn ${a11y.avatarId === av.id ? 'btn-primary' : ''}`}
                  disabled={!unlockedAvatars.includes(av.id) && lunas < av.cost}
                  onClick={() => unlockAvatar(av.id, av.cost)}
                >
                  <ApprenticeAvatarSvg avatarId={av.id} size={22} /> {av.label[lang]}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.1rem' }}>Lunas</h2>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', maxHeight: '190px', overflowY: 'auto' }}>
              {ledger.slice(0, 8).map((e) => (
                <li key={e.id}>
                  <strong>{e.delta >= 0 ? `+${e.delta}` : e.delta}</strong> — {e.reason}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
