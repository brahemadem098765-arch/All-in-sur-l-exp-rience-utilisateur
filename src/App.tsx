import { useCallback, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Layout } from '@/components/Layout';
import { useApplyA11y } from '@/features/a11y/useApplyA11y';
import { useMuseumStore } from '@/store/useMuseumStore';
import { HomePage } from '@/pages/HomePage';
import { RoomPage } from '@/features/museum/RoomPage';
import { ExhibitPage } from '@/features/museum/ExhibitPage';
import { GuidedTourPage } from '@/features/museum/GuidedTourPage';
import { OraclePage } from '@/features/oracle/OraclePage';
import { WheelPage } from '@/features/wheel/WheelPage';
import { CardsPage } from '@/features/cards/CardsPage';
import { BluffPage } from '@/features/bluff/BluffPage';
import { EphemeralRoomPage } from '@/pages/EphemeralRoomPage';
import { NotFound404Page } from '@/pages/NotFound404Page';
import { useKonamiCode } from '@/lib/konami';
import { LUNAS_RULES } from '@/lib/economy';
import { playSfx } from '@/lib/sfx';

function AppRoutes() {
  useApplyA11y();
  const a11y = useMuseumStore((s) => s.a11y);
  const claimEasterEgg = useMuseumStore((s) => s.claimEasterEgg);
  const announce = useMuseumStore((s) => s.announce);
  const [konamiToast, setKonamiToast] = useState<string | null>(null);

  const handleKonami = useCallback(() => {
    const claimed = claimEasterEgg('konami-code', LUNAS_RULES.EASTER_EGG_BONUS, 'card-42');
    playSfx('jackpot', a11y.soundEnabled);
    const msg =
      a11y.language === 'fr'
        ? claimed
          ? `Code Secret activé ! Carte Légendaire « Le Paradoxe du Chrononaute » + ${LUNAS_RULES.EASTER_EGG_BONUS} Lunas débloqués !`
          : 'Code Secret déjà activé — la Carte Légendaire brille dans votre album !'
        : claimed
          ? `Secret Code unlocked! Legendary Card "The Chrononaut Paradox" + ${LUNAS_RULES.EASTER_EGG_BONUS} Lunas granted!`
          : 'Secret Code already unlocked — your Legendary Card shines in the album!';
    setKonamiToast(msg);
    announce(msg);
    window.setTimeout(() => setKonamiToast(null), 6000);
  }, [claimEasterEgg, a11y.soundEnabled, a11y.language, announce]);

  useKonamiCode(handleKonami);

  return (
    <MotionConfig reducedMotion={a11y.reducedMotion ? 'always' : 'user'}>
      <BrowserRouter>
        <Layout>
          {konamiToast && (
            <div
              role="status"
              className="card"
              style={{
                marginBottom: '1rem',
                borderColor: 'var(--accent-gold-strong)',
                background: 'var(--bg-surface-elevated)',
                fontWeight: 700,
              }}
            >
              ✦ {konamiToast}
            </div>
          )}
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/salle/:roomId" element={<RoomPage />} />
            <Route path="/objet/:exhibitId" element={<ExhibitPage />} />
            <Route path="/visite-guidee" element={<GuidedTourPage />} />
            <Route path="/oracle" element={<OraclePage />} />
            <Route path="/roue" element={<WheelPage />} />
            <Route path="/cartes" element={<CardsPage />} />
            <Route path="/bluff" element={<BluffPage />} />
            <Route path="/ephemeres" element={<EphemeralRoomPage />} />
            <Route path="*" element={<NotFound404Page />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default AppRoutes;
