import type { Metadata, Viewport } from "next";
import { dmSans, fraunces, soulHand } from "./fonts";
import "./globals.css";
import { BrushButtons } from "@/components/BrushButtons";
import { FontStyles } from "@/components/FontStyles";

export const metadata: Metadata = {
  title: { default: "Jane Bee — Artist | Original Paintings & Prints", template: "%s · Jane Bee" },
  description: "Original oil paintings and prints by UK artist Jane Bee. Raw, honest, playful and slightly naughty — every piece holds a memory. Shop originals and prints online.",
  applicationName: "Jane Bee",
  authors: [{ name: "Jane Bee", url: "https://www.janebee.co.uk" }],
  creator: "Jane Bee",
  openGraph: { type: "website", siteName: "Jane Bee", locale: "en_GB", images: [{ url: "/og-default.png", width: 1200, height: 630, alt: "Jane Bee" }] },
  twitter: { card: "summary_large_image", images: ["/og-default.png"] },
  metadataBase: new URL("https://www.janebee.co.uk"),
  // Indexable on production only; preview deployments stay out of search engines.
  robots: process.env.VERCEL_ENV === "production" ? { index: true, follow: true } : { index: false, follow: false },
  icons: { apple: "/icons/apple-touch-icon.png?v=2" },
};

export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${dmSans.variable} ${fraunces.variable} ${soulHand.variable} h-full`}>
      <body className="min-h-full">
        <FontStyles />
        {children}
        <BrushButtons />
      </body>
    </html>
  );
}
