import { useEffect } from 'react';
import { useMuseumStore } from '@/store/useMuseumStore';

export function useApplyA11y() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = a11y.language;
    root.style.setProperty('--font-scale', String(a11y.fontSizeScale));
    root.setAttribute('data-theme', a11y.theme);
    root.setAttribute('data-contrast', a11y.contrast);
    root.setAttribute('data-dyslexia', String(a11y.dyslexiaFont));
    root.setAttribute('data-line-height', a11y.lineHeight);
    root.setAttribute('data-reduced-motion', String(a11y.reducedMotion));
    root.setAttribute('data-magic-effects', String(a11y.magicEffects && !a11y.reducedMotion));
    root.setAttribute(
      'data-wand-active',
      String(a11y.magicWand && a11y.magicEffects && !a11y.reducedMotion)
    );
    root.setAttribute('data-cosmetic', a11y.cosmeticTheme);
    if (oracle?.house) {
      root.setAttribute('data-house', oracle.house);
    } else {
      root.removeAttribute('data-house');
    }
  }, [a11y, oracle?.house]);

  // Pause non-essential animations when tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      document.documentElement.setAttribute(
        'data-tab-hidden',
        String(document.visibilityState === 'hidden')
      );
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
}
