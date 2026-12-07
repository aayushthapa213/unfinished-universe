// @vitest-environment jsdom
import { act, Profiler } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { chapterOpacity, WORLD_LAYOUT } from '../../src/scroll';
import { anchorStore, INITIAL_PROGRESS, modeStore, progressStore } from '../../src/state';
import { DomStage } from '../../src/ui/DomStage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const L = WORLD_LAYOUT;
const discover = L.chapters[1]!;

describe('chapterOpacity', () => {
  it('is 1 in the dwell, fades over 30% of the adjacent travel, 0 elsewhere', () => {
    expect(chapterOpacity(discover.progress, L, 1)).toBe(1);
    expect(chapterOpacity(discover.dwellStart, L, 1)).toBe(1);
    const gapIn = discover.dwellStart - L.chapters[0]!.dwellEnd;
    expect(chapterOpacity(discover.dwellStart - gapIn * 0.5, L, 1)).toBe(0);
    expect(chapterOpacity(discover.dwellStart - gapIn * 0.15, L, 1)).toBeCloseTo(0.5, 5);
    const gapOut = L.chapters[2]!.dwellStart - discover.dwellEnd;
    expect(chapterOpacity(discover.dwellEnd + gapOut * 0.15, L, 1)).toBeCloseTo(0.5, 5);
    expect(chapterOpacity(discover.dwellEnd + gapOut * 0.4, L, 1)).toBe(0);
    expect(chapterOpacity(0.9, L, 1)).toBe(0);
  });

  it('cut (reduced motion): the nearest chapter only, no fades', () => {
    const gap = discover.dwellStart - L.chapters[0]!.dwellEnd;
    const p = discover.dwellStart - gap * 0.15;
    expect(chapterOpacity(p, L, 1, true)).toBe(1);
    expect(chapterOpacity(p, L, 0, true)).toBe(0);
  });
});

describe('DomStage', () => {
  let container: HTMLElement;
  afterEach(() => {
    container?.remove();
    progressStore.setState(INITIAL_PROGRESS);
    modeStore.setState({ reducedMotion: false });
  });

  function mount() {
    container = document.createElement('div');
    container.innerHTML = L.chapters
      .map((c) => `<section id="${c.slug}-section"><div class="chapter-inner" data-anchor="${c.slug}.main"><a href="#x">link</a></div></section>`)
      .join('');
    document.body.append(container);
    let renders = 0;
    const root = createRoot(document.createElement('div'));
    act(() =>
      root.render(
        <Profiler id="stage" onRender={() => renders++}>
          <DomStage active />
        </Profiler>,
      ),
    );
    const block = (slug: string) => container.querySelector<HTMLElement>(`#${slug}-section [data-anchor]`)!;
    return { root, block, renders: () => renders };
  }

  it('writes transform and opacity imperatively, with no React render per frame', () => {
    const { root, block, renders } = mount();
    const mounted = renders();
    for (let f = 0; f < 120; f++) {
      progressStore.setState({ progress: discover.dwellStart - 0.03 + f * 0.0005, chapterIndex: 1 });
      anchorStore.set('discover.main', { x: 400 + f, y: 300, scale: 1, visible: true, dwellX: 420, dwellY: 300 });
      anchorStore.notify();
    }
    expect(renders()).toBe(mounted);
    expect(block('discover').style.transform).toMatch(/^translate3d\(\d+px, \d+px, 0\)$/);
    act(() => root.unmount());
    expect(block('discover').style.transform).toBe('');
    expect(block('discover').style.opacity).toBe('');
  });

  it('locks to the dwell position inside a dwell, whatever the live anchor does', () => {
    const { root, block } = mount();
    progressStore.setState({ progress: discover.progress, chapterIndex: 1, phase: 'dwell' });
    const seen = new Set<string>();
    for (let f = 0; f < 30; f++) {
      anchorStore.set('discover.main', { x: 300 + f * 3, y: 280 - f, scale: 1, visible: true, dwellX: 420, dwellY: 300 });
      anchorStore.notify();
      seen.add(block('discover').style.transform);
    }
    expect(seen.size).toBe(1);
    expect(block('discover').style.opacity).toBe('1');
    expect(block('discover').style.willChange).toBe('transform');
    act(() => root.unmount());
  });

  it('faded blocks stay focusable and in the accessibility tree', () => {
    const { root, block } = mount();
    progressStore.setState({ progress: discover.progress, chapterIndex: 1, phase: 'dwell' });
    anchorStore.notify();
    const far = block('projects');
    expect(far.style.opacity).toBe('0');
    expect(far.style.pointerEvents).toBe('none');
    expect(far.hasAttribute('inert')).toBe(false);
    expect(far.getAttribute('aria-hidden')).toBeNull();
    far.querySelector('a')!.focus();
    expect(document.activeElement).toBe(far.querySelector('a'));
    act(() => root.unmount());
  });

  it('reduced motion: no fade in the travel, the nearest chapter is shown at its dwell position', () => {
    modeStore.setState({ reducedMotion: true });
    const { root, block } = mount();
    const gap = discover.dwellStart - L.chapters[0]!.dwellEnd;
    progressStore.setState({ progress: discover.dwellStart - gap * 0.2, chapterIndex: 1, phase: 'travel' });
    anchorStore.set('discover.main', { x: 100, y: 100, scale: 1, visible: true, dwellX: 420, dwellY: 300 });
    anchorStore.notify();
    expect(block('discover').style.opacity).toBe('1');
    expect(block('beginning').style.opacity).toBe('0');
    act(() => root.unmount());
  });
});
