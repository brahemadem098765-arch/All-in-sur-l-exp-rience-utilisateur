import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Layout } from '@/components/Layout';
import { useApplyA11y } from '@/features/a11y/useApplyA11y';
import { useMuseumStore } from '@/store/useMuseumStore';
import { HomePage } from '@/pages/HomePage';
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
            <Route
              path="/salle/:roomId"
              element={
                <PlaceholderPage
                  titleFr="Aile du Musée (Phase 2)"
                  titleEn="Museum Wing (Phase 2)"
                  descFr="Exploration des œuvres et recherche en cours d'assemblage."
                  descEn="Exhibit exploration and search coming in Phase 2."
                />
              }
            />
            <Route
              path="/objet/:exhibitId"
              element={
                <PlaceholderPage
                  titleFr="Détail de l'Œuvre (Phase 2)"
                  titleEn="Exhibit Detail (Phase 2)"
                  descFr="Fiche adaptative 3 niveaux en cours d'assemblage."
                  descEn="3-level adaptive exhibit view coming in Phase 2."
                />
              }
            />
            <Route
              path="/visite-guidee"
              element={
                <PlaceholderPage
                  titleFr="Visite Guidée (Phase 2)"
                  titleEn="Guided Tour (Phase 2)"
                  descFr="Parcours personnalisé en cours d'assemblage."
                  descEn="Personalized tour coming in Phase 2."
                />
              }
            />
            <Route
              path="/oracle"
              element={
                <PlaceholderPage
                  titleFr="Le Chapeau Oracle (Phase 3)"
                  titleEn="The Oracle Hat (Phase 3)"
                  descFr="Questionnaire IA en 5 questions en cours d'assemblage."
                  descEn="5-question AI quiz coming in Phase 3."
                />
              }
            />
            <Route
              path="/roue"
              element={
                <PlaceholderPage
                  titleFr="La Roue du Destin (Phase 4)"
                  titleEn="The Wheel of Destiny (Phase 4)"
                  descFr="Roulette pondérée par l'IA en cours d'assemblage."
                  descEn="AI-weighted wheel coming in Phase 4."
                />
              }
            />
            <Route
              path="/cartes"
              element={
                <PlaceholderPage
                  titleFr="Cartes des Inventeurs (Phase 4)"
                  titleEn="Inventor Cards (Phase 4)"
                  descFr="Album et boosters en cours d'assemblage."
                  descEn="Collection album and boosters coming in Phase 4."
                />
              }
            />
            <Route
              path="/bluff"
              element={
                <PlaceholderPage
                  titleFr="Le Bluff du Conservateur (Phase 4)"
                  titleEn="The Curator's Bluff (Phase 4)"
                  descFr="Jeu d'esprit critique en cours d'assemblage."
                  descEn="Critical-thinking game coming in Phase 4."
                />
              }
            />
            <Route
              path="/ephemeres"
              element={
                <PlaceholderPage
                  titleFr="La Salle des Éphémères (Phase 3/4)"
                  titleEn="Room of Ephemera (Phase 3/4)"
                  descFr="Exposition générée par l'IA en cours d'assemblage."
                  descEn="AI-generated exhibition coming soon."
                />
              }
            />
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
