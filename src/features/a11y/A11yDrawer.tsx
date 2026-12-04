import { useEffect, useRef } from 'react';
import { X, RotateCcw, Eye, Type, Volume2, VolumeX, Sparkles, Languages } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import { UI_TEXT } from '@/features/a11y/i18n';
import type { ReadingLevel } from '@/types';

interface A11yDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function A11yDrawer({ open, onClose }: A11yDrawerProps) {
  const a11y = useMuseumStore((s) => s.a11y);
  const updateA11y = useMuseumStore((s) => s.updateA11y);
  const resetA11y = useMuseumStore((s) => s.resetA11y);
  const announce = useMuseumStore((s) => s.announce);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const t = UI_TEXT[a11y.language];

  useEffect(() => {
    if (open) {
      closeBtnRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="a11y-drawer-title"
      >
        <div className="a11y-toggle-row">
          <h2 id="a11y-drawer-title" style={{ margin: 0, fontSize: '1.25rem' }}>
            {t.a11yTitle}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label={t.a11yClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Language */}
        <div className="a11y-row">
          <span style={{ fontWeight: 700, display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
            <Languages size={18} aria-hidden="true" /> {t.a11yLanguage}
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {(['fr', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                className={`btn ${a11y.language === lang ? 'btn-primary' : ''}`}
                aria-pressed={a11y.language === lang}
                onClick={() => {
                  updateA11y({ language: lang });
                  announce(lang === 'fr' ? 'Langue changée en français' : 'Language set to English');
                }}
              >
                {lang === 'fr' ? 'Français' : 'English'}
              </button>
            ))}
          </div>
        </div>

        {/* Reading Level */}
        <div className="a11y-row">
          <label htmlFor="a11y-reading-level" style={{ fontWeight: 700 }}>
            {t.a11yReadingLevel}
          </label>
          <select
            id="a11y-reading-level"
            value={a11y.readingLevel}
            onChange={(e) => {
              const level = e.target.value as ReadingLevel;
              updateA11y({ readingLevel: level });
              announce(`${t.a11yReadingLevel}: ${level}`);
            }}
            style={{
              minHeight: '44px',
              padding: '0.5rem',
              borderRadius: '0.5rem',
              background: 'var(--bg-surface-elevated)',
              border: '1.5px solid var(--border-strong)',
            }}
          >
            <option value="standard">{t.a11yLevelStandard}</option>
            <option value="child">{t.a11yLevelChild}</option>
            <option value="falc">{t.a11yLevelFalc}</option>
          </select>
        </div>

        {/* Dyslexia Font */}
        <div className="a11y-row">
          <div className="a11y-toggle-row">
            <label htmlFor="toggle-dyslexia" style={{ fontWeight: 700, display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
              <Type size={18} aria-hidden="true" /> {t.a11yDyslexia}
            </label>
            <button
              id="toggle-dyslexia"
              type="button"
              role="switch"
              aria-checked={a11y.dyslexiaFont}
              className={`btn ${a11y.dyslexiaFont ? 'btn-primary' : ''}`}
              onClick={() => updateA11y({ dyslexiaFont: !a11y.dyslexiaFont })}
            >
              {a11y.dyslexiaFont ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Font Size Slider */}
        <div className="a11y-row">
          <div className="a11y-toggle-row">
            <label htmlFor="font-scale-slider" style={{ fontWeight: 700 }}>
              {t.a11yFontSize}
            </label>
            <span>{Math.round(a11y.fontSizeScale * 100)}%</span>
          </div>
          <input
            id="font-scale-slider"
            type="range"
            min={0.85}
            max={1.45}
            step={0.05}
            value={a11y.fontSizeScale}
            onChange={(e) => updateA11y({ fontSizeScale: Number(e.target.value) })}
            style={{ width: '100%', minHeight: '44px' }}
          />
        </div>

        {/* Line Spacing */}
        <div className="a11y-row">
          <span style={{ fontWeight: 700 }}>{t.a11yLineHeight}</span>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {([
              ['normal', t.a11yLineNormal],
              ['relaxed', t.a11yLineRelaxed],
              ['spacious', t.a11yLineSpacious],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`btn ${a11y.lineHeight === val ? 'btn-primary' : ''}`}
                aria-pressed={a11y.lineHeight === val}
                onClick={() => updateA11y({ lineHeight: val })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Dark / Light Theme */}
        <div className="a11y-row">
          <span style={{ fontWeight: 700, display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
            <Eye size={18} aria-hidden="true" /> {t.a11yTheme}
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className={`btn ${a11y.theme === 'dark' ? 'btn-primary' : ''}`}
              aria-pressed={a11y.theme === 'dark'}
              onClick={() => updateA11y({ theme: 'dark' })}
            >
              {t.a11yThemeDark}
            </button>
            <button
              type="button"
              className={`btn ${a11y.theme === 'light' ? 'btn-primary' : ''}`}
              aria-pressed={a11y.theme === 'light'}
              onClick={() => updateA11y({ theme: 'light' })}
            >
              {t.a11yThemeLight}
            </button>
          </div>
        </div>

        {/* High Contrast */}
        <div className="a11y-row">
          <div className="a11y-toggle-row">
            <label htmlFor="toggle-contrast" style={{ fontWeight: 700 }}>
              {t.a11yContrast}
            </label>
            <button
              id="toggle-contrast"
              type="button"
              role="switch"
              aria-checked={a11y.contrast === 'high'}
              className={`btn ${a11y.contrast === 'high' ? 'btn-primary' : ''}`}
              onClick={() =>
                updateA11y({ contrast: a11y.contrast === 'high' ? 'default' : 'high' })
              }
            >
              {a11y.contrast === 'high' ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Reduced Motion */}
        <div className="a11y-row">
          <div className="a11y-toggle-row">
            <label htmlFor="toggle-motion" style={{ fontWeight: 700, display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
              <Sparkles size={18} aria-hidden="true" /> {t.a11yReducedMotion}
            </label>
            <button
              id="toggle-motion"
              type="button"
              role="switch"
              aria-checked={a11y.reducedMotion}
              className={`btn ${a11y.reducedMotion ? 'btn-primary' : ''}`}
              onClick={() => updateA11y({ reducedMotion: !a11y.reducedMotion })}
            >
              {a11y.reducedMotion ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Magic Atmosphere Toggle */}
        <div className="a11y-row">
          <div className="a11y-toggle-row">
            <label htmlFor="toggle-magic" style={{ fontWeight: 700, display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
              <Sparkles size={18} aria-hidden="true" /> {t.a11yMagicEffects}
            </label>
            <button
              id="toggle-magic"
              type="button"
              role="switch"
              aria-checked={a11y.magicEffects && !a11y.reducedMotion}
              disabled={a11y.reducedMotion}
              className={`btn ${a11y.magicEffects && !a11y.reducedMotion ? 'btn-primary' : ''}`}
              onClick={() => updateA11y({ magicEffects: !a11y.magicEffects })}
            >
              {a11y.magicEffects && !a11y.reducedMotion ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* 3D Wand Cursor Toggle */}
        <div className="a11y-row">
          <div className="a11y-toggle-row">
            <label htmlFor="toggle-wand" style={{ fontWeight: 700 }}>
              {t.a11yMagicWand}
            </label>
            <button
              id="toggle-wand"
              type="button"
              role="switch"
              aria-checked={a11y.magicWand && a11y.magicEffects && !a11y.reducedMotion}
              disabled={a11y.reducedMotion || !a11y.magicEffects}
              className={`btn ${a11y.magicWand && a11y.magicEffects && !a11y.reducedMotion ? 'btn-primary' : ''}`}
              onClick={() => updateA11y({ magicWand: !a11y.magicWand })}
            >
              {a11y.magicWand && a11y.magicEffects && !a11y.reducedMotion ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Mascots Visibility Toggle */}
        <div className="a11y-row">
          <div className="a11y-toggle-row">
            <label htmlFor="toggle-mascots" style={{ fontWeight: 700 }}>
              {t.a11yShowMascots}
            </label>
            <button
              id="toggle-mascots"
              type="button"
              role="switch"
              aria-checked={a11y.showMascots}
              className={`btn ${a11y.showMascots ? 'btn-primary' : ''}`}
              onClick={() => updateA11y({ showMascots: !a11y.showMascots })}
            >
              {a11y.showMascots ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Sound Effects */}
        <div className="a11y-row">
          <div className="a11y-toggle-row">
            <label htmlFor="toggle-sound" style={{ fontWeight: 700, display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
              {a11y.soundEnabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
              {t.a11ySound}
            </label>
            <button
              id="toggle-sound"
              type="button"
              role="switch"
              aria-checked={a11y.soundEnabled}
              className={`btn ${a11y.soundEnabled ? 'btn-primary' : ''}`}
              onClick={() => updateA11y({ soundEnabled: !a11y.soundEnabled })}
            >
              {a11y.soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <button
          type="button"
          className="btn"
          onClick={() => {
            resetA11y();
            announce(t.a11yReset);
          }}
        >
          <RotateCcw size={18} aria-hidden="true" /> {t.a11yReset}
        </button>
      </aside>
    </div>
  );
}
