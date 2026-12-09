'use client';

import { use, useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { PostForm } from '../../../../../components/admin/PostForm';
import { PostFormSkeleton } from '../../../../../components/admin/PostFormSkeleton';
import { useAdminPostDetail, useUpdatePost } from '../../../../../services/adminService';
import type { BlogPost, CreateBlogPostPayload } from '../../../../../types/blog';

const mono = 'var(--font-jetbrains-mono), monospace';

export default function EditPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { data: post, isLoading, isError } = useAdminPostDetail(slug);
  const [loadedPost, setLoadedPost] = useState<BlogPost | undefined>(undefined);
  const updatePost = useUpdatePost();
  const { mutateAsync: autoSaveMutate } = useUpdatePost();

  useEffect(() => {
    if (post && !loadedPost) setLoadedPost(post);
  }, [post, loadedPost]);

  const activePost = loadedPost ?? post;
  const notFound = !activePost && (isError || !isLoading);

  const handleAutoSave = useCallback(
    (data: CreateBlogPostPayload) => {
      if (!activePost) return Promise.resolve();
      return autoSaveMutate({ id: activePost.id, ...data });
    },
    [activePost, autoSaveMutate],
  );

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh' }}>
      {isLoading && !activePost && (
        <main className="mx-auto max-w-[1080px] px-7 pb-12">
          <PostFormSkeleton />
        </main>
      )}

      {notFound && (
        <main className="mx-auto max-w-[1080px] px-7 pb-12">
          <div className="flex flex-col gap-3 pt-12">
            <p style={{ color: 'var(--dim)' }}>Post not found.</p>
            <Link
              href="/studio-7f3c9a/blogs"
              className="inline-flex items-center gap-1.5"
              style={{ color: '#FF6B6B', fontFamily: mono, fontSize: 13 }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>back to blogs</span>
            </Link>
          </div>
        </main>
      )}

      {activePost && (
        <PostForm
          post={activePost}
          saving={updatePost.isPending}
          onAutoSave={handleAutoSave}
          onSave={async (data) => {
            const updated = await updatePost.mutateAsync({ id: activePost.id, ...data });
            setLoadedPost(updated);
            if (typeof window !== 'undefined' && updated.slug) {
              window.history.replaceState(null, '', `/studio-7f3c9a/blogs/${updated.slug}/edit`);
            }
            toast.success('Saved');
          }}
        />
      )}
    </div>
  );
}
