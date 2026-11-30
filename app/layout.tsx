import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Bungee, Bungee_Shade, Galada, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import ScrollProgress from "@/components/ScrollProgress";
import Loader from "@/components/Loader";
import Cursor from "@/components/Cursor";
import RickshawScroll from "@/components/RickshawScroll";
import AmbientBackground from "@/components/AmbientBackground";
import { profile, socials } from "@/lib/data";
import { siteUrl } from "@/lib/site";

const body = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

// Sign-painter lettering for headings.
const sign = Bungee({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bungee",
  display: "swap",
});

// 3D-shaded sign face for the hero name.
const shade = Bungee_Shade({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bungee-shade",
  display: "swap",
});

// Bangla display script for the painted Bangla lines.
const bangla = Galada({
  subsets: ["bengali", "latin"],
  weight: "400",
  variable: "--font-galada",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500"],
  display: "swap",
});

const description = `${profile.roles.join(", ")} in ${profile.location}. ${profile.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${profile.name} — ${profile.roles[0]} & ${profile.roles[1]}`,
    template: `%s · ${profile.name}`,
  },
  description,
  applicationName: profile.name,
  authors: [{ name: profile.name, url: siteUrl }],
  keywords: [
    profile.name,
    "machine learning",
    "computer vision",
    "full-stack developer",
    "backend developer",
    "Dhaka",
    "portfolio",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: profile.name,
    description,
    type: "profile",
    url: "/",
    siteName: profile.name,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: profile.name,
    description,
  },
  robots: { index: true, follow: true },
};

/** schema.org Person — helps search engines show name, role and profiles. */
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  url: siteUrl,
  image: `${siteUrl}${profile.avatar}`,
  jobTitle: profile.roles[0],
  description: profile.tagline,
  address: { "@type": "PostalAddress", addressLocality: "Dhaka", addressCountry: "BD" },
  alumniOf: { "@type": "CollegeOrUniversity", name: profile.university },
  sameAs: socials.filter((s) => s.href.startsWith("http")).map((s) => s.href),
};

export const viewport: Viewport = {
  themeColor: "#f4ead3",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${body.variable} ${sign.variable} ${shade.variable} ${bangla.variable} ${mono.variable} bg-void text-ink font-body antialiased selection:bg-yellow selection:text-ink`}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-md focus:bg-void focus:px-3 focus:py-2 focus:text-sm focus:text-ink focus:shadow-lg"
        >
          Skip to content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <AmbientBackground />
        <Cursor />
        <Loader />
        <ScrollProgress />
        <RickshawScroll />
        {children}
        <Analytics />
      </body>
    </html>
  );
}