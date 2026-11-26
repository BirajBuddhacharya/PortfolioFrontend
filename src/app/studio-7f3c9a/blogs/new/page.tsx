"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PostForm } from "../../../../components/admin/PostForm";
import { useCreatePost, useUpdatePost } from "../../../../services/adminService";
import type { BlogPost, CreateBlogPostPayload } from "../../../../types/blog";

export default function NewPostPage() {
  const router = useRouter();
  const { mutateAsync: createPost } = useCreatePost();
  const { mutateAsync: updatePost } = useUpdatePost();
  const [manualSaving, setManualSaving] = useState(false);

  const draftIdRef = useRef<string | null>(null);
  const createPromiseRef = useRef<Promise<BlogPost> | null>(null);

  const persistDraftOrPost = useCallback(
    async (data: CreateBlogPostPayload) => {
      if (draftIdRef.current) {
        return updatePost({ id: draftIdRef.current, ...data });
      }
      if (createPromiseRef.current) {
        const created = await createPromiseRef.current;
        return updatePost({ id: created.id, ...data });
      }
      const promise = createPost(data).then((created) => {
        draftIdRef.current = created.id;
        createPromiseRef.current = null;
        return created;
      });
      createPromiseRef.current = promise;
      try {
        return await promise;
      } catch (err) {
        createPromiseRef.current = null;
        throw err;
      }
    },
    [createPost, updatePost],
  );

  return (
    <div
      style={{ background: "#09090B", color: "#EDEDEF", minHeight: "100vh" }}
    >
      <main className="mx-auto max-w-[1080px] px-7 pb-12">
        <PostForm
          saving={manualSaving}
          onAutoSave={persistDraftOrPost}
          onSave={async (data) => {
            setManualSaving(true);
            try {
              await persistDraftOrPost(data);
              router.push("/studio-7f3c9a/blogs");
            } finally {
              setManualSaving(false);
            }
          }}
        />
      </main>
    </div>
  );
}
