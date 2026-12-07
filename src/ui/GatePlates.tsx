import { useEffect } from 'react';
import { chapterOpacity, gateSlugs, subStopAt, WORLD_LAYOUT } from '../scroll';
import type { WorldLayout } from '../scroll';
import { anchorStore, gateBoundsKeys, gateStore, modeStore, progressStore, seedStore } from '../state';
import { readFrame } from './DomStage';

/** INTERACTION-SPEC 2: the hotspot proxy is at least 44 x 44 px, sized to the gate's screen bounds. */
const MIN_HIT = 44;
/** Space between the gate's base and its plate. */
const PLATE_GAP = 16;

interface Gate {
  slug: string;
  plate: HTMLElement;
  proxy: HTMLElement | null;
  w: number;
  h: number;
  plateT: string;
  plateO: string;
  proxyT: string;
  proxySize: string;
  proxyOn: boolean;
  hot: string;
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi));

/**
 * T9. In the world layout each 06 project item becomes the plate of its gate and shows only for the gate the
 * camera is stopped at: it sits below the gate, holds still at the sub-stop and fades while the camera moves
 * between stops (dwell lock). A pointer-only hotspot proxy (tabIndex -1, aria-hidden) covers each gate;
 * the plate's "Open project" button is the one focus stop. Hover or focus sets gateStore.hot (the 3D gate
 * lifts, its rim brightens) and moves the seed to that gate's keystone (seedStore.focus).
 * Imperative like DomStage: transform and opacity writes on store notifications, never React state.
 * Returns stop(), which clears every inline style it wrote.
 */
