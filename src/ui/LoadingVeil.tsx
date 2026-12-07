import { useEffect, useState } from 'react';
import { setCutVeil } from '../scroll';

/** Fog-coloured veil for long jumps. scroll/navigation toggles it through setCutVeil. */
export function LoadingVeil() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setCutVeil(setVisible);
    return () => setCutVeil(null);
  }, []);
  return <div className="veil" data-visible={visible} aria-hidden="true" />;
}
