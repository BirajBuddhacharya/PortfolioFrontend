import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono, Sora } from "next/font/google";
import { Toaster } from "../../components/components/ui/sonner";
import { QueryProvider } from "../providers/QueryProvider";
import { ThemeProvider } from "../providers/ThemeProvider";
import { getProfile, getContactLinks } from "../lib/serverApi";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "../lib/seo";
import "./globals.css";
import { GoogleTagManager } from "@next/third-parties/google";
import { Env } from "src/utils/Env";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

export const metadata: Metadata = {
  title: "Biraj Buddhacharya | ML Engineer & Full-stack Developer",
  description:
    "Machine learning engineer and full-stack developer building RAG chatbots, recommendation engines, analytics systems, and the interfaces that make them usable.",
  keywords:
    "Biraj Buddhacharya, ML Engineer, Full-stack Developer, Machine Learning, FastAPI, React, PyTorch, LangChain, Portfolio",
  authors: [{ name: "Biraj Buddhacharya" }],
  robots: "index, follow",
  metadataBase: new URL("https://birajbuddhacharya.com.np"),
  openGraph: {
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1024,
        height: 680,
        alt: SITE_NAME,
      },
    ],
    title: "Biraj Buddhacharya | ML Engineer & Full-stack Developer",
    description:
      "Machine learning engineer and full-stack developer building RAG chatbots, recommendation engines, and analytics systems.",
    url: "https://birajbuddhacharya.com.np",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [profile, contactLinks] = await Promise.all([
    getProfile(),
    getContactLinks(),
  ]);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile?.name || "Biraj Buddhacharya",
    url: SITE_URL,
    sameAs: contactLinks
      .filter((l) => l.label.toLowerCase() !== "email")
      .map((l) => l.href),
    jobTitle: profile?.headline || "ML Engineer & Full-stack Developer",
    image: profile?.avatarImage || `${SITE_URL}/img/logo.png`,
    description:
      profile?.paragraphs?.[0] ||
      "Machine learning engineer and full-stack developer based in Kathmandu, Nepal.",
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(!location.pathname.startsWith('/studio-7f3c9a')&&matchMedia('(prefers-reduced-motion: no-preference)').matches&&!localStorage.getItem('portfolio:preloaded')){localStorage.setItem('portfolio:preloaded','1');document.documentElement.dataset.preloading='1'}}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} ${sora.variable}`}
      >
        <ThemeProvider>
          <QueryProvider>
            {children}
            <Toaster />
          </QueryProvider>
        </ThemeProvider>
        <GoogleTagManager gtmId={Env.GOOGLE_ANALYTICS_ID} />
      </body>
    </html>
  );
}
