import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useMuseumStore } from '@/store/useMuseumStore';
import { isWebGLAvailable } from '@/lib/webglSupport';

const WandCanvas = lazy(() => import('./WandCanvas'));

export function WandProvider() {
  const a11y = useMuseumStore((s) => s.a11y);
  const updateA11y = useMuseumStore((s) => s.updateA11y);
  const [touchOnly, setTouchOnly] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      setTouchOnly(window.matchMedia('(pointer: coarse)').matches);
    }
  }, []);

  const handleLowFps = useCallback(() => {
    updateA11y({ magicWand: false });
  }, [updateA11y]);

  const enabled =
    a11y.magicWand &&
    a11y.magicEffects &&
    !a11y.reducedMotion &&
    isWebGLAvailable();

  if (!enabled) return null;

  return (
    <Suspense fallback={null}>
      <WandCanvas touchOnly={touchOnly} onLowFpsDisable={handleLowFps} />
    </Suspense>
  );
}