export function startGatePlates(doc: Document = document, layout: WorldLayout = WORLD_LAYOUT): () => void {
  const win = doc.defaultView!;
  const slugs = gateSlugs();
  const pi = layout.chapters.findIndex((c) => c.slug === 'projects');
  const chapter = layout.chapters[pi];
  const gates: Gate[] = [];
  for (const slug of slugs) {
    const plate = doc.querySelector<HTMLElement>(`#projects-section .project-item[data-gate="${slug}"]`);
    if (!plate) continue;
    const proxy = doc.querySelector<HTMLElement>(`.gate-proxy[data-gate="${slug}"]`);
    gates.push({ slug, plate, proxy, w: plate.offsetWidth, h: plate.offsetHeight, plateT: '', plateO: '', proxyT: '', proxySize: '', proxyOn: false, hot: '' });
  }
  if (!chapter || gates.length === 0) return () => undefined;
  const dwell = [chapter.dwellStart, chapter.dwellEnd] as const;
  let frame = readFrame(doc);
  let hovered: string | null = null;
  let focused: string | null = null;

  const apply = () => {
    const { progress } = progressStore.getState();
    const cut = modeStore.getState().reducedMotion;
    const chap = chapterOpacity(progress, layout, pi, cut);
    const st = subStopAt(progress, slugs.length, dwell, cut);
    const hot = hovered ?? focused;
    if (hot !== gateStore.getState().hot) gateStore.getState().setHot(hot);
    const focusSlug = chap > 0 ? (hot ?? slugs[st.index] ?? null) : null;
    if (focusSlug && seedStore.getState().focus !== focusSlug) seedStore.getState().setFocus(focusSlug);

    for (const g of gates) {
      const [kMin, kMax] = gateBoundsKeys(g.slug);
      const min = anchorStore.get(kMin);
      const max = anchorStore.get(kMax);
      const seen = !!min && !!max && (min.visible || max.visible);
      const isStop = slugs[st.index] === g.slug;
      let op = seen && isStop ? chap * st.hold : 0;
      op = op >= 1 ? 1 : op <= 0.01 ? 0 : op;
      let plateT = g.plateT;
      if (min && max) {
        const cx = (min.x + max.x) / 2;
        const x0 = Math.min(min.x, max.x);
        const x1 = Math.max(min.x, max.x);
        const y0 = Math.min(min.y, max.y);
        const y1 = Math.max(min.y, max.y);
        const left = Math.round(clamp(cx - g.w / 2, frame.left, Math.max(frame.left, frame.right - g.w)));
        const top = Math.round(clamp(y1 + PLATE_GAP, frame.top, Math.max(frame.top, frame.bottom - g.h)));
        plateT = `translate3d(${left}px, ${top}px, 0)`;
        if (g.proxy) {
          const pw = Math.round(Math.max(MIN_HIT, x1 - x0));
          const ph = Math.round(Math.max(MIN_HIT, y1 - y0));
          const pt = `translate3d(${Math.round(cx - pw / 2)}px, ${Math.round((y0 + y1) / 2 - ph / 2)}px, 0)`;
          const size = `${pw}px ${ph}px`;
          if (pt !== g.proxyT) g.proxy.style.transform = g.proxyT = pt;
          if (size !== g.proxySize) {
            g.proxySize = size;
            g.proxy.style.width = `${pw}px`;
            g.proxy.style.height = `${ph}px`;
          }
        }
      }
      if (plateT !== g.plateT) g.plate.style.transform = g.plateT = plateT;
      const o = op === 1 ? '1' : op === 0 ? '0' : op.toFixed(3);
      if (o !== g.plateO) {
        g.plateO = o;
        g.plate.style.opacity = o;
        g.plate.style.pointerEvents = op > 0 ? 'auto' : 'none';
      }
      if (g.proxy) {
        const on = seen && chap > 0.5;
        if (on !== g.proxyOn) {
          g.proxyOn = on;
          g.proxy.style.pointerEvents = on ? 'auto' : 'none';
        }
        const state = hovered === g.slug ? 'hover' : focused === g.slug ? 'focus' : '';
        if (state !== g.hot) {
          g.hot = state;
          if (state) g.proxy.dataset.hot = state;
          else delete g.proxy.dataset.hot;
        }
      }
    }
  };

  const slugOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('[data-gate]')?.dataset.gate ?? null : null);
  const onOver = (e: PointerEvent) => {
    const s = slugOf(e.target);
    if (s !== hovered) {
      hovered = s;
      apply();
    }
  };
  const onFocusIn = (e: FocusEvent) => {
    const s = slugOf(e.target);
    if (s && s !== focused) {
      focused = s;
      apply();
    }
  };
  const onFocusOut = (e: FocusEvent) => {
    if (focused && slugOf(e.relatedTarget) !== focused) {
      focused = null;
      apply();
    }
  };
  const ro =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver((entries) => {
          for (const e of entries) {
            const g = gates.find((x) => x.plate === e.target);
            const box = e.borderBoxSize?.[0];
            if (g && box) {
              g.w = box.inlineSize;
              g.h = box.blockSize;
            }
          }
          apply();
        })
      : null;
  for (const g of gates) ro?.observe(g.plate);

  const onResize = () => {
    frame = readFrame(doc);
    apply();
  };
  const unsubs = [
    anchorStore.subscribe(apply),
    progressStore.subscribe(apply),
    modeStore.subscribe((s, prev) => s.reducedMotion !== prev.reducedMotion && apply()),
  ];
  doc.addEventListener('pointerover', onOver, { passive: true });
  doc.addEventListener('focusin', onFocusIn);
  doc.addEventListener('focusout', onFocusOut);
  win.addEventListener('resize', onResize);
  apply();

  return () => {
    for (const u of unsubs) u();
    doc.removeEventListener('pointerover', onOver);
    doc.removeEventListener('focusin', onFocusIn);
    doc.removeEventListener('focusout', onFocusOut);
    win.removeEventListener('resize', onResize);
    ro?.disconnect();
    gateStore.getState().setHot(null);
    seedStore.getState().setFocus(null);
    for (const { plate, proxy } of gates) {
      for (const p of ['transform', 'opacity', 'pointer-events']) plate.style.removeProperty(p);
      for (const p of ['transform', 'width', 'height', 'pointer-events']) proxy?.style.removeProperty(p);
      if (proxy) delete proxy.dataset.hot;
    }
  };
}

/** Mounted by the shell; active only in the world layout. Renders nothing and never re-renders per frame. */
export function GatePlates({ active }: { active: boolean }) {
  useEffect(() => (active ? startGatePlates() : undefined), [active]);
  return null;
}
