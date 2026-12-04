import { describe, expect, it } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axe from 'axe-core';
import { Layout } from '@/components/Layout';
import { HomePage } from '@/pages/HomePage';
import { VisitPage } from '@/features/museum/VisitPage';
import { PlayHubPage } from '@/pages/PlayHubPage';
import { OraclePage } from '@/features/oracle/OraclePage';
import { WheelPage } from '@/features/wheel/WheelPage';
import { CardsPage } from '@/features/cards/CardsPage';
import { BluffPage } from '@/features/bluff/BluffPage';
import { RoomPage } from '@/features/museum/RoomPage';
import { ExhibitPage } from '@/features/museum/ExhibitPage';
import { GuidedTourPage } from '@/features/museum/GuidedTourPage';
import { EphemeralRoomPage } from '@/pages/EphemeralRoomPage';
import { SalonFortunesPage } from '@/pages/SalonFortunesPage';
import { SlotMachinePage } from '@/features/games/SlotMachinePage';
import { BlackjackPage } from '@/features/games/BlackjackPage';
import { PokerPage } from '@/features/games/PokerPage';
import { DicePage } from '@/features/games/DicePage';
import { BaccaratPage } from '@/features/games/BaccaratPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { NotFound404Page } from '@/pages/NotFound404Page';

async function checkA11y(ui: React.ReactElement, initialEntry = '/') {
  cleanup();
  const { container } = render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Layout>{ui}</Layout>
    </MemoryRouter>
  );
  const results = await axe.run(container, {
    rules: {
      // jsdom does not compute CSS layout/contrast reliably across CSS variables
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
  return container;
}

describe('Automated WCAG 2.2 AA accessibility audit (axe-core)', () => {
  it('HomePage has zero axe violations and includes skip link + single h1', async () => {
    const container = await checkA11y(<HomePage />, '/');
    expect(container.querySelector('.skip-link')).toBeInTheDocument();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
  });

  it('OraclePage passes axe checks', async () => {
    await checkA11y(<OraclePage />, '/oracle');
  });

  it('WheelPage passes axe checks', async () => {
    await checkA11y(<WheelPage />, '/roue');
  });

  it('CardsPage passes axe checks', async () => {
    await checkA11y(<CardsPage />, '/cartes');
  });

  it('BluffPage passes axe checks', async () => {
    cleanup();
    const { container, findByRole } = render(
      <MemoryRouter initialEntries={['/bluff']}>
        <Layout>
          <BluffPage />
        </Layout>
      </MemoryRouter>
    );
    await waitFor(async () => {
      await findByRole('radiogroup');
    });
    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  });

  it('RoomPage passes axe checks', async () => {
    cleanup();
    const roomRes = render(
      <MemoryRouter initialEntries={['/salle/potions']}>
        <Layout>
          <Routes>
            <Route path="/salle/:roomId" element={<RoomPage />} />
          </Routes>
        </Layout>
      </MemoryRouter>
    );
    const r1 = await axe.run(roomRes.container, { rules: { 'color-contrast': { enabled: false } } });
    expect(r1.violations).toEqual([]);
  });

  it('ExhibitPage passes axe checks', async () => {
    cleanup();
    const exRes = render(
      <MemoryRouter initialEntries={['/objet/potions-01']}>
        <Layout>
          <Routes>
            <Route path="/objet/:exhibitId" element={<ExhibitPage />} />
          </Routes>
        </Layout>
      </MemoryRouter>
    );
    const r2 = await axe.run(exRes.container, { rules: { 'color-contrast': { enabled: false } } });
    expect(r2.violations).toEqual([]);
  });

  it('GuidedTourPage & EphemeralRoomPage pass axe checks', async () => {
    await checkA11y(<GuidedTourPage />, '/visite-guidee');
    cleanup();
    const { container, findByRole } = render(
      <MemoryRouter initialEntries={['/ephemeres']}>
        <Layout>
          <EphemeralRoomPage />
        </Layout>
      </MemoryRouter>
    );
    await waitFor(async () => {
      await findByRole('heading', { level: 2 });
    });
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations).toEqual([]);
  });

  it('SalonFortunesPage, PlayHubPage, VisitPage, and all Casino game pages pass axe checks', async () => {
    await checkA11y(<VisitPage />, '/visiter');
    await checkA11y(<PlayHubPage />, '/jouer');
    await checkA11y(<SalonFortunesPage />, '/casino');
    await checkA11y(<SlotMachinePage />, '/sorts');
    await checkA11y(<BlackjackPage />, '/blackjack');
    await checkA11y(<PokerPage />, '/poker');
    await checkA11y(<DicePage />, '/dice');
    await checkA11y(<BaccaratPage />, '/baccarat');
    await checkA11y(<ProfilePage />, '/profil');
  });

  it('NotFound404Page passes axe checks', async () => {
    await checkA11y(<NotFound404Page />, '/lost');
  });
});
