'use client';

import { Suspense } from 'react';
import type { Profile } from '../../types/profile';
import type { ContactLink } from '../../types/contact';
import { FooterPrototypes } from './FooterPrototypes';

export function Footer({
  profile,
  contactLinks = [],
}: {
  profile?: Profile | null;
  contactLinks?: ContactLink[];
}) {
  return (
    <Suspense
      fallback={
        <footer
          data-pdf-hide="true"
          className="relative z-10 mt-[110px] min-h-[420px] border-t border-border bg-[#0a0a0c]"
        />
      }
    >
      <FooterPrototypes profile={profile} contactLinks={contactLinks} />
    </Suspense>
  );
}
