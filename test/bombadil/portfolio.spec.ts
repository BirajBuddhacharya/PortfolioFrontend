import { always, eventually, now } from "@antithesishq/bombadil";
import { isAction } from "@antithesishq/bombadil/actions";
import { extract } from "@antithesishq/bombadil/browser";
import { defaultActions } from "@antithesishq/bombadil/browser/defaults";

export {
  noHttpErrorCodes,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
} from "@antithesishq/bombadil/browser/defaults";

const BLOCKED_HREF_PREFIXES = ["/studio-7f3c9a", "/share/", "/playground", "/cv/download"];
const FOOTER_REQUIRED_PATHS = ["/about", "/projects", "/blog", "/resume", "/contact"];
const RESUME_REQUIRED_SECTIONS = ["Experience", "Education", "Certifications", "Skills"];

// Keep autonomous exploration on public pages and never submit the contact form.
export const publicActions = defaultActions.filter((action) => {
  if (!isAction(action, "Click") && !isAction(action, "DoubleClick")) {
    return true;
  }
  const fp = isAction(action, "Click")
    ? action.Click.fingerprint
    : action.DoubleClick.fingerprint;
  if (fp.href && BLOCKED_HREF_PREFIXES.some((prefix) => fp.href!.includes(prefix))) {
    return false;
  }
  if (fp.tag === "button" && fp.textContent && /send message/i.test(fp.textContent)) {
    return false;
  }
  return true;
});

function countUniqueHrefs(doc: Document, prefix: string): number {
  const hrefs = new Set<string>();
  for (const el of Array.from(doc.querySelectorAll(`a[href^="${prefix}"]`))) {
    const href = el.getAttribute("href");
    if (href && href !== prefix) hrefs.add(href.split(/[?#]/)[0]);
  }
  return hrefs.size;
}

function sectionByHeading(doc: Document, text: string): Element | null {
  for (const section of Array.from(doc.querySelectorAll("section"))) {
    const h2 = section.querySelector("h2");
    if (h2?.textContent?.trim() === text) return section;
  }
  return null;
}

const pathname = extract((state) => state.window.location.pathname || "/");
const title = extract((state) => state.document.title || "");
const h1Text = extract((state) => state.document.querySelector("h1")?.textContent?.trim() ?? "");

const hasNavHome = extract((state) => state.document.querySelector('nav a[href="/"]') !== null);
const footerComplete = extract((state) => {
  const footer = state.document.querySelector("footer");
  if (!footer) return false;
  return FOOTER_REQUIRED_PATHS.every((p) => footer.querySelector(`a[href="${p}"]`) !== null);
});

const hasOverflow = extract(
  (state) =>
    state.document.documentElement.scrollWidth > state.document.documentElement.clientWidth,
);
const imagesMissingAlt = extract(
  (state) =>
    Array.from(state.document.querySelectorAll("img")).filter((img) => !img.hasAttribute("alt"))
      .length,
);

const projectLinkCount = extract((state) => countUniqueHrefs(state.document, "/projects/"));
const blogLinkCount = extract((state) => countUniqueHrefs(state.document, "/blog/"));

const homeSkillCount = extract((state) => {
  const section = sectionByHeading(state.document, "The toolkit");
  return section ? section.querySelectorAll("li").length : 0;
});

const homeExperienceCount = extract((state) => {
  const section = sectionByHeading(state.document, "Where I've worked");
  return section ? section.querySelectorAll("li").length : 0;
});

const isUnfilteredProjects = extract((state) => {
  if (state.window.location.pathname !== "/projects") return false;
  const tabs = Array.from(state.document.querySelectorAll('[role="tab"]'));
  return tabs.some(
    (tab) =>
      tab.textContent?.trim() === "All" && tab.getAttribute("aria-selected") === "true",
  );
});

const hasResumeSections = extract((state) => {
  const headings = new Set(
    Array.from(state.document.querySelectorAll("h2")).map((h) => h.textContent?.trim() ?? ""),
  );
  return RESUME_REQUIRED_SECTIONS.every((name) => headings.has(name));
});

const unexpectedConsoleErrors = extract((state) =>
  state.console
    .filter((entry) => entry.level === "error")
    .map((entry) => JSON.stringify(entry.args))
    .filter(
      (msg) =>
        // Known non-app errors: report-only CSP directive in next.config.ts:29,
        // cross-origin prod API CORS from 127.0.0.1, and client/adblock analytics blocks.
        !msg.includes("upgrade-insecure-requests") &&
        !msg.includes("ERR_BLOCKED_BY_CLIENT") &&
        !msg.includes("ERR_INTERNET_DISCONNECTED") &&
        !msg.includes("has been blocked by CORS policy"),
    ),
);

export const noUnexpectedConsoleErrors = always(
  () => unexpectedConsoleErrors.current.length === 0,
);

export const hasPageTitle = always(() =>
  eventually(() => title.current.trim().length > 0).within(5, "seconds"),
);
export const hasPrimaryHeading = always(() =>
  eventually(() => h1Text.current.trim().length > 0).within(5, "seconds"),
);
export const hasPrimaryNavbar = always(() =>
  eventually(() => hasNavHome.current).within(5, "seconds"),
);
export const hasFooterNavigation = always(() =>
  eventually(() => footerComplete.current).within(5, "seconds"),
);
export const noHorizontalOverflow = always(() => !hasOverflow.current);
export const allImagesHaveAlt = always(() => imagesMissingAlt.current === 0);

// Use bounded eventual invariants for route-scoped checks so transient SPA back/forward frames
// do not trigger false positives while still failing if content stays missing.
export const homeRendersAtLeastThreeProjects = always(() =>
  now(() => pathname.current === "/").implies(
    eventually(() => pathname.current !== "/" || projectLinkCount.current >= 3).within(
      5,
      "seconds",
    ),
  ),
);
export const homeRendersAtLeastThreeBlogs = always(() =>
  now(() => pathname.current === "/").implies(
    eventually(() => pathname.current !== "/" || blogLinkCount.current >= 3).within(5, "seconds"),
  ),
);
export const homeRendersAtLeastThreeSkills = always(() =>
  now(() => pathname.current === "/").implies(
    eventually(() => pathname.current !== "/" || homeSkillCount.current >= 3).within(5, "seconds"),
  ),
);
export const homeRendersExperience = always(() =>
  now(() => pathname.current === "/").implies(
    eventually(() => pathname.current !== "/" || homeExperienceCount.current >= 1).within(
      5,
      "seconds",
    ),
  ),
);

export const projectsDirectoryRendersAtLeastThree = always(() =>
  now(() => isUnfilteredProjects.current).implies(
    eventually(() => !isUnfilteredProjects.current || projectLinkCount.current >= 3).within(
      5,
      "seconds",
    ),
  ),
);
export const blogIndexRendersAtLeastThree = always(() =>
  now(() => pathname.current === "/blog").implies(
    eventually(() => pathname.current !== "/blog" || blogLinkCount.current >= 3).within(
      5,
      "seconds",
    ),
  ),
);
export const resumeHasCoreSections = always(() =>
  now(() => pathname.current === "/resume").implies(
    eventually(() => pathname.current !== "/resume" || hasResumeSections.current).within(
      5,
      "seconds",
    ),
  ),
);
