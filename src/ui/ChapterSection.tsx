import type { ReactNode } from 'react';
import type { ChapterMeta } from '../content';
import { ChapterMarker } from './ChapterMarker';
import { placeAnchorFor } from './DomStage';
import { sectionId } from './nav';

interface Props {
  chapter: ChapterMeta;
  /** Overrides the visible heading text. */
  heading?: string;
  /** The page's single h1 lives in chapter 01. */
  level?: 1 | 2;
  children: ReactNode;
  /** Content after the pinned text block, positioned on its own (the 06 gate plates). */
  after?: ReactNode;
}

/** One semantic section per chapter. `id` is `<slug>-section` (scroll/navigation's focus-follows-content relies on it). */
export function ChapterSection({ chapter, heading, level = 2, children, after }: Props) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <section id={sectionId(chapter.slug)} aria-labelledby={chapter.headingId} data-chapter={chapter.slug} className="chapter">
      {/* The text block DomStage pins to its world anchor in the world layout (BLUEPRINT 3.5). */}
      <div className="chapter-inner" data-anchor={placeAnchorFor(chapter.slug)}>
        <ChapterMarker chapter={chapter} />
        <Heading id={chapter.headingId} className="chapter-heading">
          {heading ?? chapter.title}
        </Heading>
        {children}
      </div>
      {after}
    </section>
  );
}
