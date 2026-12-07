import { useRef, useState } from 'react';
import { ChapterRail } from './ChapterRail';
import { QuickMenu } from './QuickMenu';
import { navigateTo } from './nav';

/** First three tab stops: Skip to content, Quick menu, Contact. Contact is always one tap away. */
export function TopBar() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="topbar">
        <button
          ref={button}
          type="button"
          className="btn btn-secondary"
          aria-expanded={open}
          aria-controls="quick-menu"
          onClick={() => setOpen((v) => !v)}
        >
          Menu
        </button>
        <a
          className="btn btn-primary"
          href="#connect"
          onClick={(e) => {
            e.preventDefault();
            setOpen(false);
            navigateTo('connect');
          }}
        >
          Contact
        </a>
        <QuickMenu open={open} onOpenChange={setOpen} buttonRef={button} />
      </header>
      <ChapterRail onOpenMenu={() => setOpen(true)} />
    </>
  );
}
