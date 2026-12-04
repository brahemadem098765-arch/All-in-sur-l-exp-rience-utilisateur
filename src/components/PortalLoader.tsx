import { useMuseumStore } from '@/store/useMuseumStore';

export function PortalLoader({ label }: { label?: string }) {
  const a11y = useMuseumStore((s) => s.a11y);
  const lang = a11y.language;
  const text = label || (lang === 'fr' ? 'Ouverture du portail…' : 'Opening portal…');

  if (a11y.reducedMotion || !a11y.magicEffects) {
    return (
      <div role="status" className="badge badge-gold" style={{ padding: '0.55rem 1rem' }}>
        ✦ {text}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.75rem',
        padding: '1.5rem',
      }}
    >
      <div className="portal-loader-ring" aria-hidden="true">
        <div className="portal-loader-core" />
      </div>
      <span className="font-tech" style={{ fontSize: '0.9rem', color: 'var(--nx-cyan)' }}>
        {text}
      </span>
    </div>
  );
}
