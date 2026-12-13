import type { Metadata } from "next";

type PageSeo = {
  title: string;
  description: string;
  path: string;
  ogType?: "website" | "article";
  /** Paylaşım görseli. Verilmezse sitenin genel görseli kullanılır. */
  image?: string;
  publishedTime?: string;
};

export function pageMetadata({ title, description, path, ogType = "website", image, publishedTime }: PageSeo): Metadata {
  const fullTitle = `${title} | Sezgin İldeş`;
  const images = image
    ? [{ url: image, alt: fullTitle }]
    : [{ url: "/opengraph-image", width: 1200, height: 630, alt: fullTitle }];

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: ogType,
      locale: "tr_TR",
      siteName: "Sezgin İldeş",
      url: path,
      title: fullTitle,
      description,
      images,
      ...(ogType === "article" && publishedTime ? { publishedTime } : {}),
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: images.map((item) => item.url) },
  };
}
