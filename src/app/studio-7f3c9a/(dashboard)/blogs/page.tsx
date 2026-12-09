'use client';

import { useEffect, useState } from 'react';
import { Pencil, ExternalLink, Eye } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/components/ui/button';
import { Badge } from '@/components/components/ui/badge';
import { Input } from '@/components/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/components/ui/table';
import { Dialog, DialogContent, DialogTitle } from '@/components/components/ui/dialog';
import { Prose } from '../../../../components/Prose';
import { Toc } from '../../../../components/Toc';
import { useAdminPosts, useAdminPostViews, useDeletePost, useUpdatePost } from '../../../../services/adminService';
import { Skeleton } from '@/components/components/ui/skeleton';
import { BORDER, TEXT, MUTED, ACCENT, mono, heading, formField, newButton, tableHead, rowButton, SectionLabel, StatusSelect, ConfirmDelete, AdminPagination } from '../../../../components/admin/adminUi';
import { cn } from '@/components/lib/utils';
import { BlogStatus } from '../../../../common/enums/blog-status.enum';
import type { BlogPost } from '../../../../types/blog';
import { clearNewBlogDraft } from '../../../../lib/draftStorage';
import { ShareLinkButton } from '../../../../components/admin/ShareLinkButton';

const BLOG_STATUSES = Object.values(BlogStatus);
const SIZE = 10;

