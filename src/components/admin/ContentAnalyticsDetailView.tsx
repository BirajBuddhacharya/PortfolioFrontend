'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { apiErrorMessage } from '../../lib/apiClient';
import { useContentAnalyticsDetail } from '../../services/analyticsService';
import type { ContentAnalyticsType } from '../../types/analytics';
import {
  AnalyticsError,
  ChartCard,
  CHART_COLORS,
  DataTable,
  formatCount,
  formatDuration,
  formatPercent,
  LineChartPanel,
  RankedList,
  StatCard,
} from './analyticsCharts';
import { AnalyticsSkeleton } from './analyticsSkeleton';
import {
  AnalyticsTimeFilter,
  useAnalyticsRange,
} from './AnalyticsTimeFilter';
import { BORDER, heading, MUTED, TEXT, mono } from './adminUi';

const META: Record<
  ContentAnalyticsType,
  { tab: string; backLabel: string; noun: string }
> = {
  blog: { tab: 'blog', backLabel: 'Back to blog analytics', noun: 'blog post' },
  project: {
    tab: 'projects',
    backLabel: 'Back to project analytics',
    noun: 'project',
  },
};

function formatTimestamp(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ContentAnalyticsDetailView({
  type,
  id,
}: {
  type: ContentAnalyticsType;
  id: string;
}) {
  const filter = useAnalyticsRange();
  const { data, isLoading, error } = useContentAnalyticsDetail(
    type,
    id,
    filter.range,
  );
  const meta = META[type];

  return (
    <div className="max-w-[1280px] flex flex-col gap-5">
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-4"
        style={{ borderColor: BORDER }}
      >
        <div className="min-w-0 flex flex-col gap-2">
          <Link
            href={`/studio-7f3c9a/analytics?activeTab=${meta.tab}${filter.rangeQuery ? `&${filter.rangeQuery}` : ''}`}
            className="inline-flex items-center gap-1.5 text-[12px] text-[var(--subtle)] hover:text-[var(--accent-coral)] transition-colors w-fit"
            style={{ fontFamily: mono }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{meta.backLabel}</span>
          </Link>
          <h1
            className="truncate text-[24px] font-semibold leading-tight"
            style={{ fontFamily: heading, color: TEXT }}
          >
            {data?.item.title ?? `Loading ${meta.noun}…`}
          </h1>
          {data?.item.slug && (
            <div
              className="text-[11.5px]"
              style={{ fontFamily: mono, color: MUTED }}
            >
              /{type === 'blog' ? 'blog' : 'projects'}/{data.item.slug}
            </div>
          )}
        </div>

        <AnalyticsTimeFilter
          preset={filter.preset}
          onPresetChange={filter.setPreset}
          customStart={filter.customStart}
          customEnd={filter.customEnd}
          onCustomStartChange={filter.setCustomStart}
          onCustomEndChange={filter.setCustomEnd}
        />
      </div>

      {isLoading ? (
        <AnalyticsSkeleton stats={6} charts={1} lists={2} />
      ) : error || !data ? (
        <AnalyticsError message={apiErrorMessage(error)} />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Views"
              value={formatCount(data.summary.totalViews)}
              delta={null}
              series={data.timeseries.map((point) => point.views)}
              labels={data.timeseries.map((point) => point.label)}
              color={CHART_COLORS.accent}
              index={0}
            />
            <StatCard
              label="Unique IPs"
              value={formatCount(data.summary.uniqueIps)}
              delta={null}
              series={[]}
              color={CHART_COLORS.blue}
              index={1}
            />
            <StatCard
              label="GA Pageviews"
              value={formatCount(data.summary.gaPageviews)}
              delta={null}
              series={[]}
              color={CHART_COLORS.green}
              index={2}
            />
            <StatCard
              label="GA Users"
              value={formatCount(data.summary.gaUsers)}
              delta={null}
              series={[]}
              color={CHART_COLORS.purple}
              index={3}
            />
            <StatCard
              label="Avg engagement"
              value={formatDuration(data.summary.avgEngagementTime)}
              delta={null}
              series={[]}
              color={CHART_COLORS.amber}
              index={4}
            />
            <StatCard
              label="Engagement rate"
              value={formatPercent(data.summary.engagementRate)}
              delta={null}
              series={[]}
              color={CHART_COLORS.teal}
              index={5}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <ChartCard title="Views over time" className="lg:col-span-2">
              <LineChartPanel
                data={data.timeseries.map((point) => ({
                  label: point.label,
                  views: point.views,
                }))}
                lines={[
                  {
                    key: 'views',
                    name: 'Views',
                    color: CHART_COLORS.accent,
                  },
                ]}
              />
            </ChartCard>

            <ChartCard title="Locations">
              <RankedList
                items={data.countries.map((entry) => ({
                  label: entry.country,
                  value: entry.views,
                }))}
                color={CHART_COLORS.blue}
              />
            </ChartCard>
          </div>

          <ChartCard title="Recent viewer IPs">
            <DataTable
              columns={[
                { key: 'ipAddress', label: 'IP address' },
                { key: 'location', label: 'Location' },
                { key: 'userAgent', label: 'User agent' },
                { key: 'createdAt', label: 'Viewed at', align: 'right' },
              ]}
              rows={data.recentViews.map((view) => ({
                ipAddress: (
                  <span style={{ fontFamily: mono }}>{view.ipAddress}</span>
                ),
                location: view.location ?? 'Unknown',
                userAgent: (
                  <span
                    className="block max-w-[360px] truncate"
                    title={view.userAgent ?? undefined}
                  >
                    {view.userAgent ?? 'Unknown'}
                  </span>
                ),
                createdAt: formatTimestamp(view.createdAt),
              }))}
              emptyLabel="No recorded views for this period"
            />
          </ChartCard>
        </div>
      )}
    </div>
  );
}
