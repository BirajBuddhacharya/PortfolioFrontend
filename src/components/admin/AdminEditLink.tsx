'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { useAdminMe } from '../../services/authService';
import { ADMIN_ROOT } from '../../lib/authRedirect';

const mono = 'var(--font-jetbrains-mono), monospace';

export function AdminEditLink({
  kind,
  slug,
}: {
  kind: 'blog' | 'project';
  slug: string;
}) {
  const [mounted, setMounted] = useState(false);
  const { data: admin } = useAdminMe();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !admin) return null;

  const section = kind === 'blog' ? 'blogs' : 'projects';
  const label = kind === 'blog' ? 'Edit post' : 'Edit project';
  const href = `${ADMIN_ROOT}/${section}/${encodeURIComponent(slug)}/edit`;

  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--hover-bg-subtle)] text-[12px] text-[var(--text)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] transition-colors duration-200"
      style={{ fontFamily: mono }}
    >
      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
