import { useMode, modeStore } from '../state';

/** Switches between the 3D world and the document layout. Persists the choice. */
export function LiteToggle() {
  const mode = useMode((s) => s.mode);
  const lite = mode === 'document';
  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={() => modeStore.getState().setUserLite(!lite)}
    >
      {lite ? 'Switch to 3D' : 'Switch to Lite'}
    </button>
  );
}
