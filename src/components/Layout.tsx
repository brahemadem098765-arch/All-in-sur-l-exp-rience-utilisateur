import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Accessibility,
  Compass,
  Coins,
  Dice5,
  Sparkles,
  Layers,
  ShieldAlert,
  Wand2,
  Shuffle,
} from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { UI_TEXT } from '@/features/a11y/i18n';
import { A11yDrawer } from '@/features/a11y/A11yDrawer';
import { ApprenticeAvatarSvg } from '@/components/SvgArt';
import type { Exhibit } from '@/types';

const exhibits = exhibitsData as Exhibit[];

export function Layout({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const liveAnnouncement = useMuseumStore((s) => s.liveAnnouncement);
  const announce = useMuseumStore((s) => s.announce);
  const navigate = useNavigate();
  const t = UI_TEXT[a11y.language];

  // Alt+A keyboard shortcut for Accessibility Drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleRandomVisit = () => {
    const unlocked = exhibits.filter((ex) => !ex.unlockCostLunas);
    const pick = unlocked[Math.floor(Math.random() * unlocked.length)];
    if (pick) {
      announce(
        a11y.language === 'fr'
          ? `Téléportation vers ${pick.title.fr}`
          : `Warping to ${pick.title.en}`
      );
      navigate(`/objet/${pick.id}`);
    }
  };

  return (
    <div className="app-shell">
      <div className="starfield-backdrop" aria-hidden="true" />
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      {/* Mandatory Virtual Token Notice */}
      <div className="lunas-disclaimer" role="note">
        ✦ {t.lunasBanner}
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link">
            <ApprenticeAvatarSvg avatarId={a11y.avatarId} size={34} />
            <span>
              {t.brand}{' '}
              <span style={{ fontSize: '0.78rem', fontWeight: 500, opacity: 0.85 }}>
                · {t.brandSub}
              </span>
            </span>
          </Link>

          <nav aria-label={a11y.language === 'fr' ? 'Navigation principale' : 'Primary navigation'} className="nav-links">
            <NavLink to="/" end className="nav-link">
              <Compass size={16} aria-hidden="true" /> {t.navHall}
            </NavLink>
            <NavLink to="/oracle" className="nav-link">
              <Wand2 size={16} aria-hidden="true" /> {t.navOracle}
            </NavLink>
            <NavLink to="/visite-guidee" className="nav-link">
              <Sparkles size={16} aria-hidden="true" /> {t.navTour}
            </NavLink>
            <NavLink to="/roue" className="nav-link">
              <Dice5 size={16} aria-hidden="true" /> {t.navWheel}
            </NavLink>
            <NavLink to="/cartes" className="nav-link">
              <Layers size={16} aria-hidden="true" /> {t.navCards}
            </NavLink>
            <NavLink to="/bluff" className="nav-link">
              <ShieldAlert size={16} aria-hidden="true" /> {t.navBluff}
            </NavLink>
            <NavLink to="/ephemeres" className="nav-link">
              <Sparkles size={16} aria-hidden="true" /> {t.navEphemeral}
            </NavLink>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleRandomVisit}
              title={t.randomVisit}
            >
              <Shuffle size={16} aria-hidden="true" />
              <span className="sr-only-mobile">{t.randomVisit}</span>
            </button>

            <Link
              to="/cartes"
              className="lunas-pill"
              aria-label={`${lunas} Lunas (${t.lunasBanner})`}
            >
              <Coins size={16} aria-hidden="true" />
              <span>{lunas} Lunas</span>
            </Link>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setDrawerOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
            >
              <Accessibility size={18} aria-hidden="true" />
              <span>{t.a11yOpen}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Screen-reader live region for wheel results, Lunas, card reveals */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <main id="main-content" className="container" style={{ paddingBlock: '1.75rem', flex: 1 }}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          <p style={{ margin: 0 }}>{t.footerNote}</p>
          <p style={{ margin: 0, fontSize: '0.82rem', opacity: 0.8 }}>{t.footerHint}</p>
        </div>
      </footer>

      <A11yDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
