import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { MotionShell, PageStage } from '../../components/motion/MotionShell';
import { getProfile, getContactLinks, getProjects, getBlogs } from '../../lib/serverApi';
import { GoogleTagManager } from '@next/third-parties/google';
import { Env } from 'src/utils/Env';
import { MicrosoftClarity } from '../../components/analytics/MicrosoftClarity';
import { ProjectStatus } from 'src/services/common/enum/ProjectStatus';

export const revalidate = 60;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [profile, contactLinks, projects, posts] = await Promise.all([
    getProfile(),
    getContactLinks(),
    getProjects(),
    getBlogs(),
  ]);

  const extraPrefetchRoutes = [
    ...projects
      .filter((p) => p.status === ProjectStatus.ACTIVE && p.slug)
      .map((p) => `/projects/${p.slug}`),
    ...posts
      .slice(0, 6)
      .filter((p) => Boolean(p.slug))
      .map((p) => `/blog/${p.slug}`),
  ];

  return (
    <>
      <MotionShell extraPrefetchRoutes={extraPrefetchRoutes}>
        <Navbar profile={profile} />
        <PageStage>
          {children}
          <Footer profile={profile} contactLinks={contactLinks} />
        </PageStage>
      </MotionShell>
      {process.env.NODE_ENV === 'production' && Boolean(Env.GOOGLE_ANALYTICS_ID) && (
        <GoogleTagManager gtmId={Env.GOOGLE_ANALYTICS_ID} />
      )}
      <MicrosoftClarity />
    </>
  );
}
