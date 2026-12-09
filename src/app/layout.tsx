import type { Metadata, Viewport } from "next";
import { Inter, Unbounded } from "next/font/google";

import Background from "../components/ui/Background";
import Cursor from "../components/ui/Cursor";
import SmoothScroll from "../components/ui/SmoothScroll";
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
  metadataBase: new URL("https://portfolio-anndeviant.pages.dev"),
  title: "Annas Sovianto | Software Engineer and AI Builder",
  authors: [{ name: "Annas Sovianto" }],
  creator: "Annas Sovianto",
  publisher: "Annas Sovianto",
  description:
    "Annas Portfolio, focused on software engineering, data science, machine learning, and modern web experiences.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Annas Sovianto | Software Engineer and AI Builder",
    description:
      "Annas Portfolio, focused on software engineering, data science, machine learning, and modern web experiences.",
    url: "https://portfolio-anndeviant.pages.dev/",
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
