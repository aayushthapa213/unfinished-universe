import { CHAPTERS } from '../content';
import { navigateTo, useCurrentChapter } from './nav';

/** Nine real links. Left rail from lg; below lg it collapses to the current-chapter label (the menu lists all nine). */
export function ChapterRail({ onOpenMenu }: { onOpenMenu: () => void }) {
  const current = useCurrentChapter();
  const meta = CHAPTERS.find((c) => c.slug === current) ?? CHAPTERS[0];
  return (
    <>
      <nav className="rail" aria-label="Chapters">
        <ol>
          {CHAPTERS.map((c) => (
            <li key={c.slug}>
              <a
                href={`#${c.slug}`}
                aria-current={c.slug === current ? 'location' : undefined}
                aria-label={`${c.id} ${c.title}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  navigateTo(c.slug);
                }}
              >
                <span className="rail-dot" aria-hidden="true" />
                <span className="rail-label" aria-hidden="true">
                  {c.id} {c.title}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <button type="button" className="rail-bar" onClick={onOpenMenu} aria-label={`Chapter ${meta?.id} ${meta?.title}. Open menu`}>
        <span aria-hidden="true">
          {meta?.id} · {meta?.title}
        </span>
      </button>
    </>
  );
}
