"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PostForm } from "../../../../components/admin/PostForm";
import { useCreatePost, useUpdatePost } from "../../../../services/adminService";
import type { BlogPost, CreateBlogPostPayload } from "../../../../types/blog";
import {
  BLOG_NEW_DRAFT_ID_KEY,
  readLocalDraft,
  removeLocalDraft,
  writeLocalDraft,
} from "../../../../lib/draftStorage";

export default function NewPostPage() {
  const { mutateAsync: createPost } = useCreatePost();
  const { mutateAsync: updatePost } = useUpdatePost();
  const [manualSaving, setManualSaving] = useState(false);
  const [savedPost, setSavedPost] = useState<BlogPost | undefined>(undefined);

  const draftIdRef = useRef<string | null>(null);
  const createPromiseRef = useRef<Promise<BlogPost> | null>(null);

  useEffect(() => {
    const savedId = readLocalDraft<string>(BLOG_NEW_DRAFT_ID_KEY);
    if (typeof savedId === "string" && savedId) {
      draftIdRef.current = savedId;
    }
  }, []);

  const persistDraftOrPost = useCallback(
    async (data: CreateBlogPostPayload) => {
      if (draftIdRef.current) {
        try {
          return await updatePost({ id: draftIdRef.current, ...data });
        } catch (err) {
          const status = (err as { response?: { status?: number } })?.response?.status;
          if (status !== 404) throw err;
          draftIdRef.current = null;
          removeLocalDraft(BLOG_NEW_DRAFT_ID_KEY);
        }
      }
      if (createPromiseRef.current) {
        const created = await createPromiseRef.current;
        return updatePost({ id: created.id, ...data });
      }
      const promise = createPost(data).then((created) => {
        draftIdRef.current = created.id;
        writeLocalDraft(BLOG_NEW_DRAFT_ID_KEY, created.id);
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
          post={savedPost}
          saving={manualSaving}
          onAutoSave={persistDraftOrPost}
          onSave={async (data) => {
            setManualSaving(true);
            try {
              const saved = await persistDraftOrPost(data);
              removeLocalDraft(BLOG_NEW_DRAFT_ID_KEY);
              setSavedPost(saved);
              if (typeof window !== "undefined" && saved.slug) {
                window.history.replaceState(null, "", `/studio-7f3c9a/blogs/${saved.slug}/edit`);
              }
              toast.success("Saved");
            } finally {
              setManualSaving(false);
            }
          }}
        />
      </main>
    </div>
  );
}
