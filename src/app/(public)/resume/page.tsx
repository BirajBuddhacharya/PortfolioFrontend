import { getResume } from '../../../lib/serverApi';
import { pageMetadata } from '../../../lib/seo';
import { formatPeriod } from '../../../lib/formatPeriod';
import { ResumeView, type ResumeBlock, type ResumeRow } from './ResumeView';
import type { ResumeItem } from '../../../types/resume';

export const revalidate = 60;

export const metadata = pageMetadata({
  title: 'Résumé | Biraj Buddhacharya',
  description: 'Experience, education, certifications and skills.',
  path: '/resume',
});

const toRow = (
  e: Pick<ResumeItem, 'id' | 'title' | 'period' | 'organization' | 'location' | 'body' | 'points'>,
): ResumeRow => ({
  id: e.id,
  title: e.title,
  organization: e.organization ?? '',
  period: formatPeriod(e.period),
  location: e.location ?? '',
  body: e.body ?? '',
  points: e.points ?? [],
});

export default async function ResumePage() {
  const resume = await getResume();

  const blocks: ResumeBlock[] = [
    {
      section: 'EXPERIENCE' as const,
      label: 'Experience',
      rows: (resume?.experiences ?? []).map(toRow),
    },
    {
      section: 'EDUCATION' as const,
      label: 'Education',
      rows: (resume?.education ?? []).map(toRow),
    },
    {
      section: 'CERTIFICATION' as const,
      label: 'Certifications',
      rows: (resume?.certifications ?? []).map(toRow),
    },
    {
      section: 'SKILL' as const,
      label: 'Skills',
      rows: (resume?.skills ?? []).map((s) => ({
        id: s.id,
        title: s.title,
        organization: '',
        period: '',
        location: '',
        body: s.body ?? '',
        points: s.points ?? [],
      })),
    },
  ].filter((b) => b.rows.length > 0);

  return <ResumeView blocks={blocks} />;
}
