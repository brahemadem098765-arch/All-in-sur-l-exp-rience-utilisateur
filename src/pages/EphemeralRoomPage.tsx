import { useEffect, useState } from 'react';
import { Sparkles, Volume2, VolumeX, Wand2 } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import { fetchEphemeralExhibit } from '@/lib/llmClient';
import { ExhibitSvg } from '@/components/SvgArt';
import { RARITY_LABELS, UI_TEXT } from '@/features/a11y/i18n';
import { isTtsSupported, speakText, stopSpeaking } from '@/lib/tts';
import { LUNAS_RULES } from '@/lib/economy';
import type { EphemeralExhibit } from '@/types';

const DAILY_SEEDS = {
  fr: ['Écoles Nomades Solaires', 'Forêts Chantantes de 2042', 'Océans sans Plastique', 'Ponts de Lumière Accessible'],
  en: ['Solar Nomad Schools', 'Singing Forests of 2042', 'Plastic-Free Oceans', 'Bridges of Accessible Light'],
};

export function EphemeralRoomPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const claimedDates = useMuseumStore((s) => s.claimedEphemeralDates);
  const claimEphemeralVisit = useMuseumStore((s) => s.claimEphemeralVisit);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;
  const t = UI_TEXT[lang];

  const dateKey = new Date().toISOString().slice(0, 10);
  const dayIndex = Number(dateKey.replace(/-/g, '')) % DAILY_SEEDS[lang].length;
  const defaultSeed = DAILY_SEEDS[lang][dayIndex];

  const [seedInput, setSeedInput] = useState(defaultSeed);
  const [exhibit, setExhibit] = useState<EphemeralExhibit | null>(null);
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const generate = async (theme: string) => {
    setLoading(true);
    stopSpeaking();
    setSpeaking(false);
    try {
      const res = await fetchEphemeralExhibit({
        seedTheme: theme,
        dateKey,
        house: oracle?.house || 'chronovale',
        readingLevel: a11y.readingLevel,
        language: lang,
      });
      setExhibit(res);
      const earned = claimEphemeralVisit(dateKey);
      if (earned) {
        announce(
          lang === 'fr'
            ? `Salle des Éphémères visitée : +${LUNAS_RULES.EPHEMERAL_INSPECT} Lunas.`
            : `Room of Ephemera visited: +${LUNAS_RULES.EPHEMERAL_INSPECT} Lunas.`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void generate(defaultSeed);
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, a11y.readingLevel]);

  const handleToggleTts = () => {
    if (!exhibit) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text = `${exhibit.title}. ${exhibit.summary} ${exhibit.magicParallel}`;
    if (speakText(text, lang, () => setSpeaking(false))) {
      setSpeaking(true);
    }
  };

  const claimedToday = claimedDates.includes(dateKey);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <header className="velvet-banner" style={{ borderColor: 'var(--accent-violet)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <span className="badge" style={{ borderColor: 'var(--accent-violet)', color: 'var(--accent-violet)' }}>
            ✦ {lang === 'fr' ? 'Imagination générée par l’IA' : 'AI-generated imagination'}
          </span>
          <span className="badge">
            {claimedToday
              ? lang === 'fr'
                ? `Bonus du ${dateKey} reçu`
                : `Daily ${dateKey} bonus claimed`
              : `+${LUNAS_RULES.EPHEMERAL_INSPECT} Lunas`}
          </span>
        </div>
        <h1 style={{ marginBottom: '0.4rem' }}>
          {lang === 'fr' ? 'La Salle des Éphémères' : 'The Room of Ephemera'}
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: '68ch' }}>
          {lang === 'fr'
            ? 'Cette salle apparaît selon vos idées du jour. Proposez un thème ou explorez l’exposition temporaire conjurée aujourd’hui par notre archiviste IA.'
            : 'This wing reshapes itself around today’s ideas. Enter a theme seed or explore today’s temporary exhibit conjured by our AI archivist.'}
        </p>
      </header>

      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          void generate(seedInput || defaultSeed);
        }}
        style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}
      >
        <label htmlFor="ephemeral-seed" className="sr-only">
          {lang === 'fr' ? 'Thème d’inspiration' : 'Inspiration theme seed'}
        </label>
        <input
          id="ephemeral-seed"
          type="text"
          maxLength={60}
          value={seedInput}
          onChange={(e) => setSeedInput(e.target.value)}
          placeholder={lang === 'fr' ? 'Ex : Villes musicales, Énergie des vagues…' : 'Ex: Musical cities, Wave energy…'}
          style={{
            flex: '1 1 260px',
            minHeight: '44px',
            padding: '0.55rem 0.85rem',
            borderRadius: '0.6rem',
            background: 'var(--bg-surface-elevated)',
            border: '1.5px solid var(--border-subtle)',
          }}
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          <Wand2 size={16} aria-hidden="true" />
          {loading
            ? t.loadingMessages[1]
            : lang === 'fr'
              ? 'Conjurer une œuvre'
              : 'Conjure Exhibit'}
        </button>
      </form>

      {exhibit && (
        <article className="card" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
            <ExhibitSvg svgKey="astrolabe" alt={exhibit.title} size={110} />
            <div style={{ flex: '1 1 260px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.4rem' }}>
                <span className="badge">{exhibit.year}</span>
                <span className={`badge rarity-${exhibit.rarity}`}>{RARITY_LABELS[exhibit.rarity][lang]}</span>
                <span className="badge">
                  {exhibit.source === 'llm' ? 'Claude AI' : lang === 'fr' ? 'Mode Hors-Ligne' : 'Offline Mock'}
                </span>
              </div>
              <h2 style={{ marginBottom: '0.25rem' }}>{exhibit.title}</h2>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>{exhibit.inventor}</p>
            </div>
            <button
              type="button"
              className="btn"
              onClick={handleToggleTts}
              disabled={!isTtsSupported()}
            >
              {speaking ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
              {speaking ? t.stopListening : t.listen}
            </button>
          </div>

          <p style={{ fontSize: '1.08rem', margin: 0 }}>{exhibit.summary}</p>
          <p style={{ margin: 0, color: 'var(--accent-gold-strong)' }}>
            <Sparkles size={15} aria-hidden="true" /> {exhibit.magicParallel}
          </p>
          <p style={{ margin: 0, color: 'var(--accent-teal)' }}>
            <strong>{lang === 'fr' ? 'Horizon :' : 'Horizon:'}</strong> {exhibit.impact}
          </p>
        </article>
      )}
    </div>
  );
}
