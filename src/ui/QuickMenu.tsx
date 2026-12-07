import { useEffect, useRef } from 'react';
import { CHAPTERS } from '../content';
import { Contact } from './Contact';
import { LiteToggle } from './LiteToggle';
import { ReplayIntro } from './SkipIntro';
import { navigateTo } from './nav';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}

/** Overview: Projects and Contact first, then all chapters, the Lite/3D toggle and Skip intro. Esc closes. */
export function QuickMenu({ open, onOpenChange, buttonRef }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      panel.current?.querySelector<HTMLElement>('a, button')?.focus();
    } else if (wasOpen.current) {
      buttonRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open, buttonRef]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !buttonRef.current?.contains(t)) onOpenChange(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open, onOpenChange, buttonRef]);

  const go = (slug: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    onOpenChange(false);
    navigateTo(slug);
  };

  return (
    <div id="quick-menu" ref={panel} className="menu" hidden={!open} role="region" aria-label="Quick menu">
      <ul className="menu-primary">
        <li>
          <a className="btn btn-primary" href="#projects" onClick={go('projects')}>
            Projects
          </a>
        </li>
        <li>
          <a className="btn btn-primary" href="#connect" onClick={go('connect')}>
            Contact
          </a>
        </li>
      </ul>
      <h2 className="menu-heading">Email and links</h2>
      <Contact />
      <h2 className="menu-heading">Chapters</h2>
      <ol className="menu-chapters">
        {CHAPTERS.map((c) => (
          <li key={c.slug}>
            <a href={`#${c.slug}`} onClick={go(c.slug)}>
              <span className="meta-label">{c.id}</span> {c.title} <span className="menu-place">{c.place}</span>
            </a>
          </li>
        ))}
      </ol>
      <div className="menu-actions">
        <LiteToggle />
        <ReplayIntro onDone={() => onOpenChange(false)} />
      </div>
    </div>
  );
}
