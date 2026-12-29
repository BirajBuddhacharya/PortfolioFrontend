import { ContentAnalyticsDetailView } from '../../../../../../components/admin/ContentAnalyticsDetailView';

export default async function ProjectAnalyticsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ContentAnalyticsDetailView type="project" id={id} />;
}
