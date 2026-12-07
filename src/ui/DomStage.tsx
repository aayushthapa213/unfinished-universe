import { useEffect } from 'react';
import { chapterOpacity, WORLD_LAYOUT } from '../scroll';
import type { WorldLayout } from '../scroll';
import { anchorStore, modeStore, progressStore } from '../state';

/** World anchor of a chapter's main text block (BLUEPRINT 3.2: `placeAnchor`, default `<slug>.main`). */
export function placeAnchorFor(slug: string, layout: WorldLayout = WORLD_LAYOUT): string {
  return layout.chapters.find((c) => c.slug === slug)?.placeAnchor ?? `${slug}.main`;
}

interface Block {
  index: number;
  anchor: string;
  el: HTMLElement;
  /** Border-box size from ResizeObserver: no layout read in the frame path. */
  w: number;
  h: number;
  transform: string;
  opacity: string;
  active: boolean;
}

/** Free screen area for text: below the top bar, right of the rail, above the bottom bar. Read on start and resize only. */
export interface Frame {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function readFrame(doc: Document): Frame {
  const win = doc.defaultView!;
  const gap = Math.min(48, Math.max(16, win.innerWidth * 0.025));
  const edge = (sel: string, side: 'bottom' | 'right' | 'top') => {
    const el = doc.querySelector(sel);
    const r = el?.getBoundingClientRect();
    return r && r.width > 0 && r.height > 0 ? r[side] : undefined;
  };
  return {
    left: (edge('.rail', 'right') ?? 0) + gap,
    top: (edge('.topbar', 'bottom') ?? 0) + gap,
    right: win.innerWidth - gap,
    bottom: (edge('.rail-bar', 'top') ?? win.innerHeight) - gap,
  };
}

/**
 * BLUEPRINT 3.5. Pins each chapter's `[data-anchor]` block (the same DOM DocumentFlow renders) to its
 * world anchor with imperative transform and opacity writes. Runs on store notifications, never through
 * React state. Inside a dwell a block sits at the position projected for the dwell pose (dwell lock), so
 * it does not drift while the camera eases. Faded blocks stay focusable and in the accessibility tree
 * (opacity 0 + pointer-events none, no `inert`, no `aria-hidden`), so focus-follows-content still works.
 * Returns stop(), which removes every inline style it wrote (document layout is untouched).
 */
export function startDomStage(doc: Document = document, layout: WorldLayout = WORLD_LAYOUT): () => void {
  const win = doc.defaultView!;
  const blocks: Block[] = [];
  layout.chapters.forEach((c, index) => {
    const anchor = placeAnchorFor(c.slug, layout);
    const el = doc.querySelector<HTMLElement>(`#${c.slug}-section [data-anchor]`);
    if (el) blocks.push({ index, anchor, el, w: el.offsetWidth, h: el.offsetHeight, transform: '', opacity: '', active: false });
  });
  let frame = readFrame(doc);

  const apply = () => {
    const { progress, chapterIndex } = progressStore.getState();
    const cut = modeStore.getState().reducedMotion;
    for (const b of blocks) {
      let op = chapterOpacity(progress, layout, b.index, cut);
      const a = anchorStore.get(b.anchor);
      let x: number;
      let y: number;
      if (a) {
        const dx = a.dwellX ?? a.x;
        const dy = a.dwellY ?? a.y;
        // Locked to the dwell position while readable; follows the moving anchor as it fades.
        const t = cut ? 1 : op;
        x = lerp(a.x, dx, t);
        y = lerp(a.y, dy, t);
        if (op < 1 && !a.visible) op = 0; // behind the camera or off screen: faded, still focusable
      } else {
        // No place (or not mounted yet): a fixed slot at the left, vertically centred.
        x = frame.left;
        y = (frame.top + frame.bottom) / 2;
      }
      const left = Math.round(clamp(x, frame.left, frame.right - b.w));
      const top = Math.round(clamp(y - b.h / 2, frame.top, frame.bottom - b.h));
      const transform = `translate3d(${left}px, ${top}px, 0)`;
      const opacity = op >= 1 ? '1' : op <= 0 ? '0' : op.toFixed(3);
      const s = b.el.style;
      if (transform !== b.transform) s.transform = b.transform = transform;
      if (opacity !== b.opacity) {
        s.opacity = b.opacity = opacity;
        s.pointerEvents = op > 0 ? '' : 'none';
      }
      const active = b.index === chapterIndex;
      if (active !== b.active) {
        b.active = active;
        s.willChange = active ? 'transform' : '';
      }
    }
  };

  const ro =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver((entries) => {
          for (const e of entries) {
            const b = blocks.find((x) => x.el === e.target);
            const box = e.borderBoxSize?.[0];
            if (!b || !box) continue;
            b.w = box.inlineSize;
            b.h = box.blockSize;
          }
          apply();
        })
      : null;
  for (const b of blocks) ro?.observe(b.el);

  const onResize = () => {
    frame = readFrame(doc);
    apply();
  };
  const unsubAnchors = anchorStore.subscribe(apply);
  const unsubProgress = progressStore.subscribe(apply);
  const unsubMode = modeStore.subscribe((s, prev) => s.reducedMotion !== prev.reducedMotion && apply());
  win.addEventListener('resize', onResize);
  apply();

  return () => {
    unsubAnchors();
    unsubProgress();
    unsubMode();
    win.removeEventListener('resize', onResize);
    ro?.disconnect();
    for (const { el } of blocks) {
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
      el.style.removeProperty('pointer-events');
      el.style.removeProperty('will-change');
    }
  };
}

/** Mounted by the shell; active only in the world layout. Renders nothing and never re-renders per frame. */
export function DomStage({ active }: { active: boolean }) {
  useEffect(() => (active ? startDomStage() : undefined), [active]);
  return null;
}
