import { playIntro, skipIntro } from '../animation';
import { useMode } from '../state';
import { navigateTo } from './nav';

/**
 * "Skip intro", visible and focusable from the first frame while the intro plays (top right, under the top
 * bar). It ends the intro at its end frame: chapter 01 at progress 0.02. It does not navigate.
 */
export function SkipIntro() {
  const mode = useMode((s) => s.mode);
  const done = useMode((s) => s.introDone);
  if (mode !== 'world' || done) return null;
  return (
    <button type="button" className="btn btn-secondary skip-intro" onClick={skipIntro}>
      Skip intro
    </button>
  );
}

/** Quick menu: plays the intro again from the start of chapter 01. World mode only. */
export function ReplayIntro({ onDone }: { onDone?: () => void }) {
  const mode = useMode((s) => s.mode);
  const reduced = useMode((s) => s.reducedMotion);
  if (mode !== 'world' || reduced) return null;
  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={() => {
        onDone?.();
        navigateTo('beginning', { push: false, instant: true });
        playIntro();
      }}
    >
      Replay intro
    </button>
  );
}

/** 2.39:1 bars over the world, chapter 01's intro only (CREATIVE-DIRECTION 6.7). They open when the name appears. */
export function Letterbox() {
  return (
    <div className="letterbox" aria-hidden="true">
      <div />
      <div />
    </div>
  );
}
