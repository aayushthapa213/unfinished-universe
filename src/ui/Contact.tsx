import { useEffect, useRef, useState } from 'react';
import { publicContent } from '../content/content';

const EMAIL_PREFIX = 'mailto:';

function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  // No Clipboard API: the address is already shown as selectable text, so the button is not offered.
  if (typeof navigator === 'undefined' || !navigator.clipboard) return null;
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => {
          void navigator.clipboard.writeText(email).then(() => {
            setCopied(true);
            clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(false), 2000);
          });
        }}
      >
        {copied ? 'Copied' : 'Copy email'}
      </button>
      <span className="visually-hidden" role="status">
        {copied ? 'Email copied' : ''}
      </span>
    </>
  );
}

/** Verified links from publicContent only. Same block in the Connect section and the Quick menu. */
export function Contact() {
  const links = publicContent.links;
  return (
    <ul className="contact-list" aria-label="Contact links">
      {links.map((l) => {
        const isMail = l.href.startsWith(EMAIL_PREFIX);
        return (
          <li key={l.id} className="contact-row" data-link={l.id}>
            <span className="meta-label">{l.label}</span>
            <a
              className="text-link"
              href={l.href}
              {...(isMail ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
            >
              {isMail ? l.href.slice(EMAIL_PREFIX.length) : l.href.replace(/^https?:\/\/(www\.)?/, '')}
              {isMail ? null : (
                <>
                  <span aria-hidden="true"> ↗</span>
                  <span className="visually-hidden"> (opens in new tab)</span>
                </>
              )}
            </a>
            {isMail ? <CopyEmail email={l.href.slice(EMAIL_PREFIX.length)} /> : null}
          </li>
        );
      })}
    </ul>
  );
}
