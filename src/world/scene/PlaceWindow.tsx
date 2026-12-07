import { useThree } from '@react-three/fiber';
import { Component, Suspense, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { WorldLayout } from '../../scroll';
import { useProgress } from '../../state';
import type { PlaceDefinition } from '../types';
import { inPlaceWindow } from './window';

/** One place failing to load or render must not take the world down. It renders nothing and logs. */
class PlaceBoundary extends Component<{ id: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error(`place ${this.props.id} failed`, error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Demand frameloop: ask for a frame once the place's lazy chunk has resolved and mounted. */
function Mounted() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [invalidate]);
  return null;
}

/** BLUEPRINT 5.3: mounts only places within one chapter of the current one, each in its own Suspense and boundary. */
export function PlaceWindow({ layout, places }: { layout: WorldLayout; places: readonly PlaceDefinition[] }) {
  const current = useProgress((s) => s.chapterIndex);
  return (
    <>
      {places.map((p) => {
        const i = layout.chapters.findIndex((c) => c.id === p.chapterId);
        if (i < 0 || !inPlaceWindow(i, current)) return null;
        return (
          <PlaceBoundary key={p.chapterId} id={p.chapterId}>
            <Suspense fallback={null}>
              <p.Component origin={p.origin} />
              <Mounted />
            </Suspense>
          </PlaceBoundary>
        );
      })}
    </>
  );
}
