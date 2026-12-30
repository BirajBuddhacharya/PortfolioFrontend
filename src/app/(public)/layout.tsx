import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { MouseGlow } from '../../components/MouseGlow';
import { MotionShell, PageStage } from '../../components/motion/MotionShell';
import { ScrollProgressBar } from '../../components/motion/ScrollProgressBar';
import { getProfile, getContactLinks } from '../../lib/serverApi';

export const revalidate = 60;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [profile, contactLinks] = await Promise.all([getProfile(), getContactLinks()]);

  return (
    <MotionShell>
      <ScrollProgressBar />
      <MouseGlow />
      <Navbar profile={profile} />
      <PageStage>
        {children}
        <Footer profile={profile} contactLinks={contactLinks} />
      </PageStage>
    </MotionShell>
  );
}
