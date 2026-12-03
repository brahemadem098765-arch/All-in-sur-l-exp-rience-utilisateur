import type { Language } from '@/types';

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (isTtsSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  language: Language,
  onEnd?: () => void
): boolean {
  if (!isTtsSupported()) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language === 'fr' ? 'fr-FR' : 'en-US';
  utterance.rate = 0.96;
  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find((v) =>
    v.lang.toLowerCase().startsWith(language)
  );
  if (preferred) {
    utterance.voice = preferred;
  }
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}
