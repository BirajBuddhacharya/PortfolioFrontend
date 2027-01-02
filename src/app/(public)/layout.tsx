import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { MotionShell, PageStage } from '../../components/motion/MotionShell';
import { getProfile, getContactLinks } from '../../lib/serverApi';
import { GoogleTagManager } from '@next/third-parties/google';
import { Env } from 'src/utils/Env';
import { MicrosoftClarity } from '../../components/analytics/MicrosoftClarity';

export const revalidate = 60;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [profile, contactLinks] = await Promise.all([
    getProfile(),
    getContactLinks(),
  ]);

  return (
    <>
      <MotionShell>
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
