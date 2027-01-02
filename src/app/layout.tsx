import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "../../components/components/ui/sonner";
import { QueryProvider } from "../providers/QueryProvider";
import { ThemeProvider } from "../providers/ThemeProvider";
import { getProfile, getContactLinks } from "../lib/serverApi";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "../lib/seo";
import "./globals.css";

const spaceGrotesk = localFont({
  src: "./fonts/space-grotesk-latin.woff2",
  variable: "--font-space-grotesk",
  weight: "400 700",
  style: "normal",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin.woff2",
  variable: "--font-jetbrains-mono",
  weight: "400 600",
  style: "normal",
  display: "swap",
});

const sora = localFont({
  src: "./fonts/sora-latin.woff2",
  variable: "--font-sora",
  weight: "300 500",
  style: "normal",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Biraj Buddhacharya | ML Engineer & Full-stack Developer",
  description:
    "Machine learning engineer and full-stack developer building RAG chatbots, recommendation engines, analytics systems, and the interfaces that make them usable.",
  keywords:
    "Biraj Buddhacharya, ML Engineer, Full-stack Developer, Machine Learning, FastAPI, React, PyTorch, LangChain, Portfolio",
  authors: [{ name: "Biraj Buddhacharya" }],
  robots: "index, follow",
  metadataBase: new URL(SITE_URL),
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
    url: SITE_URL,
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
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: profile?.name || SITE_NAME,
        url: SITE_URL,
        sameAs: contactLinks
          .filter((l) => l.label.toLowerCase() !== "email")
          .map((l) => l.href),
        jobTitle: profile?.headline || "ML Engineer & Full-stack Developer",
        image: profile?.avatarImage || `${SITE_URL}/img/logo.png`,
        description:
          profile?.paragraphs?.[0] ||
          "Machine learning engineer and full-stack developer based in Kathmandu, Nepal.",
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        publisher: { "@id": `${SITE_URL}/#person` },
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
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
      </body>
    </html>
  );
}
