import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getBlogsByTagSlug,
  getProjectsByTagSlug,
  getTagBySlug,
} from "../../../../lib/serverApi";
import { pageMetadata } from "../../../../lib/seo";
import { TagView } from "./TagView";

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
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTagBySlug(slug);
  if (!tag) return { title: "Tag not found" };

  return pageMetadata({
    title: `${tag.name} | Biraj Buddhacharya`,
    description: `Projects and essays tagged with ${tag.name}.`,
    path: `/tags/${tag.slug}`,
  });
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [tag, projects, rawPosts] = await Promise.all([
    getTagBySlug(slug),
    getProjectsByTagSlug(slug),
    getBlogsByTagSlug(slug),
  ]);

  if (!tag) notFound();

  const posts = rawPosts.map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    coverImage: p.coverImage,
    tags: p.tags,
    date: formatDate(p.publishedAt ?? p.createdAt),
    readTime: `${p.readTime} min`,
  }));

  return <TagView tag={tag} projects={projects} posts={posts} />;
}
