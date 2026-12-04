import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Volume2 } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import { isWebGLAvailable } from '@/lib/webglSupport';
import { isTtsSupported, speakText } from '@/lib/tts';
import type { MascotId, MascotMood } from './MascotWebGL';

const MascotWebGL = lazy(() => import('./MascotWebGL'));

function StaticMascotSvg({ id }: { id: MascotId }) {
  if (id === 'ember') {
    return (
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="34" r="20" fill="#991b1b" stroke="#d6a84f" strokeWidth="2.5" />
        <polygon points="18,18 24,8 28,20" fill="#d6a84f" />
        <polygon points="46,18 40,8 36,20" fill="#d6a84f" />
        <circle cx="25" cy="31" r="3.5" fill="#fde047" />
        <circle cx="39" cy="31" r="3.5" fill="#fde047" />
      </svg>
    );
  }
  if (id === 'quill') {
    return (
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M46 10 C28 14, 18 30, 16 50 L28 40 C40 34, 48 22, 46 10 Z" fill="#7040e8" stroke="#d6a84f" strokeWidth="2" />
        <circle cx="44" cy="44" r="6" fill="#00d9ff" />
      </svg>
    );
  }
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="34" r="20" fill="#2a3a75" stroke="#d6a84f" strokeWidth="2.5" />
      <polygon points="16,22 22,10 28,20" fill="#d6a84f" />
      <polygon points="48,22 42,10 36,20" fill="#d6a84f" />
      <circle cx="25" cy="32" r="3.5" fill="#00d9ff" />
      <circle cx="39" cy="32" r="3.5" fill="#00d9ff" />
    </svg>
  );
}

const MASCOT_META: Record<
  MascotId,
  { name: string; idle: { fr: string; en: string } }
> = {
  lumi: {
    name: 'Lumi',
    idle: {
      fr: 'Touche une carte ou demande « Où je vais ? » !',
      en: 'Tap any card or click "Where next?"!',
    },
  },
  ember: {
    name: 'Ember',
    idle: {
      fr: 'Chaud devant ! Tente ta chance avec tes Lunas !',
      en: 'Sparks ready! Try your luck with Lunas!',
    },
  },
  quill: {
    name: 'Quill',
    idle: {
      fr: 'Chaque invention cache une belle histoire.',
      en: 'Every invention hides a hopeful story.',
    },
  },
};

export function MascotDock() {
  const a11y = useMuseumStore((s) => s.a11y);
  const lastGameEvent = useMuseumStore((s) => s.lastGameEvent);
  const announce = useMuseumStore((s) => s.announce);
  const location = useLocation();
  const lang = a11y.language;

  const [openBubble, setOpenBubble] = useState(false);
  const [mood, setMood] = useState<MascotMood>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const path = location.pathname;
  const isHome = path === '/';
  const isCasino = ['/jouer', '/casino', '/roue', '/bluff', '/sorts', '/blackjack'].some((p) =>
    path.startsWith(p)
  );
  const isLibrary = ['/salle', '/objet', '/cartes', '/ephemeres'].some((p) =>
    path.startsWith(p)
  );
  const mascotId: MascotId = isCasino ? 'ember' : isLibrary ? 'quill' : 'lumi';

  useEffect(() => {
    if (!lastGameEvent) return;
    if (lastGameEvent.type === 'win' || lastGameEvent.type === 'jackpot') {
      setMood('happy');
      setMessage(lang === 'fr' ? 'Bravo ! Les étoiles brillent !' : 'Bravo! The stars shine!');
    } else if (lastGameEvent.type === 'lose') {
      setMood('sad');
      setMessage(lang === 'fr' ? 'Pas grave, retente ta chance !' : 'No worries, try again!');
    } else {
      setMood('surprised');
      setMessage(lang === 'fr' ? 'Oh ! Regarde ça !' : 'Ooh! Look at that!');
    }
    const timer = window.setTimeout(() => setMood('idle'), 2400);
    return () => window.clearTimeout(timer);
  }, [lastGameEvent, lang]);

  // Hide on entry Home hero to protect <=10 word budget, or when user disables mascots
  if (isHome || !a11y.showMascots) return null;

  const meta = MASCOT_META[mascotId];
  const displaySpeech = message || meta.idle[lang];
  const useWebGL = a11y.magicEffects && !a11y.reducedMotion && isWebGLAvailable();

  return (
    <div className="mascot-dock" data-magic="mascot">
      {openBubble && (
        <div className="glass-card" role="status" aria-live="polite" style={{ padding: '0.65rem 0.85rem', maxWidth: '230px' }}>
          <strong style={{ fontSize: '0.82rem', color: 'var(--nx-gold)' }}>{meta.name}</strong>
          <p style={{ margin: '0.2rem 0 0.4rem', fontSize: '0.88rem' }}>{displaySpeech}</p>
          {isTtsSupported() && (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: '44px', minWidth: '44px', padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}
              onClick={() => speakText(displaySpeech, lang)}
              aria-label={lang === 'fr' ? `Écouter ${meta.name}` : `Listen to ${meta.name}`}
            >
              <Volume2 size={14} aria-hidden="true" /> 🔊
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        className="glass-card"
        data-magic="mascot"
        onClick={() => {
          setOpenBubble((v) => !v);
          announce(`${meta.name}: ${displaySpeech}`);
        }}
        aria-label={`${meta.name} — ${lang === 'fr' ? 'Compagnon' : 'Companion'}`}
        aria-expanded={openBubble}
        style={{
          padding: '0.25rem',
          borderRadius: '999px',
          cursor: 'pointer',
          minWidth: '58px',
          minHeight: '58px',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {useWebGL ? (
          <Suspense fallback={<StaticMascotSvg id={mascotId} />}>
            <MascotWebGL id={mascotId} mood={mood} />
          </Suspense>
        ) : (
          <StaticMascotSvg id={mascotId} />
        )}
      </button>
    </div>
  );
}
