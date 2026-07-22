import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "📏 Body Measurement AI",
  description: "AI-powered body measurement scanner using computer vision and pose detection",
  applicationName: "Body Measurement Tailor",
  authors: [{ name: "Body Measure Tailor" }],
  keywords: "body measurement, AI, pose detection, tailoring, computer vision",
  openGraph: {
    title: "Body Measurement AI Scanner",
    description: "Get accurate body measurements from photos using AI",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Body Measurement" />
        <meta name="theme-color" content="#667eea" />
      </head>
      <body>{children}</body>
    </html>
  );
}