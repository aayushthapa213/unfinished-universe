import { CHAPTERS } from '../content';
import { publicContent } from '../content/content';
import { ChapterSection } from './ChapterSection';
import { Contact } from './Contact';
import { metaLine } from '../animation';
import { openProject } from './nav';

/** Lines for chapters whose places are not built yet. Not facts about Aayush. */
const PLACEHOLDER = 'This place is still being built.';
const CONNECT_INVITE = 'Have a problem worth solving, or something you want built? Write to me.';

function Beginning() {
  const { tagline, workflow, status, location } = publicContent.profile;
  return (
    <>
      <p className="meta-label intro-meta">{metaLine(status.text, location.text)}</p>
      <p className="lead">{tagline.text}</p>
      <p>{workflow.text}</p>
    </>
  );
}

function Discover() {
  const { name, origin, location, status, philosophy } = publicContent.profile;
  return (
    <>
      <p className="lead">{name.text}</p>
      <ul className="plain-list">
        <li>{origin.text}</li>
        <li>{location.text}</li>
        <li>{status.text}</li>
      </ul>
      {philosophy.length > 0 && (
        <>
          <h3 className="sub-heading">Philosophy</h3>
          {philosophy.map((c) => (
            <p key={c.text} className="quote">
              {c.text}
            </p>
          ))}
        </>
      )}
    </>
  );
}

/**
 * The project list. Document layout: the T4 list. World layout: each item is the plate of one 06 gate
 * (GatePlates positions it), and its proxy is the pointer-only hit area over the gate. One focus stop per gate.
 */
function Projects() {
  return (
    <>
      <ul className="project-list">
        {publicContent.projects.map((p) => (
          <li key={p.slug} className="project-item" data-slug={p.slug} data-gate={p.slug}>
            <p className="meta-label">
              {p.year} · {p.maturity.level}
              {p.stack.length > 0 && <span className="gate-only"> · {p.stack.slice(0, 4).map((s) => s.name).join(', ')}</span>}
            </p>
            <h3 className="sub-heading">{p.name}</h3>
            <p>{p.problem.text}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openProject(p.slug)}
              aria-label={`Open project: ${p.name}`}
            >
              Open project
            </button>
          </li>
        ))}
      </ul>
      <div className="gate-proxies" aria-hidden="true">
        {publicContent.projects.map((p) => (
          <button key={p.slug} type="button" tabIndex={-1} className="gate-proxy" data-gate={p.slug} onClick={() => openProject(p.slug)} />
        ))}
      </div>
    </>
  );
}

function Connect() {
  return (
    <>
      <p className="lead">{CONNECT_INVITE}</p>
      <Contact />
    </>
  );
}

const BODY: Record<string, () => React.ReactNode> = {
  beginning: Beginning,
  discover: Discover,
  connect: Connect,
};

/** Content that sits outside the pinned text block (world layout): the project gates. */
const After: Record<string, () => React.ReactNode> = { projects: Projects };

/** All nine chapters as semantic sections in reading order. Always in the DOM; `data-layout` on <html> picks the look. */
export function DocumentFlow() {
  return (
    <main id="content" tabIndex={-1}>
      {CHAPTERS.map((c) => {
        const Body = BODY[c.slug];
        return (
          <ChapterSection
            key={c.slug}
            chapter={c}
            level={c.slug === 'beginning' ? 1 : 2}
            heading={c.slug === 'beginning' ? 'The Unfinished Universe' : undefined}
            after={After[c.slug]?.()}
          >
            {Body ? <Body /> : <p className="lead">{PLACEHOLDER}</p>}
          </ChapterSection>
        );
      })}
    </main>
  );
}
