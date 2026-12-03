import { useEffect } from 'react';

const KONAMI_SEQUENCE = [
  'arrowup',
  'arrowup',
  'arrowdown',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'arrowleft',
  'arrowright',
  'b',
  'a',
];

export function useKonamiCode(onUnlock: () => void) {
  useEffect(() => {
    let position = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === KONAMI_SEQUENCE[position]) {
        position += 1;
        if (position === KONAMI_SEQUENCE.length) {
          position = 0;
          onUnlock();
        }
      } else {
        position = key === KONAMI_SEQUENCE[0] ? 1 : 0;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onUnlock]);
}
