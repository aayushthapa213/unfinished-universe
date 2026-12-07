import { modeStore, useMode } from '../state';
import { navigateTo } from './nav';

/** Stub until T8: jumps to the end-of-intro position (the Discover approach). Only meaningful in the world. */
export function SkipIntro({ onDone }: { onDone?: () => void }) {
  const mode = useMode((s) => s.mode);
  const done = useMode((s) => s.introDone);
  if (mode !== 'world' || done) return null;
  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={() => {
        modeStore.getState().setIntroDone(true);
        navigateTo('discover', { push: false, instant: true });
        onDone?.();
      }}
    >
      Skip intro
    </button>
  );
}
