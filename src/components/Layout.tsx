import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Accessibility, Compass, Dice5, HelpCircle, Landmark, Layers, X } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import { UI_TEXT } from '@/features/a11y/i18n';
import { A11yDrawer } from '@/features/a11y/A11yDrawer';
import { ApprenticeAvatarSvg } from '@/components/SvgArt';
import { ChipStackSvg, OwlIcon } from '@/components/ArcanumIcons';
import { HouseCrestSvg } from '@/components/HouseCrests';
import { MagicAtmosphere } from '@/components/MagicAtmosphere';
import { SceneBackground, type SceneVariant } from '@/features/scenes/SceneBackground';
import { MascotDock } from '@/features/mascots/MascotDock';
import { WandProvider } from '@/features/wand/WandProvider';
import { isWebGLAvailable } from '@/lib/webglSupport';
import { getNextBestStep } from '@/lib/nextStep';
import { speakText } from '@/lib/tts';
import { playSfx } from '@/lib/sfx';

const JackpotCoinsWebGL = lazy(() => import('@/features/casino/JackpotCoinsWebGL'));

function resolveSceneVariant(pathname: string, drawerOpen: boolean): SceneVariant {
  if (drawerOpen) return 'calm-a11y';
  if (pathname === '/') return 'home-castle';
  if (pathname.startsWith('/oracle')) return 'oracle-astrolabe';
  if (pathname.startsWith('/salle/potions')) return 'potions';
  if (pathname.startsWith('/salle/stars')) return 'stars';
  if (pathname.startsWith('/salle/voyage')) return 'voyage';
  if (pathname.startsWith('/salle/library')) return 'library';
  if (pathname.startsWith('/ephemeres')) return 'ephemeres';
  if (pathname.startsWith('/cartes')) return 'vault-cards';
  if (
    ['/jouer', '/casino', '/roue', '/bluff', '/sorts', '/blackjack', '/poker', '/dice', '/baccarat', '/profil'].some((p) =>
      pathname.startsWith(p)
    )
  ) {
    return 'casino-hall';
  }
  if (pathname.startsWith('/visiter') || pathname.startsWith('/objet') || pathname.startsWith('/visite-guidee')) {
    return 'museum-hall';
  }
  return 'void-404';
}

