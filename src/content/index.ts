export interface ChapterMeta {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  /** Place name from docs/experience/IA-AND-NAVIGATION.md section 2. */
  readonly place: string;
  /** id of the section heading, for aria-labelledby. */
  readonly headingId: string;
}

const chapter = (id: string, slug: string, title: string, place: string): ChapterMeta => ({
  id,
  slug,
  title,
  place,
  headingId: `${slug}-heading`,
});

/** Slugs match docs/experience/world-layout.json. */
export const CHAPTERS: readonly ChapterMeta[] = [
  chapter('01', 'beginning', 'The Beginning', 'The Still Point'),
  chapter('02', 'discover', 'Discover Aayush', 'The Listening Arch'),
  chapter('03', 'journey', 'The Journey', 'The Stepstones'),
  chapter('04', 'curiosity', 'Curiosity', 'The Lookout'),
  chapter('05', 'build', 'What I Can Build', 'The Works'),
  chapter('06', 'projects', "Things I've Created", 'The Gateways'),
  chapter('07', 'lab', 'The Experimental Lab', 'The Scaffold'),
  chapter('08', 'beyond', 'Beyond the Code', 'The Far Edge'),
  chapter('09', 'connect', 'Connect', 'The Beacon'),
];
