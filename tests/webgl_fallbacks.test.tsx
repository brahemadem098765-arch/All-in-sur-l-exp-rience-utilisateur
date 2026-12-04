import { describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useMuseumStore } from '@/store/useMuseumStore';
import { SceneBackground } from '@/features/scenes/SceneBackground';
import { MascotDock } from '@/features/mascots/MascotDock';
import { WandProvider } from '@/features/wand/WandProvider';

describe('WebGL Fallbacks, SceneBackground, Mascots & Wand Safety', () => {
  it('renders SceneBackground static SVG/CSS fallback and contrast scrim without WebGL', () => {
    cleanup();
    const { container } = render(<SceneBackground variant="home-castle" />);
    const root = container.querySelector('.scene-bg-root');
    expect(root).toBeInTheDocument();
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.scene-scrim')).toBeInTheDocument();
  });

  it('switches mascots by route (Lumi, Ember, Quill), opens speech bubble, and hides when toggled off', () => {
    useMuseumStore.setState((s) => ({
      a11y: { ...s.a11y, showMascots: true, language: 'fr' },
    }));

    cleanup();
    const visit = render(
      <MemoryRouter initialEntries={['/visiter']}>
        <MascotDock />
      </MemoryRouter>
    );
    const lumiBtn = visit.getByRole('button', { name: /Lumi/i });
    fireEvent.click(lumiBtn);
    expect(visit.getByRole('status')).toHaveTextContent('Lumi');

    cleanup();
    const roulette = render(
      <MemoryRouter initialEntries={['/roue']}>
        <MascotDock />
      </MemoryRouter>
    );
    expect(roulette.getByRole('button', { name: /Ember/i })).toBeInTheDocument();

    cleanup();
    const cards = render(
      <MemoryRouter initialEntries={['/cartes']}>
        <MascotDock />
      </MemoryRouter>
    );
    expect(cards.getByRole('button', { name: /Quill/i })).toBeInTheDocument();

    useMuseumStore.setState((s) => ({
      a11y: { ...s.a11y, showMascots: false },
    }));
    cleanup();
    const hidden = render(
      <MemoryRouter initialEntries={['/visiter']}>
        <MascotDock />
      </MemoryRouter>
    );
    expect(hidden.container.querySelector('.mascot-dock')).toBeNull();
  });

  it('WandProvider renders null safely when WebGL is unavailable or reducedMotion is active', () => {
    useMuseumStore.setState((s) => ({
      a11y: { ...s.a11y, reducedMotion: true, magicWand: true },
    }));
    const { container } = render(<WandProvider />);
    expect(container.firstChild).toBeNull();
  });
});
