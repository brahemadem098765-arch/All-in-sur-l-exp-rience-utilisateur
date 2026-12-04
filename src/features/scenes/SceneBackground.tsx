import { lazy, Suspense } from 'react';
import { useMuseumStore } from '@/store/useMuseumStore';
import { isWebGLAvailable } from '@/lib/webglSupport';

const HomeCastleWebGL = lazy(() => import('./HomeCastleWebGL'));

export type SceneVariant =
  | 'home-castle'
  | 'oracle-astrolabe'
  | 'museum-hall'
  | 'potions'
  | 'stars'
  | 'voyage'
  | 'library'
  | 'ephemeres'
  | 'casino-hall'
  | 'vault-cards'
  | 'void-404'
  | 'calm-a11y';

const VARIANT_GRADIENTS: Record<SceneVariant, string> = {
  'home-castle':
    'radial-gradient(circle at 74% 22%, rgba(0,217,255,0.16) 0%, transparent 36%), radial-gradient(circle at 22% 24%, rgba(112,64,232,0.22) 0%, transparent 44%), linear-gradient(180deg, #090d1c 0%, #11172b 65%, #070b17 100%)',
  'oracle-astrolabe':
    'radial-gradient(circle at 50% 25%, rgba(112,64,232,0.28) 0%, transparent 48%), radial-gradient(circle at 50% 25%, rgba(0,217,255,0.14) 0%, transparent 25%), #090d1c',
  'museum-hall':
    'radial-gradient(circle at 20% 20%, rgba(214,168,79,0.12) 0%, transparent 40%), linear-gradient(180deg, #090d1c, #11172b)',
  potions:
    'radial-gradient(circle at 25% 75%, rgba(74,222,128,0.18) 0%, transparent 46%), radial-gradient(circle at 80% 20%, rgba(16,185,129,0.14) 0%, transparent 40%), #090d1c',
  stars:
    'radial-gradient(circle at 65% 20%, rgba(0,217,255,0.2) 0%, transparent 42%), radial-gradient(circle at 25% 30%, rgba(112,64,232,0.2) 0%, transparent 45%), #070b18',
  voyage:
    'radial-gradient(circle at 75% 70%, rgba(214,168,79,0.18) 0%, transparent 44%), radial-gradient(circle at 20% 20%, rgba(0,217,255,0.12) 0%, transparent 38%), #090d1c',
  library:
    'radial-gradient(circle at 50% 20%, rgba(112,64,232,0.24) 0%, transparent 50%), radial-gradient(circle at 20% 80%, rgba(214,168,79,0.12) 0%, transparent 40%), #090d1c',
  ephemeres:
    'radial-gradient(circle at 50% 30%, rgba(192,132,252,0.25) 0%, transparent 46%), radial-gradient(circle at 50% 30%, rgba(0,217,255,0.14) 0%, transparent 24%), #090d1c',
  'casino-hall':
    'radial-gradient(circle at 50% 10%, rgba(214,168,79,0.22) 0%, transparent 42%), radial-gradient(circle at 20% 80%, rgba(13,59,38,0.45) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(72,16,31,0.4) 0%, transparent 50%), #090d1c',
  'vault-cards':
    'radial-gradient(circle at 50% 20%, rgba(0,217,255,0.16) 0%, transparent 40%), radial-gradient(circle at 80% 70%, rgba(214,168,79,0.15) 0%, transparent 44%), #090d1c',
  'void-404':
    'radial-gradient(circle at 50% 40%, rgba(112,64,232,0.24) 0%, transparent 45%), #050711',
  'calm-a11y': '#090d1c',
};

export function SceneBackground({ variant }: { variant: SceneVariant }) {
  const a11y = useMuseumStore((s) => s.a11y);
  const showPhotoBackdrop = a11y.theme !== 'light' && variant !== 'calm-a11y';
  const useWebGL =
    variant === 'home-castle' &&
    !showPhotoBackdrop &&
    a11y.magicEffects &&
    !a11y.reducedMotion &&
    a11y.contrast !== 'high' &&
    a11y.theme === 'dark' &&
    isWebGLAvailable();

  return (
    <div
      className="scene-bg-root"
      aria-hidden="true"
      style={{
        background:
          a11y.theme === 'light'
            ? undefined
            : showPhotoBackdrop
              ? '#090d1c'
              : VARIANT_GRADIENTS[variant],
      }}
    >
      {showPhotoBackdrop && (
        <img
          src="/images/arcanum-castle-bg.jpg"
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center center',
            pointerEvents: 'none',
          }}
        />
      )}
      {/* Static Lightweight SVG Silhouettes (fallback when photo backdrop & WebGL are off) */}
      {variant === 'home-castle' && !useWebGL && !showPhotoBackdrop && (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.34 }}>
          <circle cx="930" cy="110" r="68" fill="#1d1847" stroke="#00d9ff" strokeWidth="2" opacity="0.65" />
          <ellipse cx="930" cy="110" rx="122" ry="22" fill="none" stroke="#00d9ff" strokeWidth="2" transform="rotate(-14 930 110)" opacity="0.55" />
          <path d="M0 420 L0 310 L180 270 L320 320 L520 230 L680 315 L920 270 L1200 320 L1200 420 Z" fill="#0d1326" />
          <path d="M360 420 V210 L395 140 L430 210 V420 M470 420 V170 L515 80 L560 170 V420 M600 420 V215 L635 150 L670 215 V420" fill="#151c32" />
          <circle cx="515" cy="195" r="7" fill="#d6a84f" />
          <circle cx="395" cy="235" r="5" fill="#d6a84f" />
          <circle cx="635" cy="240" r="5" fill="#00d9ff" />
        </svg>
      )}

      {variant === 'oracle-astrolabe' && (
        <svg viewBox="0 0 600 600" style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 'min(520px, 90vw)', opacity: 0.2 }}>
          <circle cx="300" cy="300" r="220" fill="none" stroke="#d6a84f" strokeWidth="2" strokeDasharray="8 6" />
          <circle cx="300" cy="300" r="160" fill="none" stroke="#00d9ff" strokeWidth="1.5" />
          <circle cx="300" cy="300" r="95" fill="none" stroke="#7040e8" strokeWidth="2" />
        </svg>
      )}

      {variant === 'void-404' && (
        <svg viewBox="0 0 800 400" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.25 }}>
          <path d="M160 320 H250 V285 H330 V250 H410" stroke="#d6a84f" strokeWidth="3" fill="none" />
          <path d="M470 210 H550 V175 H630" stroke="#00d9ff" strokeWidth="3" strokeDasharray="6 6" fill="none" />
        </svg>
      )}

      {useWebGL && (
        <Suspense fallback={null}>
          <HomeCastleWebGL />
        </Suspense>
      )}

      <div className="scene-scrim" />
    </div>
  );
}
