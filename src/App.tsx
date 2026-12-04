import { useCallback } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Layout } from '@/components/Layout';
import { useApplyA11y } from '@/features/a11y/useApplyA11y';
import { useMuseumStore } from '@/store/useMuseumStore';
import { HomePage } from '@/pages/HomePage';
import { VisitPage } from '@/features/museum/VisitPage';
import { PlayHubPage } from '@/pages/PlayHubPage';
import { RoomPage } from '@/features/museum/RoomPage';
import { ExhibitPage } from '@/features/museum/ExhibitPage';
import { GuidedTourPage } from '@/features/museum/GuidedTourPage';
import { OraclePage } from '@/features/oracle/OraclePage';
import { SalonFortunesPage } from '@/pages/SalonFortunesPage';
import { WheelPage } from '@/features/wheel/WheelPage';
import { CardsPage } from '@/features/cards/CardsPage';
import { BluffPage } from '@/features/bluff/BluffPage';
import { SlotMachinePage } from '@/features/games/SlotMachinePage';
import { BlackjackPage } from '@/features/games/BlackjackPage';
import { PokerPage } from '@/features/games/PokerPage';
import { DicePage } from '@/features/games/DicePage';
import { BaccaratPage } from '@/features/games/BaccaratPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { EphemeralRoomPage } from '@/pages/EphemeralRoomPage';
import { NotFound404Page } from '@/pages/NotFound404Page';
import { useKonamiCode } from '@/lib/konami';
import { LUNAS_RULES } from '@/lib/economy';
import { playSfx } from '@/lib/sfx';

function AppRoutes() {
  useApplyA11y();
  const a11y = useMuseumStore((s) => s.a11y);
  const claimEasterEgg = useMuseumStore((s) => s.claimEasterEgg);
  const showOwlToast = useMuseumStore((s) => s.showOwlToast);

  const handleKonami = useCallback(() => {
    const claimed = claimEasterEgg('konami-code', LUNAS_RULES.EASTER_EGG_BONUS, 'card-42');
    playSfx('jackpot', a11y.soundEnabled);
    const msg =
      a11y.language === 'fr'
        ? claimed
          ? `Un hibou vous apporte un message : Code Secret activé ! Carte Légendaire + ${LUNAS_RULES.EASTER_EGG_BONUS} Lunas débloqués !`
          : 'Code Secret déjà activé — la Carte Légendaire brille dans votre album !'
        : claimed
          ? `Owl Post: Secret Code unlocked! Legendary Card + ${LUNAS_RULES.EASTER_EGG_BONUS} Lunas granted!`
          : 'Secret Code already unlocked — your Legendary Card shines in the album!';
    showOwlToast(msg);
  }, [claimEasterEgg, a11y.soundEnabled, a11y.language, showOwlToast]);

  useKonamiCode(handleKonami);

  return (
    <MotionConfig reducedMotion={a11y.reducedMotion ? 'always' : 'user'}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/visiter" element={<VisitPage />} />
            <Route path="/jouer" element={<PlayHubPage />} />
            <Route path="/salle/:roomId" element={<RoomPage />} />
            <Route path="/objet/:exhibitId" element={<ExhibitPage />} />
            <Route path="/visite-guidee" element={<GuidedTourPage />} />
            <Route path="/oracle" element={<OraclePage />} />
            <Route path="/casino" element={<SalonFortunesPage />} />
            <Route path="/roue" element={<WheelPage />} />
            <Route path="/cartes" element={<CardsPage />} />
            <Route path="/bluff" element={<BluffPage />} />
            <Route path="/sorts" element={<SlotMachinePage />} />
            <Route path="/blackjack" element={<BlackjackPage />} />
            <Route path="/poker" element={<PokerPage />} />
            <Route path="/dice" element={<DicePage />} />
            <Route path="/baccarat" element={<BaccaratPage />} />
            <Route path="/profil" element={<ProfilePage />} />
            <Route path="/ephemeres" element={<EphemeralRoomPage />} />
            <Route path="*" element={<NotFound404Page />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default AppRoutes;
