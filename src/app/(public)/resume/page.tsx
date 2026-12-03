import { getResume } from '../../../lib/serverApi';
import { pageMetadata } from '../../../lib/seo';
import { formatPeriod } from '../../../lib/formatPeriod';
import { ResumeView, type ResumeRow } from './ResumeView';
import type { ResumeItem } from '../../../types/resume';

export const revalidate = 60;

export const metadata = pageMetadata({
  title: 'Résumé | Biraj Buddhacharya',
  description: 'Experience, education, certifications and skills.',
  path: '/resume',
});

const toRow = (
  e: Pick<ResumeItem, 'title' | 'period' | 'organization' | 'body' | 'points'>,
): ResumeRow => ({
  title: e.title,
  meta: [e.organization, formatPeriod(e.period)].filter(Boolean).join(' · '),
  body: e.body ?? '',
  points: e.points ?? [],
});

export default async function ResumePage() {
  const resume = await getResume();

  const blocks = [
    { label: 'Experience', rows: (resume?.experiences ?? []).map(toRow) },
    { label: 'Education', rows: (resume?.education ?? []).map(toRow) },
    { label: 'Certifications', rows: (resume?.certifications ?? []).map(toRow) },
    {
      label: 'Skills',
      rows: (resume?.skills ?? []).map((s) => ({ title: s.title, meta: '', body: s.body ?? '' })),
    },
  ].filter((b) => b.rows.length > 0);

  return <ResumeView blocks={blocks} />;
}
