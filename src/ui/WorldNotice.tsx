import { modeStore, useMode } from '../state';

/** Non-blocking notices: software renderer (offer 3D anyway) and a world chunk that failed to load. */
export function WorldNotice({ onRetry }: { onRetry?: () => void }) {
  const notice = useMode((s) => s.notice);
  if (!notice) return null;
  return (
    <div className="notice" role="status">
      {notice === 'software' ? (
        <>
          <span>Showing the lite page because this browser has no hardware 3D.</span>
          <button type="button" className="btn btn-secondary" onClick={() => modeStore.getState().setUserLite(false)}>
            Try 3D anyway
          </button>
        </>
      ) : (
        <>
          <span>The 3D world couldn’t load.</span>
          {onRetry ? (
            <button type="button" className="btn btn-secondary" onClick={onRetry}>
              Retry
            </button>
          ) : null}
        </>
      )}
      <button type="button" className="btn btn-secondary" onClick={() => modeStore.getState().setNotice(null)}>
        Dismiss
      </button>
    </div>
  );
}
