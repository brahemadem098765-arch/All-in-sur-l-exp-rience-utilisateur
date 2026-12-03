import { useEffect, useMemo, useState } from 'react';
import { Coins, HelpCircle, Layers, Palette, Sparkles, Trophy } from 'lucide-react';
import cardsData from '@content/cards.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import {
  BOOSTER_ODDS,
  DUPLICATE_REFUND_TABLE,
  openBoosterPack,
  type BoosterTier,
} from '@/lib/probability';
import {
  AVATAR_CATALOG,
  COSMETIC_CATALOG,
  LUNAS_RULES,
} from '@/lib/economy';
import { fetchCardAnecdote, getDefaultOracleMeta } from '@/lib/llmClient';
import { ApprenticeAvatarSvg, ExhibitSvg } from '@/components/SvgArt';
import { RARITY_LABELS } from '@/features/a11y/i18n';
import { playSfx } from '@/lib/sfx';
import type { InventorCard } from '@/types';

const cards = cardsData as InventorCard[];
const SETS = ['potions', 'stars', 'voyage', 'library', 'arcanum'] as const;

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
  const spendLunas = useMuseumStore((s) => s.spendLunas);
  const addCardsToCollection = useMuseumStore((s) => s.addCardsToCollection);
  const unlockCosmeticTheme = useMuseumStore((s) => s.unlockCosmeticTheme);
  const unlockAvatar = useMuseumStore((s) => s.unlockAvatar);
  const markSetJackpotRewarded = useMuseumStore((s) => s.markSetJackpotRewarded);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;

  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [aiAnecdotes, setAiAnecdotes] = useState<Record<string, { anecdote: string; magicNote: string }>>({});
  const [recentPack, setRecentPack] = useState<{
    cards: InventorCard[];
    refundLunas: number;
  } | null>(null);
  const [showOdds, setShowOdds] = useState(false);
  const [setFilter, setSetFilter] = useState<'all' | (typeof SETS)[number]>('all');
  const [jackpotBanner, setJackpotBanner] = useState<string | null>(null);

  const visibleCards = useMemo(() => {
    return cards.filter((c) => setFilter === 'all' || c.setId === setFilter);
  }, [setFilter]);

  const completionPct = Math.round((unlockedCards.length / cards.length) * 100);

  // Check for newly completed sets -> Jackpot celebration!
  useEffect(() => {
    for (const setId of SETS) {
      const inSet = cards.filter((c) => c.setId === setId && !c.secretOnly);
      const allOwned = inSet.length > 0 && inSet.every((c) => unlockedCards.includes(c.id));
      if (allOwned && !completedSetsRewarded.includes(setId)) {
        const rewarded = markSetJackpotRewarded(setId);
        if (rewarded) {
          playSfx('jackpot', a11y.soundEnabled);
          const msg =
            lang === 'fr'
              ? `JACKPOT ! Collection « ${setId} » complétée : +${LUNAS_RULES.SET_COMPLETION_JACKPOT} Lunas !`
              : `JACKPOT! "${setId}" set completed: +${LUNAS_RULES.SET_COMPLETION_JACKPOT} Lunas!`;
          setJackpotBanner(msg);
          announce(msg);
        }
      }
    }
  }, [unlockedCards, completedSetsRewarded, markSetJackpotRewarded, a11y.soundEnabled, lang, announce]);

  const handleBuyBooster = (tier: BoosterTier) => {
    const cost =
      tier === 'standard'
        ? LUNAS_RULES.STANDARD_BOOSTER_COST
        : LUNAS_RULES.ARCANUM_BOOSTER_COST;
    if (!spendLunas(cost, `Booster ${tier}`)) return;

    const result = openBoosterPack(tier, cards, unlockedCards, boostersSinceEpic);
    addCardsToCollection(
      result.drawnCards.map((c) => c.id),
      result.refundLunas,
      result.hitEpicOrBetter
    );
    setRecentPack({ cards: result.drawnCards, refundLunas: result.refundLunas });
    playSfx(result.hitEpicOrBetter ? 'jackpot' : 'flip', a11y.soundEnabled);
    announce(
      lang === 'fr'
        ? `Booster ouvert : ${result.drawnCards.map((c) => c.title.fr).join(', ')}.`
        : `Booster opened: ${result.drawnCards.map((c) => c.title.en).join(', ')}.`
    );
  };

  const handleFlipCard = async (card: InventorCard) => {
    const isFlipped = flippedIds.includes(card.id);
    if (isFlipped) {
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
      setAiAnecdotes((prev) => ({ ...prev, [card.id]: res }));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <header className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <div>
            <p className="badge" style={{ marginBottom: '0.45rem' }}>
              <Layers size={14} aria-hidden="true" />{' '}
              {lang === 'fr' ? 'Collection & Boosters Virtuels' : 'Collection & Virtual Boosters'}
            </p>
            <h1 style={{ marginBottom: '0.3rem' }}>
              {lang === 'fr' ? 'Cartes des Inventeurs' : 'Inventors Card Album'}
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              {lang === 'fr'
                ? 'Ouvrez des pochettes avec vos Lunas et retournez chaque carte pour lire une anecdote personnalisée par l’IA.'
                : 'Open booster packs with your Lunas and flip any card to reveal an AI-personalized anecdote.'}
            </p>
          </div>
          <div className="badge" style={{ fontSize: '1rem', padding: '0.5rem 0.9rem', borderColor: 'var(--accent-gold)' }}>
            <Trophy size={18} aria-hidden="true" />
            {unlockedCards.length} / {cards.length} ({completionPct}%)
          </div>
        </div>
      </header>

      {jackpotBanner && (
        <div
          role="status"
          className="card"
          style={{
            borderColor: 'var(--accent-gold-strong)',
            background: 'var(--bg-surface-elevated)',
            fontWeight: 700,
          }}
        >
          ★ {jackpotBanner}
        </div>
      )}

      {/* Booster Shop */}
      <section className="card" aria-labelledby="booster-shop-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
          <h2 id="booster-shop-heading" style={{ margin: 0 }}>
            {lang === 'fr' ? 'Comptoir des Boosters' : 'Booster Counter'}
          </h2>
          <button
            type="button"
            className="btn"
            aria-expanded={showOdds}
            onClick={() => setShowOdds((v) => !v)}
          >
            <HelpCircle size={16} aria-hidden="true" />
            {lang === 'fr' ? 'Table des probabilités' : 'Drop-Rate Table'}
          </button>
        </div>

        <div className="grid-2">
          <div className="card" style={{ background: 'var(--bg-surface-elevated)' }}>
            <h3 style={{ marginBottom: '0.3rem' }}>
              {lang === 'fr' ? 'Pochette Standard (3 cartes)' : 'Standard Booster (3 cards)'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
              {lang === 'fr'
                ? 'Idéal pour démarrer votre album. Doublons remboursés en Lunas.'
                : 'Great for starting your album. Duplicates automatically refund Lunas.'}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              disabled={lunas < LUNAS_RULES.STANDARD_BOOSTER_COST}
              onClick={() => handleBuyBooster('standard')}
            >
              <Coins size={16} aria-hidden="true" />
              {lang === 'fr'
                ? `Ouvrir (${LUNAS_RULES.STANDARD_BOOSTER_COST} Lunas)`
                : `Open (${LUNAS_RULES.STANDARD_BOOSTER_COST} Lunas)`}
            </button>
          </div>

          <div className="card" style={{ background: 'var(--bg-surface-elevated)', borderColor: 'var(--accent-violet)' }}>
            <h3 style={{ marginBottom: '0.3rem' }}>
              {lang === 'fr' ? 'Pochette Arcanum (5 cartes · Rare+ garanti)' : 'Arcanum Booster (5 cards · Rare+ guaranteed)'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
              {lang === 'fr'
                ? `Garantit au moins 1 carte Rare+. Protection pitié : ${boostersSinceEpic}/4 avant Épique garanti.`
                : `Guarantees ≥1 Rare+ card. Pity counter: ${boostersSinceEpic}/4 before guaranteed Epic.`}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              disabled={lunas < LUNAS_RULES.ARCANUM_BOOSTER_COST}
              onClick={() => handleBuyBooster('arcanum')}
            >
              <Sparkles size={16} aria-hidden="true" />
              {lang === 'fr'
                ? `Ouvrir (${LUNAS_RULES.ARCANUM_BOOSTER_COST} Lunas)`
                : `Open (${LUNAS_RULES.ARCANUM_BOOSTER_COST} Lunas)`}
            </button>
          </div>
        </div>

        {showOdds && (
          <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-strong)' }}>
                  <th style={{ padding: '0.45rem' }}>{lang === 'fr' ? 'Rareté' : 'Rarity'}</th>
                  <th style={{ padding: '0.45rem' }}>Standard</th>
                  <th style={{ padding: '0.45rem' }}>Arcanum</th>
                  <th style={{ padding: '0.45rem' }}>{lang === 'fr' ? 'Remboursement doublon' : 'Duplicate refund'}</th>
                </tr>
              </thead>
              <tbody>
                {(['common', 'rare', 'epic', 'legendary'] as const).map((r) => (
                  <tr key={r} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.45rem', fontWeight: 700 }}>{RARITY_LABELS[r][lang]}</td>
                    <td style={{ padding: '0.45rem' }}>{Math.round(BOOSTER_ODDS.standard[r] * 100)}%</td>
                    <td style={{ padding: '0.45rem' }}>{Math.round(BOOSTER_ODDS.arcanum[r] * 100)}%</td>
                    <td style={{ padding: '0.45rem' }}>+{DUPLICATE_REFUND_TABLE[r]} Lunas</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {recentPack && (
          <div className="card" style={{ marginTop: '1rem', borderColor: 'var(--accent-gold)' }} aria-live="polite">
            <h3 style={{ marginTop: 0 }}>
              {lang === 'fr' ? 'Dernière pochette ouverte :' : 'Latest pack revealed:'}{' '}
              {recentPack.refundLunas > 0 && (
                <span className="badge">+{recentPack.refundLunas} Lunas ({lang === 'fr' ? 'doublons' : 'duplicates'})</span>
              )}
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
              {recentPack.cards.map((c, idx) => (
                <span key={`${c.id}-${idx}`} className={`badge rarity-${c.rarity}`} style={{ padding: '0.4rem 0.75rem' }}>
                  {c.title[lang]} ({RARITY_LABELS[c.rarity][lang]})
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Collection Album */}
      <section aria-labelledby="album-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', marginBottom: '0.85rem' }}>
          <h2 id="album-heading" style={{ margin: 0 }}>
            {lang === 'fr' ? 'Album des 42 Inventeurs' : 'Album of 42 Inventors'}
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {(['all', ...SETS] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`btn ${setFilter === s ? 'btn-primary' : ''}`}
                aria-pressed={setFilter === s}
                onClick={() => setSetFilter(s)}
              >
                {s === 'all' ? (lang === 'fr' ? 'Toutes' : 'All') : s.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-3">
          {visibleCards.map((card) => {
            const owned = unlockedCards.includes(card.id);
            const count = cardCounts[card.id] || 0;
            const flipped = flippedIds.includes(card.id);
            const aiData = aiAnecdotes[card.id];

            if (!owned) {
              return (
                <article
                  key={card.id}
                  className="card"
                  style={{ opacity: 0.65, display: 'flex', flexDirection: 'column', gap: '0.5rem', justifyContent: 'center', alignItems: 'center', minHeight: '210px', textAlign: 'center' }}
                >
                  <span className={`badge rarity-${card.rarity}`}>{RARITY_LABELS[card.rarity][lang]}</span>
                  <strong style={{ fontSize: '1rem' }}>
                    {card.secretOnly
                      ? lang === 'fr'
                        ? 'Carte Secrète ???'
                        : 'Secret Card ???'
                      : card.title[lang]}
                  </strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {card.secretOnly
                      ? lang === 'fr'
                        ? 'Indice : Konami'
                        : 'Hint: Konami'
                      : lang === 'fr'
                        ? 'Non découverte'
                        : 'Not yet discovered'}
                  </span>
                </article>
              );
            }

            return (
              <article key={card.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                  <span className={`badge rarity-${card.rarity}`}>{RARITY_LABELS[card.rarity][lang]}</span>
                  <span className="badge">×{count} · Impact {card.impactScore}</span>
                </div>

                {!flipped ? (
                  <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center' }}>
                    <ExhibitSvg svgKey={card.svgKey} alt={card.altText[lang]} size={76} />
                    <div>
                      <h3 style={{ fontSize: '1.05rem', marginBottom: '0.2rem' }}>{card.title[lang]}</h3>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {card.year} · {card.inventor}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div style={{ background: 'var(--bg-surface-elevated)', padding: '0.75rem', borderRadius: '0.6rem' }}>
                    <p style={{ margin: '0 0 0.45rem', fontSize: '0.94rem' }}>
                      {aiData ? aiData.anecdote : card.baseAnecdote[lang]}
                    </p>
                    {aiData && (
                      <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--accent-gold-strong)', fontStyle: 'italic' }}>
                        ✦ {aiData.magicNote}
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  className="btn"
                  aria-expanded={flipped}
                  onClick={() => void handleFlipCard(card)}
                >
                  {flipped
                    ? lang === 'fr'
                      ? 'Voir recto'
                      : 'Show front'
                    : lang === 'fr'
                      ? 'Retourner (Anecdote IA)'
                      : 'Flip (AI Anecdote)'}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Cosmetic Workshop & Lunas Ledger */}
      <section className="grid-2" aria-labelledby="cosmetic-heading">
        <div className="card">
          <h2 id="cosmetic-heading" style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Palette size={18} aria-hidden="true" />
            {lang === 'fr' ? 'Atelier Cosmétique & Avatars (Lunas)' : 'Cosmetic Themes & Avatars'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {lang === 'fr' ? 'Thèmes d’ambiance :' : 'Atmosphere themes:'}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
            {COSMETIC_CATALOG.map((item) => {
              const owned = unlockedThemes.includes(item.id);
              const active = a11y.cosmeticTheme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`btn ${active ? 'btn-primary' : ''}`}
                  disabled={!owned && lunas < item.cost}
                  onClick={() => unlockCosmeticTheme(item.id, item.cost)}
                >
                  {item.label[lang]} {!owned && `(${item.cost} L)`}
                </button>
              );
            })}
          </div>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {lang === 'fr' ? 'Avatars d’Apprenti :' : 'Apprentice Avatars:'}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {AVATAR_CATALOG.map((av) => {
              const owned = unlockedAvatars.includes(av.id);
              const active = a11y.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  className={`btn ${active ? 'btn-primary' : ''}`}
                  disabled={!owned && lunas < av.cost}
                  onClick={() => unlockAvatar(av.id, av.cost)}
                >
                  <ApprenticeAvatarSvg avatarId={av.id} size={24} />
                  {av.label[lang]} {!owned && `(${av.cost} L)`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.2rem' }}>
            {lang === 'fr' ? 'Registre des Lunas' : 'Lunas Ledger'}
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.1rem', maxHeight: '220px', overflowY: 'auto' }}>
            {ledger.slice(0, 10).map((entry) => (
              <li key={entry.id} style={{ marginBottom: '0.3rem' }}>
                <strong style={{ color: entry.delta >= 0 ? 'var(--accent-teal)' : 'var(--accent-amber)' }}>
                  {entry.delta >= 0 ? `+${entry.delta}` : entry.delta} L
                </strong>{' '}
                — {entry.reason}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
