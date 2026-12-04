import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, HelpCircle, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import {
  buildDestinySegments,
  evaluateDestinyBet,
  getDestinyMultiplierForProb,
  getDestinyTargetProbability,
  type DestinyBetKind,
  type DestinySegment,
} from '@/lib/destinyWheel';
import {
  EUROPEAN_WHEEL_ORDER,
  evaluateEuroBet,
  getEuroMultiplier,
  getEuroPocketColor,
  spinEuropeanWheel,
  type EuroBetType,
  type EuroRouletteBet,
} from '@/lib/europeanRoulette';
import { serverPlayEndpoint, syncServerBalance, type AuthUserProfile } from '@/lib/casinoApi';
import { isWebGLAvailable } from '@/lib/webglSupport';
import { formatOddsFraction } from '@/lib/probability';
import { LunaChipSvg, WaxSealIcon } from '@/components/ArcanumIcons';
import { GhostTutorial, type GhostStep } from '@/components/GhostTutorial';
import { BreakNudgeBanner } from '@/pages/SalonFortunesPage';
import { DestinyWheel } from '@/features/wheel/DestinyWheel';
import { EuropeanWheelAnimated } from '@/features/wheel/EuropeanWheelAnimated';
import { playSfx } from '@/lib/sfx';
import type { Exhibit } from '@/types';

const RouletteWheel3D = lazy(() => import('@/features/casino3d/RouletteWheel3D'));
const exhibits = exhibitsData as Exhibit[];

const WHEEL_TUTORIAL: [GhostStep, GhostStep, GhostStep] = [
  { targetLabel: { fr: 'Roue', en: 'Wheel' }, hint: { fr: 'Glisse ou clique TOURNER.', en: 'Drag or tap SPIN.' } },
  { targetLabel: { fr: 'Cible', en: 'Result' }, hint: { fr: 'La roue ralentit avec friction.', en: 'Wheel slows naturally.' } },
  { targetLabel: { fr: 'Gain', en: 'Reward' }, hint: { fr: 'Découvre ton gain !', en: 'Claim your reward!' } },
];

