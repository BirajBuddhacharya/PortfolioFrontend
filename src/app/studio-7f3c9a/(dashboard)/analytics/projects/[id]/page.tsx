import { Suspense } from 'react';
import { AnalyticsSkeleton } from '../../../../../../components/admin/analyticsSkeleton';
import { ContentAnalyticsDetailView } from '../../../../../../components/admin/ContentAnalyticsDetailView';

export default async function ProjectAnalyticsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <div className="max-w-[1280px]">
          <AnalyticsSkeleton stats={6} charts={1} lists={2} />
        </div>
      }
    >
      <ContentAnalyticsDetailView type="project" id={id} />
    </Suspense>
  );
}
