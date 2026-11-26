import type { Metadata } from "next";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://birajbuddhacharya.com.np";
export const SITE_NAME = "Biraj Buddhacharya";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/OGImage.png`;

/** Collapses markdown/prose down to a clean meta-description sentence. */
export function toDescription(
  input: string | null | undefined,
  max = 160,
): string {
  if (!input) return "";
  const flat = input
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`>#-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/** Builds per-page metadata with canonical URL and OG/Twitter cards filled in.
 *  Images are omitted here — opengraph-image.tsx route files handle them per-page. */
export function pageMetadata({
  title,
  description,
  image,
  path,
  type = "website",
  publishedTime,
  tags,
}: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  type?: "website" | "article";
  publishedTime?: string | null;
  tags?: string[];
}): Metadata {
  const url = `${SITE_URL}${path}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      images: [
        image
          ? {
              url: image,
              alt: title,
            }
          : {
              url: DEFAULT_OG_IMAGE,
              width: 1024,
              height: 680,
              alt: title,
            },
      ],
      siteName: SITE_NAME,
      type,
      ...(publishedTime ? { publishedTime } : {}),
      ...(tags?.length ? { tags } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image ? image : DEFAULT_OG_IMAGE],
    },
  };
}
