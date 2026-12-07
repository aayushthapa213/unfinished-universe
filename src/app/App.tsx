import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { LoadingVeil, DocumentFlow, ProjectPanel, TopBar, WorldNotice, scrollToHash, useOpenProjectSlug } from '../ui';
import { openDeepLink, startNavigation, startScrollDriver, WORLD_LAYOUT } from '../scroll';
import { modeStore, useMode } from '../state';
import { ErrorBoundary } from './ErrorBoundary';

// Lazy so three / R3F land in their own chunk, loaded after first paint (BLUEPRINT 1.2, 4.3). World mode only mounts it.
const loadWorld = () => import('../world');
const MAX_RETRIES = 1;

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
  const bg = useRef<HTMLDivElement>(null);
  const [showWorld, setShowWorld] = useState(false);
  const layout = mode === 'world' && worldReady ? 'world' : 'document';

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
  useEffect(() => {
    if (mode === 'world') {
      const stopDriver = startScrollDriver(WORLD_LAYOUT, {
        onViewport: (h) => document.documentElement.style.setProperty('--viewport-h', `${h}px`),
      });
      document.documentElement.style.setProperty('--viewport-h', `${window.innerHeight}px`);
      const stopNav = startNavigation();
      openDeepLink(location.hash);
      return () => {
        stopNav();
        stopDriver();
      };
    }
    scrollToHash();
    window.addEventListener('popstate', scrollToHash);
    return () => window.removeEventListener('popstate', scrollToHash);
  }, [mode]);

  return (
    <>
      <div id="app-bg" ref={bg}>
        <TopBar />
        <DocumentFlow />
        <div className="scroll-spacer" aria-hidden="true" style={{ ['--length' as string]: WORLD_LAYOUT.totalLength / 100 }} />
      </div>
      <ProjectPanel slug={slug} background={bg} />
      <LoadingVeil />
      <WorldNotice />
      {mode === 'world' && showWorld && (
        <World onFail={() => modeStore.getState().setNotice('world-failed')} />
      )}
    </>
  );
}
