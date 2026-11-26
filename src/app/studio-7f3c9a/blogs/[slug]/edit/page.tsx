'use client';

import { use, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PostForm } from '../../../../../components/admin/PostForm';
import { PostFormSkeleton } from '../../../../../components/admin/PostFormSkeleton';
import { useAdminPostDetail, useUpdatePost } from '../../../../../services/adminService';
import type { BlogPost, CreateBlogPostPayload } from '../../../../../types/blog';

const mono = 'var(--font-jetbrains-mono), monospace';

export default function EditPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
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
    <div style={{ background: '#09090B', color: '#EDEDEF', minHeight: '100vh' }}>
      <main className="mx-auto max-w-[1080px] px-7 pb-12">
        {isLoading && !activePost && <PostFormSkeleton />}

        {notFound && (
          <div className="flex flex-col gap-3 pt-12">
            <p style={{ color: '#8A8A93' }}>blog not found.</p>
            <Link href="/studio-7f3c9a/blogs" style={{ color: '#FF6B6B', fontFamily: mono, fontSize: 13 }}>
              ← back to blogs
            </Link>
          </div>
        )}

        {activePost && (
          <PostForm
            post={activePost}
            saving={updatePost.isPending}
            onAutoSave={handleAutoSave}
            onSave={(data) =>
              updatePost.mutate(
                { id: activePost.id, ...data },
                { onSuccess: () => router.push('/studio-7f3c9a/blogs') },
              )
            }
          />
        )}
      </main>
    </div>
  );
}
