import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { useMode } from '../../state';

/**
 * Dev only (mounted behind import.meta.env.DEV): draw calls, triangles, tier and fps of the last rendered
 * frame, in a corner box. Shown with `?stats` in the URL so it stays out of the other e2e and axe runs.
 */
export function StatsOverlay() {
  const gl = useThree((s) => s.gl);
  const tier = useMode((s) => s.tier);
  const on = typeof location !== 'undefined' && new URLSearchParams(location.search).has('stats');
  const st = useMemo(() => ({ el: null as HTMLDivElement | null, frames: 0, since: 0, fps: 0, shown: 0 }), []);

  useEffect(() => {
    if (!on) return;
    const el = document.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    el.dataset.stats = '';
    el.style.cssText =
      'position:fixed;right:8px;bottom:8px;z-index:9999;padding:6px 8px;font:12px/1.4 "IBM Plex Mono",monospace;' +
      'color:#F1F0EA;background:rgba(8,11,18,.8);border:1px solid rgba(241,240,234,.16);border-radius:4px;white-space:pre;pointer-events:none';
    document.body.appendChild(el);
    st.el = el;
    return () => {
      el.remove();
      st.el = null;
    };
  }, [on, st]);

  useFrame(() => {
    const el = st.el;
    if (!el) return;
    const now = performance.now();
    st.frames++;
    if (now - st.since >= 1000) {
      st.fps = Math.round((st.frames * 1000) / (now - st.since));
      st.frames = 0;
      st.since = now;
    }
    if (now - st.shown < 250) return;
    st.shown = now;
    // gl.info still holds the previous frame here (it resets at the start of each render).
    const { calls, triangles } = gl.info.render;
    el.textContent = `tier ${tier}\ncalls ${calls}\ntris ${triangles.toLocaleString('en')}\nfps ${st.fps}`;
  });
  return null;
}
