import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProfile, getSharedBlog } from "../../../../lib/serverApi";
import { SITE_NAME, SITE_URL, toDescription } from "../../../../lib/seo";
import { PostView } from "../../blog/[slug]/PostView";

export const dynamic = "force-dynamic";

const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const post = await getSharedBlog(token);

  if (!post) {
    return {
      title: "Shared post not found",
      robots: { index: false, follow: false },
    };
  }

  const title = `${post.title} | ${SITE_NAME}`;
  const description =
    toDescription(post.excerpt || post.content) ||
    "Private shared post — accessible only by direct link.";
  const url = `${SITE_URL}/share/${token}`;
  const coverImage = post.coverImage?.trim();
  const tags = post.tags.map((tag) => tag.name);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      images: coverImage ? [{ url: coverImage, alt: title }] : [],
      siteName: SITE_NAME,
      type: "article",
      ...(post.publishedAt ? { publishedTime: post.publishedAt } : {}),
      ...(tags.length ? { tags } : {}),
    },
    twitter: {
      card: coverImage ? "summary_large_image" : "summary",
      title,
      description,
      images: coverImage ? [coverImage] : [],
    },
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
  };
}

export default async function SharedPostPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [post, profile] = await Promise.all([
    getSharedBlog(token),
    getProfile(),
  ]);

  if (!post) notFound();

  const view = {
    id: post.id,
    slug: post.slug,
    title: post.title,
    content: post.content,
    coverImage: post.coverImage,
    tags: post.tags,
    date: formatDate(post.publishedAt ?? post.createdAt),
    readTime: `${post.readTime} min`,
    author: profile
      ? {
          name: profile.name,
          bio: profile.headline,
          avatarImage: profile.avatarImage,
        }
      : { name: SITE_NAME, bio: null, avatarImage: null },
  };

  return <PostView post={view} privateShare />;
}