export function Layout({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [owlClicks, setOwlClicks] = useState(0);
  const [showCoinShower, setShowCoinShower] = useState(false);

  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const lunas = useMuseumStore((s) => s.lunas);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const unlockedCards = useMuseumStore((s) => s.unlockedCards);
  const roundsPlayed = useMuseumStore((s) => s.roundsPlayed);
  const owlToast = useMuseumStore((s) => s.owlToast);
  const liveAnnouncement = useMuseumStore((s) => s.liveAnnouncement);
  const lastGameEvent = useMuseumStore((s) => s.lastGameEvent);
  const setLanguage = useMuseumStore((s) => s.setLanguage);
  const showOwlToast = useMuseumStore((s) => s.showOwlToast);
  const dismissOwlToast = useMuseumStore((s) => s.dismissOwlToast);
  const claimEasterEgg = useMuseumStore((s) => s.claimEasterEgg);
  const navigate = useNavigate();
  const location = useLocation();

  const lang = a11y.language;
  const t = UI_TEXT[lang];
  const isHome = location.pathname === '/';
  const sceneVariant = resolveSceneVariant(location.pathname, drawerOpen);

  useEffect(() => {
    if (
      lastGameEvent &&
      (lastGameEvent.type === 'jackpot' || lastGameEvent.type === 'win') &&
      a11y.magicEffects &&
      !a11y.reducedMotion &&
      isWebGLAvailable()
    ) {
      setShowCoinShower(true);
    }
  }, [lastGameEvent, a11y.magicEffects, a11y.reducedMotion]);

  // Alt+A (A11y Drawer) + Alt+L (Keyboard-Only Hidden Candle Secret)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setDrawerOpen((prev) => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const claimed = claimEasterEgg('keyboard-candle', 15);
        playSfx('coin', a11y.soundEnabled);
        showOwlToast(
          lang === 'fr'
            ? claimed
              ? 'Chandelle secrète allumée ! +15 Lunas.'
              : 'La chandelle brille déjà.'
            : claimed
              ? 'Secret candle lit! +15 Lunas.'
              : 'Your secret candle is already glowing.'
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [claimEasterEgg, a11y.soundEnabled, lang, showOwlToast]);

  const handleOwlClick = () => {
    const next = owlClicks + 1;
    setOwlClicks(next);
    if (next === 7) {
      setOwlClicks(0);
      const claimed = claimEasterEgg('owl-7-clicks', 20);
      playSfx('jackpot', a11y.soundEnabled);
      showOwlToast(
        lang === 'fr'
          ? claimed
            ? 'Secret du hibou ! +20 Lunas.'
            : 'Le hibou te salue !'
          : claimed
            ? 'Owl secret! +20 Lunas.'
            : 'The owl hoots warmly!'
      );
    }
  };

  const handleWhereNext = () => {
    const next = getNextBestStep({
      oracle,
      visitedCount: visitedExhibits.length,
      cardsCount: unlockedCards.length,
      lunas,
      roundsPlayed,
    });
    showOwlToast(next.label[lang]);
    if (a11y.autoTts) {
      speakText(next.speech[lang], lang);
    }
    navigate(next.to);
  };

  return (
    <div className="app-shell">
      <SceneBackground variant={sceneVariant} />
      <MagicAtmosphere />
      <WandProvider />

      {showCoinShower && (
        <Suspense fallback={null}>
          <JackpotCoinsWebGL onDone={() => setShowCoinShower(false)} />
        </Suspense>
      )}

      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      {/* Mandatory Virtual Token Notice (concise) */}
      <div className="lunas-disclaimer" role="note">
        ✦ {t.lunasBanner}
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Link to="/" className="brand-link" aria-label={t.brand} data-magic="button">
              {oracle?.completed ? (
                <HouseCrestSvg house={oracle.house} size={32} />
              ) : (
                <ApprenticeAvatarSvg avatarId={a11y.avatarId} size={32} />
              )}
              {!isHome && <span>{t.brand}</span>}
            </Link>

            {!isHome && (
              <button
                type="button"
                className="btn btn-ghost"
                data-magic="mascot"
                onClick={handleOwlClick}
                aria-label={lang === 'fr' ? 'Hibou messager' : 'Messenger Owl'}
                style={{ padding: '0.3rem', minWidth: '44px' }}
              >
                <OwlIcon size={22} />
              </button>
            )}
          </div>

          <nav className="nav-pill-bar" aria-label={lang === 'fr' ? 'Navigation rapide' : 'Quick navigation'}>
            <NavLink to="/visiter">{lang === 'fr' ? 'Visiter' : 'Visit'}</NavLink>
            <NavLink to="/jouer">{lang === 'fr' ? 'Jeux' : 'Games'}</NavLink>
            <NavLink to="/casino">Casino 3D</NavLink>
            <NavLink to="/cartes">{lang === 'fr' ? 'Cartes' : 'Cards'}</NavLink>
            <NavLink to="/oracle">Oracle</NavLink>
            <NavLink to="/profil">{lang === 'fr' ? 'Profil' : 'Profile'}</NavLink>
          </nav>

          <div className="header-actions">
            {!isHome && (
              <button
                type="button"
                className="btn btn-cyber"
                data-magic="button"
                onClick={handleWhereNext}
                aria-label={t.whereToGo}
              >
                <HelpCircle size={17} aria-hidden="true" />
                <span>{t.whereToGo}</span>
              </button>
            )}

            {!isHome && (
              <Link
                to="/jouer"
                className="lunas-pill font-tech"
                data-magic="coin"
                aria-label={`${lunas} Lunas (${t.lunasBanner})`}
              >
                <ChipStackSvg balance={lunas} size={24} />
                <span>{lunas} L</span>
              </Link>
            )}

            <button
              type="button"
              className="btn btn-ghost"
              data-magic="button"
              onClick={() => setLanguage(lang === 'fr' ? 'en' : 'fr')}
              aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
            >
              {lang === 'fr' ? 'FR' : 'EN'}
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              data-magic="button"
              onClick={() => setDrawerOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              aria-label={t.a11yOpen}
            >
              <Accessibility size={18} aria-hidden="true" />
              {!isHome && <span className="sr-only-mobile">{t.a11yOpen}</span>}
            </button>
          </div>
        </div>
      </header>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <main
        id="main-content"
        className="container"
        style={{ paddingBlock: '1.5rem', paddingBottom: isHome ? '2rem' : '5.5rem', flex: 1 }}
      >
        {owlToast && (
          <div className="owl-toast" role="status">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <OwlIcon size={24} />
              <span style={{ fontWeight: 700 }}>{owlToast}</span>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={dismissOwlToast}
              aria-label={lang === 'fr' ? 'Fermer' : 'Close'}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        <motion.div
          key={location.pathname}
          initial={a11y.reducedMotion || !a11y.magicEffects ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {children}
        </motion.div>
      </main>

      <MascotDock />

      {!isHome && (
        <nav
          aria-label={lang === 'fr' ? 'Menu principal' : 'Main menu'}
          className="bottom-nav-bar"
        >
          <NavLink to="/visiter" className="bottom-nav-item" data-magic="button">
            <Landmark size={20} aria-hidden="true" />
            <span>{t.navVisit}</span>
          </NavLink>
          <NavLink to="/jouer" className="bottom-nav-item" data-magic="button">
            <Dice5 size={20} aria-hidden="true" />
            <span>{t.navPlay}</span>
          </NavLink>
          <NavLink to="/cartes" className="bottom-nav-item" data-magic="card">
            <Layers size={20} aria-hidden="true" />
            <span>{t.navCards}</span>
          </NavLink>
          <button
            type="button"
            className="bottom-nav-item"
            data-magic="button"
            onClick={() => setDrawerOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
          >
            <Compass size={20} aria-hidden="true" />
            <span>{t.a11yOpen}</span>
          </button>
        </nav>
      )}

      {isHome ? null : (
        <footer className="site-footer" style={{ paddingBottom: '5rem' }}>
          <div className="container" style={{ textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: '0.82rem' }}>{t.footerNote}</p>
          </div>
        </footer>
      )}

      <A11yDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
