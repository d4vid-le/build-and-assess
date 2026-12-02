import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://d4vid-le.github.io/build-and-assess"),
  title: "Build & Assess — Unit 1",
  description:
    "Unit 1, assembled the way we build: ground-up, phase by phase, inspected at every stage. A walkthrough by Build & Assess.",
  openGraph: {
    title: "Build & Assess — Unit 1",
    description:
      "Watch Unit 1 come together — ground-up, phase by phase, inspected at every stage.",
    images: ["/og.png"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f2f0ec",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
