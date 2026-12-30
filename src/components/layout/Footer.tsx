'use client';

import type { Profile } from '../../types/profile';
import type { ContactLink } from '../../types/contact';
import { TransitionLink } from '../motion/MotionShell';
import { SquiggleLink } from '../motion/primitives';

const navItems = [
  { label: 'About', href: '/about' },
  { label: 'Projects', href: '/projects' },
  { label: 'Blog', href: '/blog' },
  { label: 'Résumé', href: '/resume' },
  { label: 'Contact', href: '/contact' },
];

export function Footer({
  profile,
  contactLinks = [],
}: {
  profile?: Profile | null;
  contactLinks?: ContactLink[];
}) {
  const email = contactLinks.find((l) => l.label.toLowerCase() === 'email');
  const elsewhere = contactLinks.filter((l) => l.label.toLowerCase() !== 'email');
  const year = new Date().getFullYear();

  return (
    <footer
      data-pdf-hide="true"
      className="relative z-10 mt-[110px] border-t border-border"
      style={{ background: 'var(--bg-elevated)' }}
    >
      <div
        className="max-w-[1180px] mx-auto px-6 sm:px-7 py-[56px] grid gap-10"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}
      >
        <div>
          <TransitionLink
            href="/"
            className="inline-block text-[22px] font-semibold mb-3"
            style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', letterSpacing: '-0.03em', color: 'var(--text)' }}
          >
            {profile?.name || 'Biraj Buddhacharya'}
            <span style={{ color: 'var(--accent-coral)' }}>.</span>
          </TransitionLink>
          <div
            className="text-[12px] leading-[1.8]"
            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
          >
            {profile?.location && <span>{profile.location}</span>}
            {profile?.location && email?.value && <span aria-hidden="true"> · </span>}
            {email?.value && <span>{email.value}</span>}
          </div>
        </div>

        <div className="flex flex-col items-start gap-2.5">
          <div
            className="text-[11px] uppercase tracking-[0.12em] mb-1"
            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--faint)' }}
          >
            Pages
          </div>
          {navItems.map((item) => (
            <SquiggleLink
              key={item.href}
              href={item.href}
              className="text-[12.5px] transition-colors duration-150 hover:!text-[var(--accent-coral)]"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--dim)' }}
            >
              {item.label}
            </SquiggleLink>
          ))}
        </div>

        {elsewhere.length > 0 && (
          <div className="flex flex-col items-start gap-2.5">
            <div
              className="text-[11px] uppercase tracking-[0.12em] mb-1"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--faint)' }}
            >
              Elsewhere
            </div>
            {elsewhere.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12.5px] transition-colors duration-150"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--dim)' }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--accent-coral)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--dim)'; }}
              >
                {link.label}
              </a>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <div
            className="mt-auto text-[11.5px]"
            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--faint)' }}
          >
            © {year}
            {profile?.footerNote ? ` — ${profile.footerNote}` : ''}
          </div>
        </div>
      </div>
    </footer>
  );
}
