import type { MetadataRoute } from "next";
import { articles } from "@/lib/articles";
import { getEtkinlikler } from "@/lib/etkinlikler";
import { getNotionBlogPosts } from "@/lib/notion";
import { SITE_URL } from "@/lib/site";

// Vercel bu dosyayı derlemedeki haliyle sabit sunuyordu (5 dakikalık yenileme işlemiyordu).
// Her istekte üretilir; Notion'da yeni yayınlanan içerik dağıtım beklemeden haritaya girer.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;
  const pages = ["", "/hakkimda", "/hizmetler", "/psikolojik-danismanlik", "/kariyer-danismanligi", "/egitimler", "/blog", "/iletisim", "/gizlilik"];

  // Yalnızca Notion'da "Yayında" işaretli yazılar gelir; taslaklar sitemap'e girmez.
  const notionPosts = await getNotionBlogPosts();
  const etkinlikler = await getEtkinlikler();
  const staticOnly = articles.filter((article) => !notionPosts.some((post) => post.slug === article.slug));

  return [
    ...pages.map((path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const, priority: path === "" ? 1 : path === "/psikolojik-danismanlik" || path === "/kariyer-danismanligi" ? 0.9 : path === "/gizlilik" ? 0.3 : 0.7 })),
    ...notionPosts.map((post) => ({ url: `${base}/blog/${post.slug}`, lastModified: post.lastEdited, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...(etkinlikler.length > 0 ? [{ url: `${base}/etkinlikler`, changeFrequency: "monthly" as const, priority: 0.7 }] : []),
    ...etkinlikler.map((item) => ({ url: `${base}/etkinlikler/${item.slug}`, lastModified: item.lastEdited, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...staticOnly.map((article) => ({ url: `${base}/blog/${article.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
