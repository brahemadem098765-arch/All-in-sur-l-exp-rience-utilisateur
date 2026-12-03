import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dice5, HelpCircle, Sparkles, Zap } from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import cardsData from '@content/cards.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import {
  buildWheelSegments,
  drawWeightedSegment,
  formatOddsFraction,
  openBoosterPack,
  type WheelSegment,
} from '@/lib/probability';
import { LUNAS_RULES } from '@/lib/economy';
import { playSfx } from '@/lib/sfx';
import type { Exhibit, InventorCard } from '@/types';

const exhibits = exhibitsData as Exhibit[];
const cards = cardsData as InventorCard[];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function WheelPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const unlockedCards = useMuseumStore((s) => s.unlockedCards);
  const boostersSinceEpic = useMuseumStore((s) => s.boostersSinceEpic);
  const freeSpinsLeft = useMuseumStore((s) => s.freeSpinsLeft);
  const lunas = useMuseumStore((s) => s.lunas);
  const consumeFreeSpinOrPay = useMuseumStore((s) => s.consumeFreeSpinOrPay);
  const earnLunas = useMuseumStore((s) => s.earnLunas);
  const addCardsToCollection = useMuseumStore((s) => s.addCardsToCollection);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;

  const segments = useMemo(
    () => buildWheelSegments(oracle, visitedExhibits, exhibits),
    [oracle, visitedExhibits]
  );

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [showOdds, setShowOdds] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<{
    segment: WheelSegment;
    detail: string;
  } | null>(null);

  const canSpin = freeSpinsLeft > 0 || lunas >= LUNAS_RULES.WHEEL_EXTRA_SPIN_COST;

  const applyOutcome = (segment: WheelSegment) => {
    let detail = '';
    if (segment.kind === 'lunas') {
      earnLunas(20, 'Roue du Destin');
      playSfx('coin', a11y.soundEnabled);
      detail = lang === 'fr' ? '+20 Lunas ajoutés à votre bourse !' : '+20 Lunas added to your pouch!';
    } else if (segment.kind === 'card') {
      const pool = cards.filter((c) => !c.secretOnly && !unlockedCards.includes(c.id));
      const pick = (pool.length ? pool : cards.filter((c) => !c.secretOnly))[
        Math.floor(Math.random() * (pool.length || cards.length))
      ];
      if (pick) {
        const isDup = unlockedCards.includes(pick.id);
        addCardsToCollection([pick.id], isDup ? 8 : 0, pick.rarity === 'epic' || pick.rarity === 'legendary');
        playSfx('flip', a11y.soundEnabled);
        detail =
          lang === 'fr'
            ? `Carte obtenue : ${pick.title.fr}${isDup ? ' (doublon → +8 Lunas)' : ' (nouvelle !)'}`
            : `Card received: ${pick.title.en}${isDup ? ' (duplicate → +8 Lunas)' : ' (new!)'}`;
      }
    } else if (segment.kind === 'booster') {
      const res = openBoosterPack('standard', cards, unlockedCards, boostersSinceEpic);
      addCardsToCollection(res.drawnCards.map((c) => c.id), res.refundLunas, res.hitEpicOrBetter);
      playSfx('jackpot', a11y.soundEnabled);
      detail =
        lang === 'fr'
          ? `Booster offert ouvert : ${res.drawnCards.map((c) => c.title.fr).join(', ')} !`
          : `Free booster opened: ${res.drawnCards.map((c) => c.title.en).join(', ')}!`;
    } else if (segment.kind === 'ephemeral') {
      detail =
        lang === 'fr'
          ? 'Portail ouvert vers La Salle des Éphémères !'
          : 'Portal opened to the Room of Ephemera!';
    } else {
      detail =
        lang === 'fr'
          ? `Destination recommandée : ${segment.label.fr}`
          : `Recommended destination: ${segment.label.en}`;
    }

    setLastOutcome({ segment, detail });
    announce(`${segment.label[lang]} — ${detail}`);
  };

  const triggerSpin = (instant: boolean) => {
    if (spinning || !canSpin) return;
    const paid = consumeFreeSpinOrPay();
    if (!paid) return;

    const { index, segment } = drawWeightedSegment(segments);
    playSfx('spin', a11y.soundEnabled);

    if (instant || a11y.reducedMotion) {
      applyOutcome(segment);
      return;
    }

    setSpinning(true);
    const sliceDeg = 360 / segments.length;
    const targetMid = index * sliceDeg + sliceDeg / 2;
    const spins = 4 * 360;
    const nextAngle = rotation + spins + (360 - targetMid - (rotation % 360));
    setRotation(nextAngle);

    window.setTimeout(() => {
      setSpinning(false);
      applyOutcome(segment);
    }, 2200);
  };

  const sliceAngle = 360 / segments.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <header className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <div>
            <p className="badge" style={{ marginBottom: '0.45rem' }}>
              <Dice5 size={14} aria-hidden="true" />{' '}
              {lang === 'fr' ? 'Mécanique Casino · Probabilités guidées par l’IA' : 'Casino Mechanic · AI-Guided Odds'}
            </p>
            <h1 style={{ marginBottom: '0.3rem' }}>
              {lang === 'fr' ? 'La Roue du Destin' : 'The Wheel of Destiny'}
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              {lang === 'fr'
                ? 'Vos goûts révélés au Chapeau Oracle influencent les poids de la roue. La chance reste libre, jamais bloquante.'
                : 'Your Oracle Hat profile shapes the wheel weights. Chance stays transparent and never blocks navigation.'}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
            <span className="badge" style={{ borderColor: 'var(--accent-gold)' }}>
              {freeSpinsLeft > 0
                ? lang === 'fr'
                  ? `${freeSpinsLeft} tour(s) gratuit(s)`
                  : `${freeSpinsLeft} free spin(s)`
                : lang === 'fr'
                  ? `Coût : ${LUNAS_RULES.WHEEL_EXTRA_SPIN_COST} Lunas`
                  : `Cost: ${LUNAS_RULES.WHEEL_EXTRA_SPIN_COST} Lunas`}
            </span>
          </div>
        </div>
      </header>

      <div className="grid-2" style={{ alignItems: 'center' }}>
        {/* SVG Wheel */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div style={{ position: 'relative', width: 'min(340px, 100%)', aspectRatio: '1/1' }}>
            {/* Top Pointer */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: '-8px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 5,
                width: 0,
                height: 0,
                borderLeft: '12px solid transparent',
                borderRight: '12px solid transparent',
                borderTop: '22px solid var(--accent-gold-strong)',
              }}
            />
            <svg
              viewBox="0 0 300 300"
              role="img"
              aria-label={lang === 'fr' ? 'Roue du Destin à 8 segments pondérés' : '8-segment weighted Wheel of Destiny'}
              style={{
                width: '100%',
                height: '100%',
                transform: `rotate(${rotation}deg)`,
                transition: a11y.reducedMotion
                  ? 'none'
                  : 'transform 2.1s cubic-bezier(0.18, 0.89, 0.25, 1)',
              }}
            >
              {segments.map((seg, i) => {
                const start = i * sliceAngle;
                const end = start + sliceAngle;
                const mid = start + sliceAngle / 2;
                const labelPos = polarToCartesian(150, 150, 96, mid);
                return (
                  <g key={seg.id}>
                    <path
                      d={describeArc(150, 150, 142, start, end)}
                      fill={seg.color}
                      stroke="#E8BE63"
                      strokeWidth="2"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill="#ffffff"
                      fontSize="10"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                    >
                      {seg.label[lang].slice(0, 16)}
                    </text>
                  </g>
                );
              })}
              <circle cx="150" cy="150" r="22" fill="#0B1124" stroke="#E8BE63" strokeWidth="3" />
            </svg>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!canSpin || spinning}
              onClick={() => triggerSpin(false)}
            >
              <Sparkles size={17} aria-hidden="true" />
              {spinning
                ? lang === 'fr'
                  ? 'La roue tourne…'
                  : 'Spinning…'
                : freeSpinsLeft > 0
                  ? lang === 'fr'
                    ? 'Tourner la roue (Gratuit)'
                    : 'Spin Wheel (Free)'
                  : lang === 'fr'
                    ? `Tourner (${LUNAS_RULES.WHEEL_EXTRA_SPIN_COST} Lunas)`
                    : `Spin (${LUNAS_RULES.WHEEL_EXTRA_SPIN_COST} Lunas)`}
            </button>

            <button
              type="button"
              className="btn"
              disabled={!canSpin || spinning}
              onClick={() => triggerSpin(true)}
            >
              <Zap size={16} aria-hidden="true" />
              {lang === 'fr' ? 'Tirage instantané (sans anim.)' : 'Instant Draw (no motion)'}
            </button>
          </div>
        </section>

        {/* Outcome & Actions */}
        <section className="card" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 style={{ margin: 0 }}>
            {lang === 'fr' ? 'Résultat du tirage' : 'Spin Outcome'}
          </h2>
          {lastOutcome ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <p className="badge" style={{ alignSelf: 'flex-start', borderColor: 'var(--accent-gold)' }}>
                {lastOutcome.segment.label[lang]}
              </p>
              <p style={{ margin: 0, fontSize: '1.08rem', fontWeight: 600 }}>
                {lastOutcome.detail}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {lastOutcome.segment.kind === 'exhibit' && lastOutcome.segment.targetId && (
                  <Link to={`/objet/${lastOutcome.segment.targetId}`} className="btn btn-primary">
                    {lang === 'fr' ? 'Visiter cette œuvre' : 'Visit this exhibit'}
                  </Link>
                )}
                {lastOutcome.segment.kind === 'ephemeral' && (
                  <Link to="/ephemeres" className="btn btn-primary">
                    {lang === 'fr' ? 'Entrer dans la Salle des Éphémères' : 'Enter Room of Ephemera'}
                  </Link>
                )}
                {(lastOutcome.segment.kind === 'card' || lastOutcome.segment.kind === 'booster') && (
                  <Link to="/cartes" className="btn btn-primary">
                    {lang === 'fr' ? 'Voir mon Album de Cartes' : 'View Card Album'}
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              {lang === 'fr'
                ? 'Lancez la roue ou utilisez le tirage instantané pour découvrir une œuvre ou gagner des Lunas et Cartes.'
                : 'Spin the wheel or use Instant Draw to uncover an exhibit or win Lunas and Cards.'}
            </p>
          )}

          <button
            type="button"
            className="btn"
            aria-expanded={showOdds}
            onClick={() => setShowOdds((v) => !v)}
          >
            <HelpCircle size={17} aria-hidden="true" />
            {lang === 'fr' ? 'Pourquoi ces probabilités ?' : 'Why these odds?'}
          </button>
        </section>
      </div>

      {/* Educational Probability Inspector */}
      {showOdds && (
        <section className="card" aria-labelledby="odds-explainer-heading">
          <h2 id="odds-explainer-heading" style={{ fontSize: '1.2rem' }}>
            {lang === 'fr'
              ? 'Transparence mathématique : Poids guidés par l’IA'
              : 'Math Transparency: AI-Guided Weights'}
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            {lang === 'fr'
              ? 'Au lieu d’une roue uniforme (12,5 % chacun), chaque segment reçoit un poids : Poids = Base × (1,8 si intérêt Oracle) × (1,5 si itinéraire Oracle) × (1,3 si œuvre non visitée, 0,5 si déjà vue).'
              : 'Instead of a flat 12.5% uniform wheel, each segment gets a transparent weight: Weight = Base × (1.8 if Oracle interest) × (1.5 if Oracle route) × (1.3 if unvisited, 0.5 if visited).'}
          </p>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-strong)' }}>
                  <th style={{ padding: '0.5rem' }}>{lang === 'fr' ? 'Segment' : 'Segment'}</th>
                  <th style={{ padding: '0.5rem' }}>{lang === 'fr' ? 'Base' : 'Base'}</th>
                  <th style={{ padding: '0.5rem' }}>{lang === 'fr' ? 'Affinité' : 'Affinity'}</th>
                  <th style={{ padding: '0.5rem' }}>{lang === 'fr' ? 'Nouveauté' : 'Novelty'}</th>
                  <th style={{ padding: '0.5rem' }}>{lang === 'fr' ? 'Poids final' : 'Weight'}</th>
                  <th style={{ padding: '0.5rem' }}>{lang === 'fr' ? 'Probabilité' : 'Odds'}</th>
                </tr>
              </thead>
              <tbody>
                {segments.map((seg) => (
                  <tr key={seg.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.5rem', fontWeight: 600 }}>{seg.label[lang]}</td>
                    <td style={{ padding: '0.5rem' }}>{seg.baseWeight}</td>
                    <td style={{ padding: '0.5rem' }}>×{(seg.interestBoost * seg.routeBoost).toFixed(2)}</td>
                    <td style={{ padding: '0.5rem' }}>×{seg.noveltyFactor}</td>
                    <td style={{ padding: '0.5rem' }}>{seg.finalWeight}</td>
                    <td style={{ padding: '0.5rem' }}>
                      <strong>{(seg.probability * 100).toFixed(1)}%</strong> ({formatOddsFraction(seg.probability, lang)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
