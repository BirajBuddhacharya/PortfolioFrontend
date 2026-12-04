'use client';

import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Lock, Pencil } from 'lucide-react';
import Link from 'next/link';
import { Prose } from '../../../../components/Prose';
import { Toc } from '../../../../components/Toc';
import { parseHeadings } from '../../../../lib/markdown';
import { api } from '../../../../lib/apiClient';
import { ApiUrls } from '../../../../lib/apiUrls';
import { Tag } from 'src/types/tag';

export interface PostViewModel {
  id: string;
  slug?: string;
  title: string;
  content: string | null;
  coverImage: string | null;
  tags: Tag[];
  date: string;
  readTime: string;
  author?: { name: string; bio: string | null; avatarImage: string | null };
}

const mono = 'var(--font-jetbrains-mono), monospace';

export function PostView({
  post,
  editHref,
  privateShare = false,
  trackView = true,
}: {
  post: PostViewModel;
  editHref?: string;
  privateShare?: boolean;
  trackView?: boolean;
}) {
  const hasHeadings = useMemo(() => parseHeadings(post.content ?? '').length > 0, [post.content]);
  const recordedRef = useRef(false);

  useEffect(() => {
    if (!trackView || !post.slug || recordedRef.current) return;
    recordedRef.current = true;
    api.post(ApiUrls.PUBLIC_BLOG_POST_VIEW.replace(':slug', post.slug)).catch(() => {});
  }, [post.slug, trackView]);
  return (
    <div style={{ background: '#09090B', color: '#EDEDEF', minHeight: '100vh', overflowX: 'clip' }}>
      <main className="relative z-10 max-w-[1060px] mx-auto px-7 pt-[150px]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className={hasHeadings ? "grid gap-12 lg:grid-cols-[200px_minmax(0,720px)] lg:justify-center" : "max-w-[720px] mx-auto"}
        >
          {hasHeadings && <Toc content={post.content ?? ''} className="order-1 hidden lg:block" />}
          <div className={hasHeadings ? "order-2 min-w-0" : "min-w-0"}>
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[#8A8A93] hover:text-[#FF6B6B] transition-colors duration-200"
              style={{ fontFamily: mono }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>all posts</span>
            </Link>

            {editHref && (
              <Link
                href={editHref}
                prefetch={false}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-white/[0.12] bg-white/[0.03] text-[12px] text-[#EDEDEF] hover:border-[#FF6B6B] hover:text-[#FF6B6B] transition-colors duration-200"
                style={{ fontFamily: mono }}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit post</span>
              </Link>
            )}
          </div>

          {privateShare && (
            <div
              className="mt-[26px] mb-[4px] flex items-start gap-2.5 rounded-[12px] border px-4 py-3 text-[12.5px] leading-relaxed"
              style={{
                borderColor: 'rgba(245,158,11,0.25)',
                background: 'rgba(245,158,11,0.08)',
                color: '#F5C56B',
                fontFamily: mono,
              }}
              role="note"
            >
              <Lock className="mt-[1px] h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Private share:  This post is not listed publicly and is only
                visible to people who have this link.
              </span>
            </div>
          )}

          <div
            className="flex flex-wrap gap-[14px] text-[12px] mt-[26px] mb-[14px]"
            style={{ fontFamily: mono, color: '#6E6E78' }}
          >
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.readTime}</span>
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(32px, 5.2vw, 52px)',
              lineHeight: 1.08,
              letterSpacing: '-0.035em',
              fontWeight: 600,
              color: '#EDEDEF',
              margin: '0 0 28px',
            }}
          >
            {post.title}
          </h1>

          {post.coverImage && (
            <div
              className="h-[300px] rounded-[18px] border border-white/[0.09] flex items-center justify-center mb-[44px] overflow-hidden"
              style={{ background: 'linear-gradient(135deg,#141418,#0C0C0F)' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.coverImage}
                alt={post.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          )}

          {post.content && (
            <div className="mb-[56px]">
              <Prose>{post.content}</Prose>
            </div>
          )}

          {post.tags.length > 0 && (
            <div className="mb-[56px]">
              <div
                className="text-[12px] uppercase tracking-[0.1em] mb-4"
                style={{ fontFamily: mono, color: '#FF6B6B' }}
              >
                tags
              </div>
              <div className="flex flex-wrap gap-2">
                {post.tags.map((t) => (
                  <span
                    key={t.id}
                    className="text-[12.5px] px-[14px] py-2 rounded-[8px] border border-white/[0.08]"
                    style={{ fontFamily: mono, color: '#C7C7CE', background: 'rgba(255,255,255,0.05)' }}
                  >
                    {t.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-white/[0.08] mt-9 pt-8 pb-5 flex items-center gap-4">
            <div className="w-[46px] h-[46px] rounded-full flex-shrink-0 overflow-hidden">
              {post.author?.avatarImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.author.avatarImage} alt={post.author.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full" style={{ background: 'linear-gradient(135deg,#FF6B6B,#7C3AED)' }} />
              )}
            </div>
            <div>
              <div
                className="text-[16px] font-semibold"
                style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', color: '#EDEDEF' }}
              >
                {post.author?.name ?? 'Biraj Buddhacharya'}
              </div>
              {(post.author?.bio) && (
                <div
                  className="text-[12px] mt-1"
                  style={{ fontFamily: mono, color: '#8A8A93' }}
                >
                  {post.author.bio}
                </div>
              )}
            </div>
          </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
