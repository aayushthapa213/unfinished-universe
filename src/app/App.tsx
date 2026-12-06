import { lazy, Suspense, useEffect, useState } from 'react';

// Lazy so three / R3F land in their own chunk, loaded after first paint (BLUEPRINT 1.2, 4.3).
const World = lazy(() => import('../world'));

export function App() {
  const [showWorld, setShowWorld] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShowWorld(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <>
      <main id="content">
        <h1>The Unfinished Universe</h1>
        <p>A portfolio, still being built.</p>
      </main>
      {showWorld && (
        <Suspense fallback={null}>
          <World />
        </Suspense>
      )}
    </>
  );
}
