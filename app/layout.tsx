import type { Metadata } from "next";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  metadataBase: new URL("https://outthedoortrip.com"),
  title: "Out The Door Trip — Compare Every Way to Get There, by Price & Time",
  description:
    "Put in two addresses and compare every way to get there — airlines, Amtrak, buses, Uber vs. Lyft, rental cars, and your own car — each with its complete price and complete door-to-door time: ticket plus local transit fares, parking, and tolls.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Out The Door Trip",
    title: "Out The Door Trip — Compare Every Way to Get There, by Price & Time",
    description:
      "Every way there, every company, priced side by side — with the complete cost of the trip: ticket, transit to the terminal, parking, and tolls included.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Out The Door Trip — compare every way to get there, complete price and time",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Out The Door Trip — Compare Every Way to Get There, by Price & Time",
    description:
      "Every way there, every company, priced side by side — complete price and complete door-to-door time for each option.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="dark" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Manrope:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}<Analytics /></body>
    </html>
  );
}
