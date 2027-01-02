import { getBlogs, getProfile, getProjects, getResume } from '../../lib/serverApi';
import { SITE_NAME, SITE_URL, toDescription } from '../../lib/seo';

export const revalidate = 3600;

export async function GET() {
  const [profile, resume, projects, posts] = await Promise.all([
    getProfile(),
    getResume(),
    getProjects(),
    getBlogs(),
  ]);

  const name = profile?.name || SITE_NAME;
  const headline = profile?.headline || 'ML Engineer & Full-stack Developer';
  const summary =
    toDescription(profile?.heroDescription || profile?.paragraphs?.[0], 260) ||
    'Machine learning engineer and full-stack developer building RAG chatbots, recommendation engines, analytics systems, and usable interfaces.';

  const lines: string[] = [
    `# ${name}`,
    '',
    `> ${headline}. ${summary}`,
    '',
    '## Core Pages',
    '',
    `- [Home](${SITE_URL}/): Overview, featured projects, experience, and skills.`,
    `- [About](${SITE_URL}/about): Background, education, and facts.`,
    `- [Projects](${SITE_URL}/projects): Shipped client work and machine learning systems.`,
    `- [Blog](${SITE_URL}/blog): Technical essays on ML, systems, and postmortems.`,
    `- [Résumé](${SITE_URL}/resume): Work experience, education, certifications, and skills.`,
    `- [Contact](${SITE_URL}/contact): Inquiries and links.`,
  ];

  if (projects.length > 0) {
    lines.push('', '## Projects', '');
    for (const p of projects) {
      if (!p.slug) continue;
      const desc = toDescription(p.summary || p.blurb || p.content, 160);
      lines.push(`- [${p.title}](${SITE_URL}/projects/${p.slug})${desc ? `: ${desc}` : ''}`);
    }
  }

  if (posts.length > 0) {
    lines.push('', '## Writing', '');
    for (const post of posts) {
      if (!post.slug) continue;
      const desc = toDescription(post.excerpt || post.content, 160);
      lines.push(`- [${post.title}](${SITE_URL}/blog/${post.slug})${desc ? `: ${desc}` : ''}`);
    }
  }

  const skills = resume?.skills ?? [];
  if (skills.length > 0) {
    lines.push('', '## Skills', '');
    for (const s of skills) {
      if (!s.body) continue;
      lines.push(`- **${s.title}**: ${s.body}`);
    }
  }

  lines.push('');

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
