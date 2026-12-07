import { WORLD_LAYOUT } from '../../scroll';
import { modeStore, progressStore } from '../../state';

/**
 * WebGL context lost: switch to the document layout at the chapter the visitor was reading. The hash
 * names that chapter so the shell's document layout scrolls to it; WorldNotice offers "Restore 3D".
 */
export function onContextLost(): void {
  const c = WORLD_LAYOUT.chapters[progressStore.getState().chapterIndex];
  if (c && location.hash !== c.anchor && !location.hash.startsWith(`${c.anchor}/`)) {
    history.replaceState(history.state, '', c.anchor);
  }
  const m = modeStore.getState();
  m.setWorldReady(false);
  m.setNotice('context-lost');
  m.setMode('document');
}
