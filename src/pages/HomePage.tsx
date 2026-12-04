import { Link } from 'react-router-dom';
import { useMuseumStore } from '@/store/useMuseumStore';
import { WaxSealIcon } from '@/components/ArcanumIcons';

export function HomePage() {
  const lang = useMuseumStore((s) => s.a11y.language);
  const oracleCompleted = useMuseumStore((s) => Boolean(s.oracle?.completed));

  return (
    <section
      className="hero-stage"
      style={{
        position: 'relative',
        minHeight: '68vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: '1.15rem',
        paddingBlock: '3rem',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          padding: '0.35rem 0.9rem',
          borderRadius: '999px',
          border: '1px solid rgba(214, 168, 79, 0.45)',
          background: 'rgba(11, 16, 30, 0.62)',
          backdropFilter: 'blur(10px)',
          color: '#f6cf7c',
          fontSize: '0.78rem',
          fontWeight: 700,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
        }}
      >
        ✦ NEXUS 2046 ✦
      </div>

      <h1
        className="ink-reveal hero-gold-title"
        style={{
          fontSize: 'clamp(2.8rem, 7vw, 5rem)',
          margin: 0,
          lineHeight: 1.05,
        }}
      >
        Arcanum 2046
      </h1>

      <p
        style={{
          fontSize: 'clamp(1.1rem, 2.2vw, 1.45rem)',
          margin: 0,
          fontFamily: 'var(--font-editorial)',
          fontStyle: 'italic',
          color: '#f5f3ff',
          textShadow: '0 2px 14px rgba(0, 0, 0, 0.92)',
        }}
      >
        {lang === 'fr' ? 'Le musée du futur' : 'Museum of the future'}
      </p>

      <Link
        to={oracleCompleted ? '/visiter' : '/oracle'}
        className="btn btn-gold"
        data-magic="portal"
        style={{
          fontSize: '1.05rem',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          padding: '0.9rem 2.4rem',
          marginTop: '0.6rem',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.55), 0 0 24px rgba(214, 168, 79, 0.35)',
        }}
      >
        <WaxSealIcon size={20} />
        {lang === 'fr' ? 'Entrer' : 'Enter'}
      </Link>
    </section>
  );
}
