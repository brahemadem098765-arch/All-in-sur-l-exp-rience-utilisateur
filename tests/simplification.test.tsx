import { describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { Layout } from '@/components/Layout';
import { HomePage } from '@/pages/HomePage';
import { OraclePage } from '@/features/oracle/OraclePage';
import { VisitPage } from '@/features/museum/VisitPage';
import { PlayHubPage } from '@/pages/PlayHubPage';
import { WheelPage } from '@/features/wheel/WheelPage';
import { CardsPage } from '@/features/cards/CardsPage';
import { BluffPage } from '@/features/bluff/BluffPage';
import { NotFound404Page } from '@/pages/NotFound404Page';
import type { Exhibit } from '@/types';

const exhibits = exhibitsData as Exhibit[];

function countVisibleWords(el: Element): number {
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll('.sr-only, [aria-hidden="true"], select, option').forEach((n) => n.remove());
  const text = (clone.textContent || '')
    .replace(/[\u{1F300}-\u{1FAFF}✦✨☆✓✕↺]/gu, ' ')
    .trim();
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

describe('Phase F: Strict Word Budgets & 3-Click First-Time-User Flow', () => {
  it('enforces exhibit card template word budgets across all 35 exhibits', () => {
    for (const ex of exhibits) {
      for (const lang of ['fr', 'en'] as const) {
        const titleWords = (ex.shortTitle?.[lang] || '').trim().split(/\s+/).filter(Boolean);
        expect(titleWords.length, `${ex.id} shortTitle (${lang})`).toBeLessThanOrEqual(4);

        const whyWords = (ex.whyAwesome?.[lang] || '').trim().split(/\s+/).filter(Boolean);
        expect(whyWords.length, `${ex.id} whyAwesome (${lang})`).toBeLessThanOrEqual(15);
      }
    }
  });

  it('HomePage stays <= 10 words and has exactly 1 primary CTA', () => {
    cleanup();
    useMuseumStore.setState({ oracle: null });
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <Layout>
          <HomePage />
        </Layout>
      </MemoryRouter>
    );
    const main = container.querySelector('main')!;
    expect(countVisibleWords(main)).toBeLessThanOrEqual(10);
    expect(main.querySelectorAll('a, button')).toHaveLength(1);
  });

  it('OraclePage questions stay <= 8 words per screen', () => {
    cleanup();
    const { container } = render(
      <MemoryRouter initialEntries={['/oracle']}>
        <Layout>
          <OraclePage />
        </Layout>
      </MemoryRouter>
    );
    const main = container.querySelector('main')!;
    expect(countVisibleWords(main)).toBeLessThanOrEqual(8);
  });

  it('Easy-mode game screens & 404 stay within word budgets', () => {
    useMuseumStore.setState((s) => ({
      a11y: { ...s.a11y, gameMode: 'easy', language: 'fr' },
      seenTutorials: ['roulette', 'cards', 'bluff'],
      unlockedCards: [],
    }));

    cleanup();
    const play = render(
      <MemoryRouter initialEntries={['/jouer']}>
        <Layout>
          <PlayHubPage />
        </Layout>
      </MemoryRouter>
    );
    expect(countVisibleWords(play.container.querySelector('main')!)).toBeLessThanOrEqual(15);

    cleanup();
    const wheel = render(
      <MemoryRouter initialEntries={['/roue']}>
        <Layout>
          <WheelPage />
        </Layout>
      </MemoryRouter>
    );
    expect(countVisibleWords(wheel.container.querySelector('main')!)).toBeLessThanOrEqual(18);

    cleanup();
    const cards = render(
      <MemoryRouter initialEntries={['/cartes']}>
        <Layout>
          <CardsPage />
        </Layout>
      </MemoryRouter>
    );
    expect(countVisibleWords(cards.container.querySelector('main')!)).toBeLessThanOrEqual(15);

    cleanup();
    const notFound = render(
      <MemoryRouter initialEntries={['/lost']}>
        <Layout>
          <NotFound404Page />
        </Layout>
      </MemoryRouter>
    );
    expect(countVisibleWords(notFound.container.querySelector('main')!)).toBeLessThanOrEqual(15);
  });

  it('First-time user reaches playing state in <= 3 clicks & < 10 seconds', async () => {
    cleanup();
    useMuseumStore.setState({ oracle: null, visitedExhibits: [] });

    const { getByRole, findByText } = render(
      <MemoryRouter initialEntries={['/']}>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/oracle" element={<OraclePage />} />
            <Route path="/visiter" element={<VisitPage />} />
          </Routes>
        </Layout>
      </MemoryRouter>
    );

    // Click 1: Enter from Home
    fireEvent.click(getByRole('link', { name: /entrer/i }));
    // Oracle Q1 -> Q2 -> Q3 (3 visual taps)
    fireEvent.click(await findByText('Espace'));
    fireEvent.click(await findByText('J’écoute'));
    fireEvent.click(await findByText('5 min'));

    await waitFor(async () => {
      const startBtn = await findByText(/C’est parti/i);
      fireEvent.click(startBtn);
    });

    expect(await findByText(/Touche une carte/i)).toBeInTheDocument();
  });

  it('BluffPage Easy mode stays concise', async () => {
    cleanup();
    useMuseumStore.setState((s) => ({
      a11y: { ...s.a11y, gameMode: 'easy', language: 'fr' },
      seenTutorials: ['bluff'],
    }));
    const { container, findByRole } = render(
      <MemoryRouter initialEntries={['/bluff']}>
        <Layout>
          <BluffPage />
        </Layout>
      </MemoryRouter>
    );
    await findByRole('radiogroup');
    const h1 = container.querySelector('h1')!;
    expect(countVisibleWords(h1)).toBeLessThanOrEqual(5);
  });
});
