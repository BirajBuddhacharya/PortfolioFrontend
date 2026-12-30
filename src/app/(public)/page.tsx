import { HeroSection } from "../../components/sections/home/HeroSection";
import { TickerSection } from "../../components/sections/home/TickerSection";
import { StatsSection } from "../../components/sections/home/StatsSection";
import { FeaturedProjectsSection } from "../../components/sections/home/FeaturedProjectsSection";
import { ExperienceSection } from "../../components/sections/home/ExperienceSection";
import { SkillsSection } from "../../components/sections/home/SkillsSection";
import { BlogPreviewSection } from "../../components/sections/home/BlogPreviewSection";
import { CTASection } from "../../components/sections/home/CTASection";
import {
  getProfile,
  getResume,
  getProjects,
  getBlogs,
} from "../../lib/serverApi";
import { pageMetadata } from "../../lib/seo";
import { ProjectStatus } from "src/services/common/enum/ProjectStatus";
import { formatPeriod } from "../../lib/formatPeriod";

export const revalidate = 60;

export const metadata = pageMetadata({
  title: "Biraj Buddhacharya | ML Engineer & Full-stack Developer",
  description:
    "Machine learning engineer and full-stack developer building RAG chatbots, recommendation engines, analytics systems, and the interfaces that make them usable.",
  path: "/",
});

export default async function HomePage() {
  const [profile, resume, projects, posts] = await Promise.all([
    getProfile(),
    getResume(),
    getProjects(),
    getBlogs(),
  ]);

  const liveProjects = projects.filter(
    (p) => p.status === ProjectStatus.ACTIVE,
  );

  const experience = (resume?.experiences ?? []).map((e) => ({
    period: formatPeriod(e.period),
    location: e.location ?? "",
    role: e.title,
    company: e.organization ?? "",
    points: e.points,
  }));

  const skills = (resume?.skills ?? []).map((s) => ({
    name: s.title,
    items: (s.body ?? "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  }));

  const blogPreview = posts.slice(0, 6).map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt ?? null,
    coverImage: p.coverImage ?? null,
    date: p.publishedAt
      ? new Date(p.publishedAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "",
    readTime: `${p.readTime} min`,
  }));

  return (
    <div
      style={{
        color: "var(--text)",
        minHeight: "100vh",
        position: "relative",
      }}
    >
      <main className="relative z-10">
        <HeroSection heroDescription={profile?.heroDescription} />
        <TickerSection items={profile?.ticker ?? []} />
        <StatsSection stats={profile?.stats ?? []} />
        <FeaturedProjectsSection
          projects={liveProjects}
          total={liveProjects.length}
        />
        <div data-tone="elevated">
          <ExperienceSection items={experience} />
          <SkillsSection groups={skills} />
          <BlogPreviewSection posts={blogPreview} />
          <CTASection />
        </div>
      </main>
    </div>
  );
}
