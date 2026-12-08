'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { TagList } from '../../../components/TagList';
import type { Tag } from '../../../types/tag';

export interface BlogListItem {
  slug: string;
  title: string;
  excerpt: string | null;
  coverImage: string | null;
  tags: Tag[];
  date: string;
  readTime: string;
}

export function BlogView({ posts }: { posts: BlogListItem[] }) {
  const [featured, ...rest] = posts;

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh' }}>
      <main className="relative z-10 max-w-[1180px] mx-auto px-4 sm:px-7 pt-[120px] sm:pt-[160px]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div
            className="text-[12px] uppercase tracking-[0.14em] mb-4"
            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
          >
            blog
          </div>
          <h1
            className="mb-[40px]"
            style={{
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(38px, 6.4vw, 78px)',
              lineHeight: 1,
              letterSpacing: '-0.04em',
              fontWeight: 600,
              color: 'var(--text)',
              margin: '0 0 40px',
            }}
          >
            Notes from the build<span style={{ color: 'var(--accent-coral)' }}>.</span>
          </h1>
        </motion.div>

        {featured && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <Link
              href={`/blog/${featured.slug}`}
              className="grid border border-border rounded-[20px] overflow-hidden mb-[56px] transition-colors duration-300"
              style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', color: 'inherit' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,107,107,0.45)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)'; }}
            >
              {featured.coverImage && (
                <div
                  className="min-h-[280px] flex items-center justify-center overflow-hidden"
                  style={{ background: 'linear-gradient(135deg, var(--surface2), var(--surface))' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={featured.coverImage}
                    alt={featured.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              )}
              <div
                className="p-6 sm:p-[40px] flex flex-col justify-center"
                style={{ background: 'var(--surface)' }}
              >
                <span
                  className="text-[11px] uppercase tracking-[0.12em] mb-4"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
                >
                  latest
                </span>
                <h2
                  className="mb-[14px]"
                  style={{
                    fontFamily: 'var(--font-space-grotesk), sans-serif',
                    fontSize: 32,
                    lineHeight: 1.15,
                    letterSpacing: '-0.03em',
                    fontWeight: 600,
                    color: 'var(--text)',
                    margin: '0 0 14px',
                  }}
                >
                  {featured.title}
                </h2>
                <p className="mb-5 text-[15.5px] leading-[1.7]" style={{ color: 'var(--dim)', margin: '0 0 20px' }}>
                  {featured.excerpt}
                </p>
                {featured.tags.length > 0 && (
                  <TagList tags={featured.tags} className="mb-5" />
                )}
                <div
                  className="flex flex-wrap gap-[14px] text-[12px]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                >
                  <span>{featured.date}</span>
                  <span>·</span>
                  <span>{featured.readTime}</span>
                </div>
              </div>
            </Link>
          </motion.div>
        )}

        {posts.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="py-32 flex flex-col items-center gap-5"
          >
            <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
              <rect x="8" y="6" width="40" height="44" rx="6" stroke="var(--border-color)" strokeWidth="1.5"/>
              <path d="M17 20h22M17 28h22M17 36h14" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinecap="round"/>
              <circle cx="44" cy="44" r="10" fill="var(--surface)" stroke="rgba(255,107,107,0.3)" strokeWidth="1.5"/>
              <path d="M41 44h6M44 41v6" stroke="var(--accent-coral)" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <div className="text-center">
              <div
                className="text-[15px] font-medium mb-2"
                style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', color: 'var(--text)' }}
              >
                Nothing here yet
              </div>
              <div
                className="text-[13px]"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
              >
                New posts will appear here.
              </div>
            </div>
          </motion.div>
        )}

        <div className="border-t border-border pb-5">
          {rest.map((p, i) => (
            <motion.div
              key={p.slug}
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: i * 0.06, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <Link
                href={`/blog/${p.slug}`}
                className="grid items-center gap-3 sm:gap-6 py-6 px-3 border-b border-border transition-colors duration-200 grid-cols-[1fr_auto] sm:grid-cols-[110px_1fr_minmax(130px,auto)_auto]"
                style={{ color: 'inherit' }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--hover-bg-subtle)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
              >
                <span
                  className="hidden sm:block text-[12px]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                >
                  {p.date}
                </span>
                <span
                  className="text-[17px] sm:text-[19px] font-medium"
                  style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', letterSpacing: '-0.02em', color: 'var(--text)' }}
                >
                  {p.title}
                </span>
                <div className="hidden sm:flex justify-self-start">
                  <TagList tags={p.tags} />
                </div>
                <span
                  className="text-[11.5px]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                >
                  {p.readTime}
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
