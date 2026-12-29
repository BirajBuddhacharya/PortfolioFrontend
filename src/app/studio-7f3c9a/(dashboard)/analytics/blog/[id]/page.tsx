import { ContentAnalyticsDetailView } from '../../../../../../components/admin/ContentAnalyticsDetailView';

export default async function BlogAnalyticsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ContentAnalyticsDetailView type="blog" id={id} />;
}
