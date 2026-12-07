import { useEffect } from 'react';
import { WORLD_LAYOUT, goToChapter, spacerHeight, startNavigation, startScrollDriver } from '../../scroll';
import { useProgress } from '../../state';

/** Dev-only (?scrolldemo). Shows what the scroll module writes; no world, no UI chrome. */
export function ScrollDemo() {
  const s = useProgress((x) => x);
  const chapter = WORLD_LAYOUT.chapters[s.chapterIndex];

  useEffect(() => {
    const spacer = document.getElementById('demo-spacer');
    const size = (h: number) => {
      if (spacer) spacer.style.height = `${spacerHeight(WORLD_LAYOUT, h)}px`;
    };
    size(window.innerHeight);
    const stopDriver = startScrollDriver(WORLD_LAYOUT, { onViewport: size });
    const stopNav = startNavigation();
    return () => {
      stopNav();
      stopDriver();
    };
  }, []);

  return (
    <>
      <div id="demo-spacer" />
      <aside
        data-testid="scroll-demo"
        style={{ position: 'fixed', top: 8, left: 8, padding: 12, background: '#17243B', color: '#F1F0EA', font: '13px IBM Plex Mono, monospace', zIndex: 99 }}
      >
        <div>progress {s.progress.toFixed(4)}</div>
        <div>chapter {chapter?.id} {chapter?.slug}</div>
        <div>phase {s.phase}</div>
        <div>pathU {s.pathU.toFixed(4)}</div>
        <div>velocity {s.velocity.toFixed(3)} settled {String(s.settled)}</div>
        <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, maxWidth: 360 }}>
          {WORLD_LAYOUT.chapters.map((c) => (
            <a
              key={c.id}
              href={c.anchor}
              style={{ color: '#F1F0EA' }}
              onClick={(e) => {
                e.preventDefault();
                goToChapter(c.slug, { push: true });
              }}
            >
              {c.id}
            </a>
          ))}
        </nav>
      </aside>
    </>
  );
}
