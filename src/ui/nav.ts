import { useEffect, useState, useSyncExternalStore } from 'react';
import { publicContent } from '../content/content';
import { CHAPTERS } from '../content';
import { goToChapter, goToGate, parseHash, WORLD_LAYOUT } from '../scroll';
import { modeStore, useMode, useProgress } from '../state';

const HASH_EVENT = 'uu:hash';

export const sectionId = (slug: string) => `${slug}-section`;
const isWorldLayout = () => document.documentElement.dataset.layout === 'world';

/** Scrolls to a chapter. Document layout: native scroll. World layout: the scroll module's travel or cut. */
export function navigateTo(slug: string, opts: { push?: boolean; instant?: boolean } = {}): void {
  const push = opts.push ?? true;
  if (isWorldLayout()) {
    goToChapter(slug, { push, instant: opts.instant });
    return;
  }
  const el = document.getElementById(sectionId(slug));
  if (!el) return;
  const url = `#${slug}`;
  if (location.hash !== url) history[push ? 'pushState' : 'replaceState'](null, '', url);
  const smooth = !opts.instant && !modeStore.getState().reducedMotion;
  el.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
  window.dispatchEvent(new Event(HASH_EVENT));
}

/** Document layout only: put the section named by the current hash in view. No history entry. */
export function scrollToHash(): void {
  const parsed = parseHash(location.hash);
  const el = parsed ? document.getElementById(sectionId(parsed.slug)) : null;
  if (!el) return;
  const r = el.getBoundingClientRect();
  // Already on screen (e.g. a panel closing back to '#projects'): leave the reading position alone.
  if (r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.25) return;
  el.scrollIntoView({ behavior: 'instant', block: 'start' });
}

const subscribeHash = (fn: () => void) => {
  window.addEventListener('popstate', fn);
  window.addEventListener('hashchange', fn);
  window.addEventListener(HASH_EVENT, fn);
  return () => {
    window.removeEventListener('popstate', fn);
    window.removeEventListener('hashchange', fn);
    window.removeEventListener(HASH_EVENT, fn);
  };
};

/** Slug of the project named by `#projects/<slug>`, or null. Unknown slugs are null. */
export function projectSlugFromHash(hash: string): string | null {
  const parsed = parseHash(hash);
  if (parsed?.slug !== 'projects' || !parsed.sub) return null;
  return publicContent.projects.some((p) => p.slug === parsed.sub) ? parsed.sub : null;
}

export function useOpenProjectSlug(): string | null {
  return useSyncExternalStore(subscribeHash, () => projectSlugFromHash(location.hash), () => null);
}

export function openProject(slug: string): void {
  // World layout: the URL follows the reading position only after it settles. The entry Back returns to
  // must already name the projects chapter, or Back would carry the visitor to a stale chapter.
  if (isWorldLayout() && location.hash !== '#projects') history.replaceState(null, '', '#projects');
  history.pushState({ uuPanel: true }, '', `#projects/${slug}`);
  window.dispatchEvent(new Event(HASH_EVENT));
  if (isWorldLayout()) goToGate(slug, { instant: true }); // the camera's sub-stop is that gate
}

/** Next / Previous project in the open panel: replaceState, so Back still closes the panel in one step (T9). */
export function stepProject(slug: string): void {
  history.replaceState(history.state, '', `#projects/${slug}`);
  window.dispatchEvent(new Event(HASH_EVENT));
  if (isWorldLayout()) goToGate(slug);
}

export function closeProject(): void {
  if ((history.state as { uuPanel?: boolean } | null)?.uuPanel) {
    history.back();
  } else {
    history.replaceState(null, '', '#projects');
    window.dispatchEvent(new Event(HASH_EVENT));
  }
}

/**
 * The current chapter. Document layout: the section nearest the reading line. World layout: the scroll
 * driver's chapter (sections are fixed plates there, so the observer cannot tell). Re-renders on chapter change only.
 */
export function useCurrentChapter(): string {
  const world = useMode((s) => s.mode === 'world' && s.worldReady);
  const worldSlug = useProgress((s) => WORLD_LAYOUT.chapters[s.chapterIndex]?.slug);
  const docSlug = useDocumentChapter();
  return (world && worldSlug) || docSlug;
}

function useDocumentChapter(): string {
  const [slug, setSlug] = useState<string>(CHAPTERS[0]?.slug ?? '');
  useEffect(() => {
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const s = (e.target as HTMLElement).dataset.chapter ?? '';
          if (e.isIntersecting) visible.set(s, e.intersectionRatio);
          else visible.delete(s);
        }
        const first = CHAPTERS.find((c) => visible.has(c.slug));
        if (first) setSlug(first.slug);
      },
      // A thin band at the upper third of the viewport: the section crossing it is current.
      { rootMargin: '-30% 0px -65% 0px', threshold: [0, 1] },
    );
    for (const c of CHAPTERS) {
      const el = document.getElementById(sectionId(c.slug));
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);
  return slug;
}
