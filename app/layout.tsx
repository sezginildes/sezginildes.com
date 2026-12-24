import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Sezgin İldeş | İnsan Gelişimi", template: "%s | Sezgin İldeş" },
  description: "Psikolojik danışmanlık, kariyer danışmanlığı, kurumsal eğitimler ve seminerler.",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Sezgin İldeş",
    title: "Sezgin İldeş | İnsan Gelişimi",
    description: "İnsan gelişimi, doğru sorularla başlar.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Sezgin İldeş | İnsan Gelişimi" }],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="tr"><body>{children}</body></html>;
}