export default function AdminPostsPage() {
  const deletePost = useDeletePost();
  const updatePost = useUpdatePost();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState<BlogPost | null>(null);
  const [viewsPost, setViewsPost] = useState<BlogPost | null>(null);

  const { data: viewsData, isPending: viewsPending } = useAdminPostViews(viewsPost?.id);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => { setPage(1); }, [debouncedSearch, statusFilter]);

  const { data, isPending } = useAdminPosts({ search: debouncedSearch, status: statusFilter, page, size: SIZE });
  const posts = data?.result ?? [];
  const total = data?.total ?? 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <SectionLabel>all blogs</SectionLabel>
        <Button asChild variant="outline" size="sm" className={newButton}>
          <Link href="/studio-7f3c9a/blogs/new" onClick={clearNewBlogDraft}>+ New blog</Link>
        </Button>
      </div>

      {/* Search + filter */}
      <div className="flex gap-3 mb-4 items-center flex-wrap">
        <Input
          placeholder="Search posts…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={cn(formField, 'h-auto px-3 py-[7px] text-[13px] max-w-[220px]')}
        />
        <div className="flex gap-1">
          {['all', ...BLOG_STATUSES].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className="px-3 py-[5px] rounded-[7px] text-[11px] border transition-colors duration-150 cursor-pointer"
              style={{
                fontFamily: mono,
                background: statusFilter === s ? 'rgba(255,107,107,0.12)' : 'transparent',
                borderColor: statusFilter === s ? 'rgba(255,107,107,0.4)' : BORDER,
                color: statusFilter === s ? '#FF6B6B' : MUTED,
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-[16px] border overflow-hidden" style={{ borderColor: BORDER }}>
        <div className="overflow-x-auto">
        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow className="bg-[var(--hover-bg-subtle)] hover:bg-[var(--hover-bg-subtle)]">
              {['Title', 'Tags', 'Date', 'Views', 'Status', 'Actions'].map((h) => (
                <TableHead key={h} className={tableHead}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending && Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell className="px-5 py-[14px]"><Skeleton className="h-4 w-[200px]" /></TableCell>
                <TableCell className="px-5 py-[14px]"><div className="flex gap-1"><Skeleton className="h-5 w-[50px] rounded-full" /><Skeleton className="h-5 w-[50px] rounded-full" /></div></TableCell>
                <TableCell className="px-5 py-[14px]"><Skeleton className="h-4 w-[80px]" /></TableCell>
                <TableCell className="px-5 py-[14px]"><Skeleton className="h-5 w-[45px]" /></TableCell>
                <TableCell className="px-5 py-[14px]"><Skeleton className="h-6 w-[70px] rounded-full" /></TableCell>
                <TableCell className="px-5 py-[14px]"><Skeleton className="h-7 w-[60px]" /></TableCell>
              </TableRow>
            ))}
            {!isPending && posts.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-16">
                  <div className="flex flex-col items-center gap-3">
                    <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                      <rect x="3" y="3" width="30" height="30" rx="6" stroke="currentColor" className="text-[var(--faint)]" strokeWidth="1.5"/>
                      <path d="M10 13h16M10 18h16M10 23h10" stroke="currentColor" className="text-[var(--dim)]" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                    <span className="text-[12px]" style={{ fontFamily: mono, color: MUTED }}>
                      {search || statusFilter !== 'all' ? 'No matching posts' : 'No posts yet.'}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            )}
            {!isPending && posts.map((p) => (
              <TableRow
                key={p.id}
                className="cursor-pointer"
                onClick={() => setPreview(p)}
              >
                <TableCell className="px-5 py-[14px] text-[13px] max-w-[360px] whitespace-normal" style={{ color: TEXT }}>{p.title}</TableCell>
                <TableCell className="px-5 py-[14px]">
                  <div className="flex flex-wrap gap-[5px]">
                    {p.tags.map((t) => (
                      <Badge
                        key={t.id}
                        variant="outline"
                        className="border-border bg-[var(--hover-bg-subtle)] px-[9px] py-[3px] font-mono text-[10.5px] font-normal text-[var(--text-muted)]"
                      >
                        {t.name}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="px-5 py-[14px] text-[12px]" style={{ fontFamily: mono, color: MUTED }}>{p.publishedAt ? new Date(p.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</TableCell>
                <TableCell className="px-5 py-[14px]" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setViewsPost(p)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-[var(--hover-bg-subtle)] px-2.5 py-1 text-[12px] transition-colors hover:border-[var(--accent-coral)]/40 hover:text-[var(--accent-coral)] cursor-pointer"
                    style={{ fontFamily: mono, color: TEXT }}
                    title="View IP addresses"
                  >
                    <Eye size={12} />
                    <span>{p.viewCount ?? 0}</span>
                  </button>
                </TableCell>
                <TableCell className="px-5 py-[14px]" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2">
                    <StatusSelect
                      status={p.status}
                      options={BLOG_STATUSES}
                      disabled={updatePost.isPending}
                      onValueChange={(val) =>
                        updatePost.mutate({ id: p.id, status: val as BlogStatus, ...(val === BlogStatus.ACTIVE ? { publishedAt: new Date().toISOString() } : {}) })
                      }
                    />
                    {p.status === BlogStatus.PRIVATE_SHARED && (
                      <ShareLinkButton token={p.shareToken} compact />
                    )}
                  </div>
                </TableCell>
                <TableCell className="px-5 py-[14px]" onClick={(e) => e.stopPropagation()}>
                  <div className="flex gap-2">
                    <Button asChild variant="outline" size="xs" className={cn(rowButton, 'px-2')}>
                      <Link href={`/studio-7f3c9a/blogs/${p.slug}/edit`}><Pencil size={13} /></Link>
                    </Button>
                    <ConfirmDelete
                      title="Delete this post?"
                      description={`"${p.title}" will be permanently deleted.`}
                      disabled={deletePost.isPending}
                      onConfirm={() => deletePost.mutate(p.id)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
      </div>

      <AdminPagination page={page} total={total} size={SIZE} onPageChange={setPage} />

      {/* Views & IP log modal */}
      <Dialog open={!!viewsPost} onOpenChange={(open) => !open && setViewsPost(null)}>
        <DialogContent className="max-h-[82vh] bg-[var(--bg)] border-border p-0 overflow-hidden rounded-[20px] flex flex-col" style={{ maxWidth: '760px', width: '92vw' }}>
          {viewsPost && (
            <>
              <div className="flex items-center justify-between px-6 py-4 border-b shrink-0" style={{ borderColor: BORDER, background: 'var(--surface)' }}>
                <div className="min-w-0 pr-4">
                  <DialogTitle className="text-[14px] font-medium truncate" style={{ color: TEXT }}>
                    {viewsPost.title}
                  </DialogTitle>
                  <div className="mt-1 flex items-center gap-3 text-[11px]" style={{ fontFamily: mono, color: MUTED }}>
                    <span>{viewsData?.totalViews ?? viewsPost.viewCount ?? 0} total views</span>
                    <span>·</span>
                    <span style={{ color: ACCENT }}>{viewsData?.uniqueIps ?? 0} unique IPs</span>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {viewsPending ? (
                  <div className="flex flex-col gap-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-9 w-full" />
                    ))}
                  </div>
                ) : !viewsData || viewsData.views.length === 0 ? (
                  <p className="py-10 text-center text-[12px]" style={{ fontFamily: mono, color: MUTED }}>
                    no views recorded yet
                  </p>
                ) : (
                  <div className="rounded-[12px] border overflow-hidden" style={{ borderColor: BORDER }}>
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-[var(--hover-bg-subtle)] hover:bg-[var(--hover-bg-subtle)]">
                          <TableHead className={tableHead}>IP Address</TableHead>
                          <TableHead className={tableHead}>Location</TableHead>
                          <TableHead className={tableHead}>Viewed At</TableHead>
                          <TableHead className={tableHead}>User Agent</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {viewsData.views.map((v) => (
                          <TableRow key={v.id}>
                            <TableCell className="px-4 py-2.5 text-[12px]" style={{ fontFamily: mono, color: TEXT }}>
                              {v.ipAddress}
                            </TableCell>
                            <TableCell className="px-4 py-2.5 text-[12px] whitespace-nowrap" style={{ fontFamily: mono, color: v.location ? TEXT : MUTED }}>
                              {v.location || '—'}
                            </TableCell>
                            <TableCell className="px-4 py-2.5 text-[11.5px] whitespace-nowrap" style={{ fontFamily: mono, color: MUTED }}>
                              {new Date(v.createdAt).toLocaleString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </TableCell>
                            <TableCell className="px-4 py-2.5 text-[11px] max-w-[260px] truncate" style={{ fontFamily: mono, color: MUTED }} title={v.userAgent ?? ''}>
                              {v.userAgent || '—'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Preview modal — full public view */}
      <Dialog open={!!preview} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="h-[90vh] bg-[var(--bg)] border-border p-0 overflow-hidden rounded-[20px] flex flex-col" style={{ maxWidth: '1400px', width: '95vw' }}>
          {preview && (
            <>
              {/* Top bar */}
              <div className="flex items-center justify-between px-7 py-3 border-b shrink-0" style={{ borderColor: BORDER, background: 'var(--surface)' }}>
                <div className="flex items-center gap-3">
                  <DialogTitle className="text-[13px] font-medium" style={{ fontFamily: mono, color: MUTED }}>preview</DialogTitle>
                  <span
                    className="text-[10px] px-[8px] py-[2px] rounded-full border"
                    style={{
                      fontFamily: mono,
                      background:
                        preview.status === BlogStatus.ACTIVE
                          ? 'rgba(16,185,129,0.1)'
                          : preview.status === BlogStatus.PRIVATE_SHARED
                            ? 'rgba(167,139,250,0.1)'
                            : 'var(--hover-bg-subtle)',
                      borderColor:
                        preview.status === BlogStatus.ACTIVE
                          ? 'rgba(16,185,129,0.25)'
                          : preview.status === BlogStatus.PRIVATE_SHARED
                            ? 'rgba(167,139,250,0.25)'
                            : BORDER,
                      color:
                        preview.status === BlogStatus.ACTIVE
                          ? '#10B981'
                          : preview.status === BlogStatus.PRIVATE_SHARED
                            ? '#C4B5FD'
                            : MUTED,
                    }}
                  >
                    {preview.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {preview.status === BlogStatus.PRIVATE_SHARED && (
                    <ShareLinkButton token={preview.shareToken} />
                  )}
                  <Button asChild variant="outline" size="sm" className={cn(rowButton, 'gap-1.5')}>
                    <Link
                      href={
                        preview.status === BlogStatus.PRIVATE_SHARED && preview.shareToken
                          ? `/share/${preview.shareToken}`
                          : `/blog/${preview.slug}`
                      }
                      target="_blank"
                    >
                      <ExternalLink size={12} />{' '}
                      {preview.status === BlogStatus.PRIVATE_SHARED
                        ? 'Open share page'
                        : 'Open public page'}
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto" style={{ color: 'var(--text)' }}>
                {preview.coverImage && (
                  <div className="h-[240px] w-full overflow-hidden">
                    <img src={preview.coverImage} alt={preview.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="max-w-[1220px] mx-auto px-8 pt-12 pb-16">
                  <div className="grid gap-12 lg:grid-cols-[200px_minmax(0,1fr)]">
                    <Toc content={preview.content ?? ''} className="hidden lg:block" />
                    <div className="min-w-0">
                      <h1 className="mb-[14px]" style={{ fontFamily: heading, fontSize: 'clamp(28px, 4vw, 52px)', lineHeight: 1.08, letterSpacing: '-0.035em', fontWeight: 600, color: 'var(--text)', margin: '0 0 14px' }}>
                        {preview.title}
                      </h1>

                      <div className="flex flex-wrap items-center gap-3 mb-5 text-[12px]" style={{ fontFamily: mono, color: MUTED }}>
                        {preview.publishedAt && <span>{new Date(preview.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>}
                        {preview.readTime > 0 && <span>{preview.readTime} min read</span>}
                      </div>

                      {preview.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-6">
                          {preview.tags.map((t) => (
                            <Badge key={t.id} variant="outline" className="border-border bg-white/[0.04] px-[9px] py-[3px] font-mono text-[10.5px] font-normal text-[#A1A1AA]">{t.name}</Badge>
                          ))}
                        </div>
                      )}

                      {preview.excerpt && (
                        <p className="text-[17px] leading-[1.7] mb-[28px]" style={{ color: 'var(--text-muted)' }}>{preview.excerpt}</p>
                      )}

                      {preview.content && <Prose>{preview.content}</Prose>}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
