import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { skipIntro } from '../animation';
import { Letterbox, LoadingVeil, SkipIntro, DocumentFlow, DomStage, GatePlates, ProjectPanel, TopBar, WorldNotice, scrollToHash, useOpenProjectSlug } from '../ui';
import { getDriverMetrics, openDeepLink, scrollFromProgress, startNavigation, startScrollDriver, WORLD_LAYOUT } from '../scroll';
import { gateStore, modeStore, progressStore, useMode } from '../state';
import { probeGpu } from './boot';
import { ErrorBoundary } from './ErrorBoundary';

// Lazy so three / R3F land in their own chunk, loaded after first paint (BLUEPRINT 1.2, 4.3). World mode only mounts it.
const loadWorld = () => import('../world');
const MAX_RETRIES = 1;

/** After a lost WebGL context: re-check WebGL, then mount a fresh canvas (World unmounted in document mode). */
function restoreWorld() {
  const s = modeStore.getState();
  if (!probeGpu().webgl2) {
    s.setNotice('world-failed');
    return;
  }
  s.setNotice(null);
  s.setMode('world');
}

function World({ onFail }: { onFail: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const [Lazy, setLazy] = useState(() => lazy(loadWorld));
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <ErrorBoundary
      key={attempt}
      onError={() => {
        if (attempt < MAX_RETRIES) {
          setLazy(() => lazy(loadWorld));
          setAttempt(attempt + 1);
        } else {
          setFailed(true);
          onFail();
        }
      }}
    >
      <Suspense fallback={null}>
        <Lazy />
      </Suspense>
    </ErrorBoundary>
  );
}

export function App() {
  const mode = useMode((s) => s.mode);
  const worldReady = useMode((s) => s.worldReady);
  const slug = useOpenProjectSlug();
  const notice = useMode((s) => s.notice);
  const reduced = useMode((s) => s.reducedMotion);
  // The intro never outlives the world it films: document mode, context loss, a failed chunk, reduced motion.
  useEffect(() => {
    if (mode !== 'world' || notice === 'world-failed' || notice === 'context-lost' || reduced) skipIntro();
  }, [mode, notice, reduced]);
  const bg = useRef<HTMLDivElement>(null);
  const [showWorld, setShowWorld] = useState(false);
  const layout = mode === 'world' && worldReady ? 'world' : 'document';

  // The open project, for the camera (it eases into that gate).
  useEffect(() => gateStore.getState().setOpened(slug), [slug]);

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    document.documentElement.dataset.layout = layout;
  }, [mode, layout]);

  // After first paint, world mode only.
  useEffect(() => {
    if (mode !== 'world') {
      setShowWorld(false);
      return;
    }
    const id = requestAnimationFrame(() => setShowWorld(true));
    return () => cancelAnimationFrame(id);
  }, [mode]);

  // Hash on load and on Back/Forward. World mode: scroll module. Document mode: native section scroll.
  // The driver restarts when the layout switches to world (the spacer changes the scroll range); the
  // reading position is kept as progress across that switch. Entering world mode goes to the hash.
  const lastLayout = useRef(layout);
  useEffect(() => {
    const layoutSwitch = lastLayout.current !== layout;
    lastLayout.current = layout;
    if (mode === 'world') {
      const keep = progressStore.getState().progress;
      document.documentElement.style.setProperty('--viewport-h', `${window.innerHeight}px`);
      const stopDriver = startScrollDriver(WORLD_LAYOUT, {
        onViewport: (h) => document.documentElement.style.setProperty('--viewport-h', `${h}px`),
      });
      const stopNav = startNavigation();
      const range = getDriverMetrics()?.range ?? 0;
      if (layoutSwitch) window.scrollTo({ top: scrollFromProgress(keep, range), behavior: 'instant' });
      else openDeepLink(location.hash);
      return () => {
        stopNav();
        stopDriver();
      };
    }
    scrollToHash();
    window.addEventListener('popstate', scrollToHash);
    return () => window.removeEventListener('popstate', scrollToHash);
  }, [mode, layout]);

  return (
    <>
      <div id="app-bg" ref={bg}>
        <TopBar />
        <SkipIntro />
        <DocumentFlow />
        <DomStage active={layout === 'world'} />
        <GatePlates active={layout === 'world'} />
        <div className="scroll-spacer" aria-hidden="true" style={{ ['--length' as string]: WORLD_LAYOUT.totalLength / 100 }} />
      </div>
      <ProjectPanel slug={slug} background={bg} />
      <LoadingVeil />
      <Letterbox />
      <WorldNotice onRestore={restoreWorld} />
      {mode === 'world' && showWorld && (
        <World onFail={() => modeStore.getState().setNotice('world-failed')} />
      )}
    </>
  );
}