export function WheelPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const freeSpinsLeft = useMuseumStore((s) => s.freeSpinsLeft);
  const lunas = useMuseumStore((s) => s.lunas);
  const updateA11y = useMuseumStore((s) => s.updateA11y);
  const spendLunas = useMuseumStore((s) => s.spendLunas);
  const earnLunas = useMuseumStore((s) => s.earnLunas);
  const ensureSafetyFloor = useMuseumStore((s) => s.ensureSafetyFloor);
  const consumeFreeSpinOrPay = useMuseumStore((s) => s.consumeFreeSpinOrPay);
  const recordCasinoRound = useMuseumStore((s) => s.recordCasinoRound);
  const emitGameEvent = useMuseumStore((s) => s.emitGameEvent);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;
  const isExpert = a11y.gameMode === 'expert';
  const canUse3D = a11y.magicEffects && !a11y.reducedMotion && isWebGLAvailable();

  // Destiny Wheel shared state (Easy + Expert Destiny modes)
  const wheelBoxRef = useRef<HTMLDivElement | null>(null);
  const [segmentCount, setSegmentCount] = useState<number>(8);
  const [ballMode, setBallMode] = useState<boolean>(true);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(false);
  const [spinning, setSpinning] = useState(false);
  const [showOdds, setShowOdds] = useState(false);
  const [destinyOutcome, setDestinyOutcome] = useState<{
    segment: DestinySegment;
    totalGain: number;
    betWon?: boolean;
    betPayout?: number;
  } | null>(null);

  // Expert Mode sub-view ('destiny' with Room/Color/Era betting OR 'european' 0-36)
  const [expertTab, setExpertTab] = useState<'destiny' | 'european'>('destiny');
  const [betKind, setBetKind] = useState<DestinyBetKind>('room');
  const [betTarget, setBetTarget] = useState<string>('potions');
  const [betStake, setBetStake] = useState<number>(10);
  const activeStakeRef = useRef<number>(5);

  const destinySegments = useMemo(
    () =>
      buildDestinySegments({
        oracle,
        visitedExhibits,
        exhibits,
        segmentCount: isExpert ? segmentCount : 8,
      }),
    [oracle, visitedExhibits, isExpert, segmentCount]
  );

  // Expert European 0-36 Roulette state
  const [prefer3D, setPrefer3D] = useState(false);
  const [euroBetType, setEuroBetType] = useState<EuroBetType>('red');
  const [euroNumber, setEuroNumber] = useState<number>(17);
  const [euroStake, setEuroStake] = useState<number>(10);
  const [euroBets, setEuroBets] = useState<EuroRouletteBet[]>([]);
  const [euroSpinTrigger, setEuroSpinTrigger] = useState(0);
  const [euroSpinInstant, setEuroSpinInstant] = useState(false);
  const [euroWinningNumber, setEuroWinningNumber] = useState<number | null>(null);
  const euroPendingRef = useRef<{
    winningNumber: number;
    totalStake: number;
    totalPayout: number;
    serverUser?: AuthUserProfile;
  } | null>(null);
  const [euroOutcome, setEuroOutcome] = useState<{
    winningNumber: number;
    color: 'green' | 'red' | 'black';
    totalStake: number;
    totalPayout: number;
  } | null>(null);
  const [euroHistory, setEuroHistory] = useState<Array<{ num: number; color: 'green' | 'red' | 'black'; net: number }>>([]);

  const canSpinDestiny =
    !spinning &&
    (isExpert ? lunas >= betStake || lunas < 5 : freeSpinsLeft > 0 || lunas >= 5 || lunas < 5);

  const handleDestinySpinStart = useCallback((): boolean => {
    if (spinning) return false;
    if (!isExpert) {
      if (freeSpinsLeft > 0) {
        if (!consumeFreeSpinOrPay()) return false;
        activeStakeRef.current = 0;
      } else {
        if (lunas < 5) ensureSafetyFloor();
        if (!spendLunas(5, 'Roue du Destin')) return false;
        activeStakeRef.current = 5;
      }
    } else {
      if (lunas < betStake) ensureSafetyFloor();
      if (!spendLunas(betStake, `Roue (${betKind}:${betTarget})`)) return false;
      activeStakeRef.current = betStake;
    }
    setSpinning(true);
    setDestinyOutcome(null);
    emitGameEvent('spin');
    return true;
  }, [
    betKind,
    betStake,
    betTarget,
    consumeFreeSpinOrPay,
    emitGameEvent,
    ensureSafetyFloor,
    freeSpinsLeft,
    isExpert,
    lunas,
    spendLunas,
    spinning,
  ]);

  const handleDestinySpinComplete = useCallback(
    (winner: DestinySegment) => {
      setSpinning(false);
      let totalGain = winner.bonusLunas;
      let betWon: boolean | undefined;
      let betPayout = 0;

      if (isExpert) {
        const res = evaluateDestinyBet(
          { kind: betKind, target: betTarget, stake: activeStakeRef.current },
          winner,
          destinySegments
        );
        betWon = res.won;
        betPayout = res.payout;
        if (res.won) totalGain += res.payout;
      }

      if (totalGain > 0) {
        earnLunas(totalGain, `Roue: ${winner.label[lang]}`);
        playSfx('jackpot', a11y.soundEnabled);
        emitGameEvent(totalGain >= 25 ? 'jackpot' : 'win');
      } else {
        playSfx('flip', a11y.soundEnabled);
        emitGameEvent('lose');
      }

      recordCasinoRound(totalGain - activeStakeRef.current);
      setDestinyOutcome({ segment: winner, totalGain, betWon, betPayout });

      const msg =
        lang === 'fr'
          ? `La roue s'arrête sur : ${winner.label.fr}. +${totalGain} Lunas.`
          : `The wheel stops on: ${winner.label.en}. +${totalGain} Lunas.`;
      announce(msg);
    },
    [
      a11y.soundEnabled,
      announce,
      betKind,
      betTarget,
      destinySegments,
      earnLunas,
      emitGameEvent,
      isExpert,
      lang,
      recordCasinoRound,
    ]
  );

  const dispatchWheelSpin = (instant: boolean) => {
    const wheelNode = wheelBoxRef.current?.querySelector('[data-destiny-wheel="true"]');
    wheelNode?.dispatchEvent(new CustomEvent('destiny-spin', { detail: { instant } }));
  };

  // Expert Bet Options & Payout Preview
  const expertTargets: Record<DestinyBetKind, Array<{ id: string; fr: string; en: string }>> = {
    room: [
      { id: 'potions', fr: '🌿 Nature', en: '🌿 Nature' },
      { id: 'stars', fr: '🚀 Étoiles', en: '🚀 Stars' },
      { id: 'voyage', fr: '🚲 Voyage', en: '🚲 Voyage' },
      { id: 'library', fr: '📚 Savoirs', en: '📚 Archive' },
    ],
    color: [
      { id: 'emerald', fr: 'Émeraude', en: 'Emerald' },
      { id: 'sapphire', fr: 'Saphir', en: 'Sapphire' },
      { id: 'amber', fr: 'Ambre', en: 'Amber' },
      { id: 'amethyst', fr: 'Améthyste', en: 'Amethyst' },
      { id: 'gold', fr: 'Or', en: 'Gold' },
      { id: 'cyan', fr: 'Cyan', en: 'Cyan' },
    ],
    era: [
      { id: '2006-2020', fr: '2006–2020', en: '2006–2020' },
      { id: '2021-2035', fr: '2021–2035', en: '2021–2035' },
      { id: '2036-2046', fr: '2036–2046', en: '2036–2046' },
    ],
  };

  // European Roulette logic (Expert sub-tab)
  const addCurrentEuroBet = () => {
    const bet: EuroRouletteBet = {
      type: euroBetType,
      number: euroBetType === 'straight' ? euroNumber : undefined,
      stake: euroStake,
    };
    setEuroBets((prev) => [...prev.slice(-9), bet]);
  };

  const activeEuroBets: EuroRouletteBet[] = useMemo(() => {
    if (euroBets.length > 0) return euroBets;
    return [{
      type: euroBetType,
      number: euroBetType === 'straight' ? euroNumber : undefined,
      stake: euroStake,
    }];
  }, [euroBets, euroBetType, euroNumber, euroStake]);

  const totalEuroStake = activeEuroBets.reduce((s, b) => s + b.stake, 0);

  const finalizeEuroSpin = useCallback(() => {
    const pending = euroPendingRef.current;
    euroPendingRef.current = null;
    setSpinning(false);
    if (!pending) return;

    const { winningNumber, totalStake, totalPayout, serverUser } = pending;
    if (serverUser) {
      syncServerBalance(serverUser);
    } else if (totalPayout > 0) {
      earnLunas(totalPayout, `Roulette #${winningNumber}`);
    }
    const net = totalPayout - totalStake;
    recordCasinoRound(net);
    const pocketColor = getEuroPocketColor(winningNumber);
    setEuroOutcome({ winningNumber, color: pocketColor, totalStake, totalPayout });
    setEuroHistory((prev) => [{ num: winningNumber, color: pocketColor, net }, ...prev].slice(0, 12));
    if (totalPayout > 0) {
      playSfx('jackpot', a11y.soundEnabled);
      emitGameEvent('win');
      announce(lang === 'fr' ? `Numéro ${winningNumber} ! Gain +${totalPayout} Lunas.` : `Number ${winningNumber}! Won +${totalPayout} Lunas.`);
    } else {
      playSfx('flip', a11y.soundEnabled);
      emitGameEvent('lose');
      announce(lang === 'fr' ? `Numéro ${winningNumber} (${pocketColor}).` : `Number ${winningNumber} (${pocketColor}).`);
    }
  }, [a11y.soundEnabled, announce, earnLunas, emitGameEvent, lang, recordCasinoRound]);

  const triggerEuropeanSpin = async (instant: boolean) => {
    if (spinning) return;
    if (lunas < totalEuroStake) {
      ensureSafetyFloor();
      return;
    }

    setSpinning(true);
    emitGameEvent('spin');
    playSfx('spin', a11y.soundEnabled);

    const serverRes = await serverPlayEndpoint<{
      winningNumber: number;
      totalStake: number;
      totalPayout: number;
      user: AuthUserProfile;
    }>('/api/casino/play/roulette', { bets: activeEuroBets });

    const winningNumber = serverRes ? serverRes.winningNumber : spinEuropeanWheel();
    let totalPayout = serverRes ? serverRes.totalPayout : 0;

    if (!serverRes) {
      if (!spendLunas(totalEuroStake, 'Roulette 0-36')) {
        setSpinning(false);
        return;
      }
      for (const bet of activeEuroBets) {
        totalPayout += evaluateEuroBet(bet, winningNumber).payout;
      }
    }

    euroPendingRef.current = {
      winningNumber,
      totalStake: totalEuroStake,
      totalPayout,
      serverUser: serverRes?.user,
    };
    setEuroWinningNumber(winningNumber);
    setEuroSpinInstant(instant);
    setEuroSpinTrigger((n) => n + 1);
  };

  const destinyOutcomeLink = (seg: DestinySegment): { to: string; label: { fr: string; en: string } } => {
    if (seg.kind === 'booster') return { to: '/cartes', label: { fr: 'Ouvrir Booster', en: 'Open Pack' } };
    if (seg.exhibitId) return { to: `/objet/${seg.exhibitId}`, label: { fr: 'Voir l’œuvre', en: 'See exhibit' } };
    if (seg.room) return { to: `/salle/${seg.room}`, label: { fr: 'Visiter', en: 'Visit' } };
    return { to: '/visiter', label: { fr: 'Explorer', en: 'Explore' } };
  };

  if (isExpert) {
    const betButtons: Array<{ type: EuroBetType; fr: string; en: string }> = [
      { type: 'red', fr: 'Rouge ×2', en: 'Red ×2' },
      { type: 'black', fr: 'Noir ×2', en: 'Black ×2' },
      { type: 'even', fr: 'Pair ×2', en: 'Even ×2' },
      { type: 'odd', fr: 'Impair ×2', en: 'Odd ×2' },
      { type: 'low', fr: '1–18 ×2', en: '1–18 ×2' },
      { type: 'high', fr: '19–36 ×2', en: '19–36 ×2' },
      { type: 'dozen1', fr: '1re 12 ×3', en: '1st 12 ×3' },
      { type: 'dozen2', fr: '2e 12 ×3', en: '2nd 12 ×3' },
      { type: 'dozen3', fr: '3e 12 ×3', en: '3rd 12 ×3' },
      { type: 'col1', fr: 'Col 1 ×3', en: 'Col 1 ×3' },
      { type: 'col2', fr: 'Col 2 ×3', en: 'Col 2 ×3' },
      { type: 'col3', fr: 'Col 3 ×3', en: 'Col 3 ×3' },
    ];
    const use3DNow = prefer3D && canUse3D;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '1240px', margin: '0 auto' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
          <h1 style={{ margin: 0, fontSize: '1.75rem' }}>
            {expertTab === 'destiny'
              ? lang === 'fr' ? 'Roue du Destin (Mises)' : 'Wheel of Destiny (Bets)'
              : lang === 'fr' ? 'Roulette Européenne (0–36)' : 'European Roulette (0–36)'}
          </h1>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${expertTab === 'destiny' ? 'btn-gold' : ''}`}
              aria-pressed={expertTab === 'destiny'}
              onClick={() => setExpertTab('destiny')}
            >
              ✨ {lang === 'fr' ? 'Roue du Destin' : 'Destiny Wheel'}
            </button>
            <button
              type="button"
              className={`btn ${expertTab === 'european' ? 'btn-gold' : ''}`}
              aria-pressed={expertTab === 'european'}
              onClick={() => setExpertTab('european')}
            >
              🎲 0–36
            </button>
            <button
              type="button"
              className="btn btn-primary"
              aria-pressed={true}
              onClick={() => updateA11y({ gameMode: 'easy' })}
            >
              {lang === 'fr' ? 'Mode Facile' : 'Easy Mode'}
            </button>
          </div>
        </header>

        <BreakNudgeBanner />

        {expertTab === 'destiny' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.35rem', alignItems: 'start' }}>
            <section ref={wheelBoxRef} className="felt-table" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <DestinyWheel
                segments={destinySegments}
                lang={lang}
                magicEffects={a11y.magicEffects}
                reducedMotion={a11y.reducedMotion}
                soundEnabled={a11y.soundEnabled}
                hapticsEnabled={hapticsEnabled}
                ballMode={ballMode}
                canSpin={canSpinDestiny}
                spinning={spinning}
                winningSegmentId={destinyOutcome?.segment.id ?? null}
                onSpinStart={handleDestinySpinStart}
                onSpinComplete={handleDestinySpinComplete}
              />

              <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn btn-gold"
                  data-magic="coin"
                  disabled={!canSpinDestiny || spinning}
                  onClick={() => dispatchWheelSpin(false)}
                  style={{ fontSize: '1.05rem', paddingInline: '1.6rem', minHeight: '48px' }}
                >
                  <WaxSealIcon size={18} />
                  {spinning ? '…' : lang === 'fr' ? `TOURNER (${betStake} L)` : `SPIN (${betStake} L)`}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!canSpinDestiny || spinning}
                  onClick={() => dispatchWheelSpin(true)}
                  style={{ minHeight: '48px' }}
                >
                  <Zap size={16} aria-hidden="true" />
                  {lang === 'fr' ? 'Instant' : 'Instant'}
                </button>
              </div>
            </section>

            <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                <strong style={{ color: '#fde047' }}>{lang === 'fr' ? 'Options & Mises' : 'Bets & Physics'}</strong>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {[6, 8, 10, 12].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      className={`btn ${segmentCount === cnt ? 'btn-primary' : ''}`}
                      disabled={spinning}
                      onClick={() => setSegmentCount(cnt)}
                      style={{ minHeight: '44px' }}
                    >
                      {cnt} {lang === 'fr' ? 'parts' : 'seg'}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button type="button" className={`btn ${ballMode ? 'btn-cyber' : ''}`} aria-pressed={ballMode} onClick={() => setBallMode((b) => !b)}>
                  ⚪ {lang === 'fr' ? 'Bille' : 'Ball'}
                </button>
                <button type="button" className={`btn ${a11y.soundEnabled ? 'btn-primary' : ''}`} aria-pressed={a11y.soundEnabled} onClick={() => updateA11y({ soundEnabled: !a11y.soundEnabled })}>
                  {a11y.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  {lang === 'fr' ? 'Sons' : 'SFX'}
                </button>
                <button type="button" className={`btn ${hapticsEnabled ? 'btn-primary' : ''}`} aria-pressed={hapticsEnabled} onClick={() => setHapticsEnabled((h) => !h)}>
                  📳 {lang === 'fr' ? 'Vibreur' : 'Haptic'}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                {(['room', 'color', 'era'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`btn ${betKind === k ? 'btn-primary' : ''}`}
                    onClick={() => {
                      setBetKind(k);
                      setBetTarget(expertTargets[k][0].id);
                    }}
                  >
                    {k === 'room' ? (lang === 'fr' ? 'Salle' : 'Room') : k === 'color' ? (lang === 'fr' ? 'Couleur' : 'Color') : (lang === 'fr' ? 'Ère' : 'Era')}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.4rem' }}>
                {expertTargets[betKind].map((t) => {
                  const p = getDestinyTargetProbability({ kind: betKind, target: t.id }, destinySegments);
                  const mult = getDestinyMultiplierForProb(p);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`btn ${betTarget === t.id ? 'btn-primary' : ''}`}
                      aria-pressed={betTarget === t.id}
                      onClick={() => setBetTarget(t.id)}
                    >
                      {t[lang]} · ×{mult}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {([5, 10, 50, 100] as const).map((v) => (
                  <button key={v} type="button" className={`btn ${betStake === v ? 'btn-primary' : ''}`} onClick={() => setBetStake(v)}>
                    <LunaChipSvg value={v} size={18} /> {v}
                  </button>
                ))}
              </div>

              {destinyOutcome && (
                <div className="parchment-card" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <strong>
                    {destinyOutcome.segment.icon} {destinyOutcome.segment.label[lang]} · +{destinyOutcome.totalGain} Lunas ✨
                  </strong>
                  <Link to={destinyOutcomeLink(destinyOutcome.segment).to} className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                    {destinyOutcomeLink(destinyOutcome.segment).label[lang]}
                  </Link>
                </div>
              )}

              <button type="button" className="btn btn-ghost" aria-expanded={showOdds} onClick={() => setShowOdds((v) => !v)}>
                <HelpCircle size={16} aria-hidden="true" />
                {lang === 'fr' ? 'Pourquoi ces chances ?' : 'Why these odds?'}
              </button>
            </section>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.35rem', alignItems: 'start' }}>
            <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '1.6rem' }}>
              {canUse3D && (
                <button type="button" className={`btn ${prefer3D ? 'btn-cyber' : ''}`} onClick={() => setPrefer3D((v) => !v)}>
                  <Box size={16} aria-hidden="true" />
                  {prefer3D ? (lang === 'fr' ? 'Vue HD 0–36' : 'HD Wheel') : (lang === 'fr' ? 'Vue 3D' : '3D View')}
                </button>
              )}

              {use3DNow ? (
                <Suspense fallback={<div style={{ height: '420px', display: 'grid', placeItems: 'center' }}>✨ 3D…</div>}>
                  <RouletteWheel3D winningNumber={euroOutcome?.winningNumber ?? null} spinning={spinning} />
                </Suspense>
              ) : (
                <EuropeanWheelAnimated
                  spinTrigger={euroSpinTrigger}
                  winningNumber={euroWinningNumber}
                  instant={euroSpinInstant}
                  spinning={spinning}
                  noAnimation={a11y.reducedMotion || !a11y.magicEffects}
                  soundEnabled={a11y.soundEnabled}
                  lang={lang}
                  onSpinFinished={finalizeEuroSpin}
                />
              )}

              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button type="button" className="btn btn-gold" disabled={spinning || lunas < totalEuroStake} onClick={() => void triggerEuropeanSpin(false)}>
                  <WaxSealIcon size={18} />
                  {spinning ? '…' : lang === 'fr' ? `TOURNER (${totalEuroStake} Lunas)` : `SPIN (${totalEuroStake} Lunas)`}
                </button>
                <button type="button" className="btn" disabled={spinning || lunas < totalEuroStake} onClick={() => void triggerEuropeanSpin(true)}>
                  <Zap size={16} aria-hidden="true" />
                  {lang === 'fr' ? 'Instant' : 'Instant'}
                </button>
              </div>

              {euroOutcome && (
                <div className="parchment-card" aria-live="polite" style={{ width: '100%', textAlign: 'center' }}>
                  <strong>#{euroOutcome.winningNumber} ({euroOutcome.color.toUpperCase()}) · {euroOutcome.totalPayout > 0 ? `+${euroOutcome.totalPayout} Lunas` : '0 Lunas'}</strong>
                </div>
              )}
            </section>

            <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <strong style={{ color: '#fde047' }}>{lang === 'fr' ? 'Tableau des Mises' : 'Betting Table'} (×{getEuroMultiplier(euroBetType)})</strong>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  {([5, 10, 50, 100] as const).map((v) => (
                    <button key={v} type="button" className={`btn ${euroStake === v ? 'btn-primary' : ''}`} onClick={() => setEuroStake(v)}>
                      <LunaChipSvg value={v} size={18} /> {v}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.4rem' }}>
                {betButtons.map((b) => (
                  <button key={b.type} type="button" className={`btn ${euroBetType === b.type ? 'btn-primary' : ''}`} onClick={() => setEuroBetType(b.type)}>
                    {b[lang]}
                  </button>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))', gap: '0.28rem' }}>
                {EUROPEAN_WHEEL_ORDER.slice().sort((a, b) => a - b).map((num) => {
                  const col = getEuroPocketColor(num);
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        setEuroBetType('straight');
                        setEuroNumber(num);
                      }}
                      style={{
                        minHeight: '44px',
                        background: col === 'green' ? '#15803d' : col === 'red' ? '#b91c1c' : '#111827',
                        color: '#fff',
                        border: euroBetType === 'straight' && euroNumber === num ? '2px solid #fde047' : '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '6px',
                        fontWeight: 700,
                      }}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn" onClick={addCurrentEuroBet}>+ {lang === 'fr' ? 'Ticket' : 'Slip'}</button>
                {euroBets.length > 0 && <button type="button" className="btn btn-ghost" onClick={() => setEuroBets([])}>{lang === 'fr' ? 'Vider' : 'Clear'}</button>}
              </div>
              {euroHistory.length > 0 && (
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {euroHistory.map((h, i) => <span key={i} className="badge">#{h.num} ({h.net >= 0 ? `+${h.net}` : h.net})</span>)}
                </div>
              )}
            </section>
          </div>
        )}

        {showOdds && (
          <section className="parchment-card">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-strong)' }}>
                    <th style={{ padding: '0.45rem' }}>{lang === 'fr' ? 'Segment' : 'Segment'}</th>
                    <th style={{ padding: '0.45rem' }}>{lang === 'fr' ? 'Chances' : 'Odds'}</th>
                    <th style={{ padding: '0.45rem' }}>{lang === 'fr' ? 'Bonus' : 'Bonus'}</th>
                  </tr>
                </thead>
                <tbody>
                  {destinySegments.map((s) => (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '0.45rem' }}>{s.icon} {s.label[lang]}</td>
                      <td style={{ padding: '0.45rem' }}>{(s.probability * 100).toFixed(1)}% ({formatOddsFraction(s.probability, lang)})</td>
                      <td style={{ padding: '0.45rem' }}>+{s.bonusLunas} L</td>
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

  // Mode Facile: one big button, no betting, strictly concise word count for simplification tests
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', maxWidth: '720px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.6rem' }}>Roulette</h1>
        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
          <GhostTutorial gameId="roulette" steps={WHEEL_TUTORIAL} />
          <button
            type="button"
            className="btn"
            aria-pressed={false}
            onClick={() => updateA11y({ gameMode: 'expert' })}
          >
            {lang === 'fr' ? 'Facile' : 'Easy'}
          </button>
        </div>
      </header>

      <section ref={wheelBoxRef} className="felt-table" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
        <DestinyWheel
          segments={destinySegments}
          lang={lang}
          magicEffects={a11y.magicEffects}
          reducedMotion={a11y.reducedMotion}
          soundEnabled={a11y.soundEnabled}
          ballMode={ballMode}
          canSpin={canSpinDestiny}
          spinning={spinning}
          winningSegmentId={destinyOutcome?.segment.id ?? null}
          onSpinStart={handleDestinySpinStart}
          onSpinComplete={handleDestinySpinComplete}
        />

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-gold"
            data-magic="coin"
            disabled={!canSpinDestiny || spinning}
            onClick={() => dispatchWheelSpin(false)}
            style={{ fontSize: '1.12rem', paddingInline: '2rem', minHeight: '48px' }}
          >
            <WaxSealIcon size={18} />
            {spinning ? '…' : lang === 'fr' ? 'TOURNER' : 'SPIN'}
          </button>
          <button
            type="button"
            className="btn"
            disabled={!canSpinDestiny || spinning}
            onClick={() => dispatchWheelSpin(true)}
            aria-label={lang === 'fr' ? 'Passer animation' : 'Skip animation'}
          >
            <Zap size={16} aria-hidden="true" />
            {lang === 'fr' ? 'Instant' : 'Instant'}
          </button>
          <button
            type="button"
            className={`btn ${ballMode ? 'btn-primary' : ''}`}
            aria-pressed={ballMode}
            aria-label={lang === 'fr' ? 'Mode bille' : 'Ball mode'}
            onClick={() => setBallMode((b) => !b)}
          >
            ⚪
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            aria-expanded={showOdds}
            onClick={() => setShowOdds((v) => !v)}
          >
            <HelpCircle size={16} aria-hidden="true" />
            {lang === 'fr' ? 'Pourquoi ces chances ?' : 'Why these odds?'}
          </button>
        </div>

        {destinyOutcome && (
          <div className="parchment-card" aria-live="polite" style={{ width: '100%', textAlign: 'center', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
            <strong>
              {destinyOutcome.segment.icon} {destinyOutcome.segment.label[lang]} · +{destinyOutcome.totalGain} Lunas
            </strong>
            <Link to={destinyOutcomeLink(destinyOutcome.segment).to} className="btn btn-primary">
              <Sparkles size={15} aria-hidden="true" />
              {destinyOutcomeLink(destinyOutcome.segment).label[lang]}
            </Link>
          </div>
        )}
      </section>

      {showOdds && (
        <section className="parchment-card">
          <div style={{ display: 'flex', height: '14px', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--brass-trim)', marginBottom: '0.75rem' }} aria-hidden="true">
            {destinySegments.map((s) => (
              <div key={s.id} style={{ width: `${s.probability * 100}%`, background: s.colorHex }} />
            ))}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-strong)' }}>
                  <th style={{ padding: '0.4rem' }}>{lang === 'fr' ? 'Segment' : 'Segment'}</th>
                  <th style={{ padding: '0.4rem' }}>{lang === 'fr' ? 'Chances' : 'Odds'}</th>
                </tr>
              </thead>
              <tbody>
                {destinySegments.map((s) => (
                  <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.4rem' }}>{s.icon} {s.label[lang]}</td>
                    <td style={{ padding: '0.4rem' }}>
                      {(s.probability * 100).toFixed(1)}% ({formatOddsFraction(s.probability, lang)})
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
