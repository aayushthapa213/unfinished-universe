import type { ChapterMeta } from '../content';

export function ChapterMarker({ chapter }: { chapter: ChapterMeta }) {
  return (
    <p className="chapter-marker">
      <span>{chapter.id}</span> <span aria-hidden="true">·</span> <span>{chapter.place}</span>
    </p>
  );
}
