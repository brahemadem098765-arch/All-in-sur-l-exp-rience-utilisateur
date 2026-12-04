let cachedWebGL: boolean | null = null;

export function isWebGLAvailable(): boolean {
  if (cachedWebGL !== null) return cachedWebGL;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    cachedWebGL = false;
    return false;
  }
  // jsdom navigator userAgent check avoids triggering noisy unimplemented canvas warnings in tests
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    cachedWebGL = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { powerPreference: 'low-power' }) ||
      canvas.getContext('webgl', { powerPreference: 'low-power' });
    cachedWebGL = Boolean(gl);
    return cachedWebGL;
  } catch {
    cachedWebGL = false;
    return false;
  }
}
