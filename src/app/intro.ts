import { introSeen, playIntro, shouldPlayIntro } from '../animation';
import { parseHash } from '../scroll';
import { modeStore } from '../state';

/**
 * Decides once, before the first render, whether chapter 01 plays its intro (NARRATIVE 01; skip rules).
 * Every other case marks it done: reduced motion, lite or document mode, a deep link to another chapter,
 * a restored scroll position, and a return visit in the same session. Context loss and a failed world
 * end a running intro through the effects in App.
 */
export function startIntroIfNeeded(): void {
  const m = modeStore.getState();
  const play = shouldPlayIntro({
    reducedMotion: m.reducedMotion,
    hash: location.hash,
    hashSlug: parseHash(location.hash)?.slug ?? null,
    mode: m.mode,
    seen: introSeen(),
    scrollY: window.scrollY,
  });
  if (play) playIntro();
  else m.setIntroDone(true);
}
