import type { Metadata, Viewport } from "next";
import { Inter, Unbounded } from "next/font/google";

import Background from "../components/ui/Background";
import Cursor from "../components/ui/Cursor";
import SmoothScroll from "../components/ui/SmoothScroll";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "../lib/site";
import "lenis/dist/lenis.css";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-unbounded",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  authors: [{ name: "Annas Sovianto" }],
  creator: "Annas Sovianto",
  publisher: "Annas Sovianto",
  description: SITE_DESCRIPTION,
  keywords: [
    "Annas Sovianto",
    "Software Engineer",
    "AI Builder",
    "Data Science",
    "Machine Learning",
    "Full Stack Developer",
    "Portfolio",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: `${SITE_URL}/`,
    type: "website",
    siteName: "Annas Portfolio",
    images: [
      {
        url: "/assets/preview-img.png",
        width: 1200,
        height: 627,
        alt: "Annas Sovianto",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/assets/preview-img.png"],
  },
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
  },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#010713",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${unbounded.variable}`}
    >
      <body className="text-ink">
        <Background />
        <Cursor />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
