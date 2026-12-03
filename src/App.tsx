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
import { PlaceholderPage } from '@/pages/PlaceholderPage';

function AppRoutes() {
  useApplyA11y();
  const reducedMotion = useMuseumStore((s) => s.a11y.reducedMotion);

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <BrowserRouter>
        <Layout>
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
            <Route
              path="*"
              element={
                <PlaceholderPage
                  titleFr="Cette salle est fermée… ou jamais construite (404)"
                  titleEn="This room is closed… or never built (404)"
                  descFr="Le lancer de pièce magique arrive en Phase 5."
                  descEn="The enchanted coin toss arrives in Phase 5."
                />
              }
            />
          </Routes>
        </Layout>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default AppRoutes;
