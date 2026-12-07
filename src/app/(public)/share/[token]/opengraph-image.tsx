import { OG_SIZE, OG_CONTENT_TYPE, buildOgImage } from "../../../../lib/og";
import { getSharedBlog } from "../../../../lib/serverApi";
import { toDescription } from "../../../../lib/seo";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OgImage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const post = await getSharedBlog(token);
  return buildOgImage({
    label: "Private Share",
    title: post?.title ?? "Shared Post",
    description: toDescription(post?.excerpt || post?.content),
    tags: post?.tags.map((tag) => tag.name),
  });
}
