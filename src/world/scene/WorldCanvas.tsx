import { Canvas } from '@react-three/fiber';

/** Stub: an empty Canvas. T5 builds the real frame. */
export default function WorldCanvas() {
  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      <Canvas frameloop="demand" />
    </div>
  );
}
