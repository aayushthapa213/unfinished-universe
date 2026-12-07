import { useEffect, useRef } from 'react';
import { publicContent } from '../content/content';
import type { Claim, Project } from '../content/types';
import { gateSlugs } from '../scroll';
import { closeProject, sectionId, stepProject } from './nav';

const claims = (items: readonly Claim[]) => (
  <ul className="plain-list">
    {items.map((c) => (
      <li key={c.text}>{c.text}</li>
    ))}
  </ul>
);

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel-block">
      <h3 className="sub-heading">{title}</h3>
      {children}
    </section>
  );
}

function Details({ p }: { p: Project }) {
  return (
    <>
      <p className="meta-label">
        {p.year} · {p.maturity.text}
      </p>
      <p className="panel-links">
        {p.liveUrl && (
          <a className="text-link" href={p.liveUrl.url} target="_blank" rel="noopener noreferrer">
            Live site<span aria-hidden="true"> ↗</span>
            <span className="visually-hidden"> (opens in new tab)</span>
          </a>
        )}
        {p.repo.url ? (
          <a className="text-link" href={p.repo.url} target="_blank" rel="noopener noreferrer">
            Code<span aria-hidden="true"> ↗</span>
            <span className="visually-hidden"> (opens in new tab)</span>
          </a>
        ) : (
          <span>Private repository</span>
        )}
      </p>
      <Block title="Problem">
        <p>{p.problem.text}</p>
      </Block>
      <Block title="Concept">
        <p>{p.concept.text}</p>
      </Block>
      <Block title="Contribution">
        <p>{p.contribution.text}</p>
        <p>{p.aiAssistance.text}</p>
      </Block>
      {(p.stack.length > 0 || p.implementation.length > 0) && (
        <Block title="Implementation">
          {p.stack.length > 0 && (
            <ul className="chip-list" aria-label="Stack">
              {p.stack.map((s) => (
                <li key={s.name} className="chip">
                  {s.name}
                </li>
              ))}
            </ul>
          )}
          {p.implementation.length > 0 && claims(p.implementation)}
        </Block>
      )}
      {p.architecture && (
        <Block title="Architecture">
          <p>{p.architecture.summary.text}</p>
          {p.architecture.components.length > 0 && (
            <ul className="plain-list">
              {p.architecture.components.map((c) => (
                <li key={c.name}>
                  <strong>{c.name}</strong>: {c.role}
                </li>
              ))}
            </ul>
          )}
        </Block>
      )}
      {p.features.length > 0 && <Block title="Features">{claims(p.features)}</Block>}
      {p.challenges.length > 0 && <Block title="Challenges">{claims(p.challenges)}</Block>}
    </>
  );
}

/** Previous / Next project (T9): moves to the neighbouring gate and swaps the panel. No wrap-around. */
function Steps({ slug }: { slug: string }) {
  const slugs = gateSlugs();
  const i = slugs.indexOf(slug);
  const name = (s: string | undefined) => publicContent.projects.find((p) => p.slug === s)?.name;
  const prev = i > 0 ? slugs[i - 1] : undefined;
  const next = i >= 0 ? slugs[i + 1] : undefined;
  if (!prev && !next) return null;
  return (
    <nav className="panel-steps" aria-label="Other projects">
      {prev && (
        <button type="button" className="btn btn-secondary" onClick={() => stepProject(prev)}>
          Previous project: {name(prev)}
        </button>
      )}
      {next && (
        <button type="button" className="btn btn-secondary" onClick={() => stepProject(next)}>
          Next project: {name(next)}
        </button>
      )}
    </nav>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal dialog for any project in publicContent. Background is `inert` while open, focus moves to the h2
 * and returns to the opener on close, Tab is trapped, Esc closes.
 */
export function ProjectPanel({ slug, background }: { slug: string | null; background: React.RefObject<HTMLElement | null> }) {
  const project = slug ? publicContent.projects.find((p) => p.slug === slug) : undefined;
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const open = Boolean(project);
  const shown = useRef<string | undefined>(undefined);
  if (project) shown.current = project.slug; // kept after close: the effect cleanup reads it

  useEffect(() => {
    if (!open) return;
    const bg = background.current;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    bg?.setAttribute('inert', '');
    heading.current?.focus();
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      bg?.removeAttribute('inert');
      document.documentElement.style.overflow = prevOverflow;
      // The button of the project last shown (Next / Previous may have moved on), else the opener.
      const item = document.querySelector<HTMLElement>(`#${sectionId('projects')} .project-item[data-slug="${shown.current ?? ''}"] button`);
      const target =
        item ??
        (opener.current && opener.current.isConnected && opener.current !== document.body
          ? opener.current
          : document.querySelector<HTMLElement>(`#${sectionId('projects')} .project-item button`));
      target?.focus({ preventScroll: true });
    };
  }, [open, background]);

  // Next / Previous swaps the project in place: back to the top, focus on the new h2.
  const swapped = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (swapped.current && project && swapped.current !== project.slug) {
      root.current?.scrollTo({ top: 0 });
      heading.current?.focus();
    }
    swapped.current = project?.slug;
  }, [project]);

  if (!project) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeProject();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [...(root.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === heading.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="panel-scrim" onMouseDown={(e) => e.target === e.currentTarget && closeProject()}>
      <div
        ref={root}
        className="panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="panel-heading"
        onKeyDown={onKeyDown}
      >
        <div className="panel-top">
          <button type="button" className="btn btn-secondary panel-close" onClick={closeProject} aria-label="Close">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="panel-body">
          <h2 id="panel-heading" ref={heading} tabIndex={-1} className="chapter-heading">
            {project.name}
          </h2>
          <Details p={project} />
          <Steps slug={project.slug} />
        </div>
      </div>
    </div>
  );
}
