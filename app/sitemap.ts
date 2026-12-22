import type { MetadataRoute } from "next";
import { articles } from "@/lib/articles";
import { getEtkinlikler } from "@/lib/etkinlikler";
import { getNotionBlogPosts } from "@/lib/notion";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://sezginildes.com";
  const pages = ["", "/hakkimda", "/hizmetler", "/psikolojik-danismanlik", "/kariyer-danismanligi", "/egitimler", "/blog", "/iletisim", "/gizlilik"];

  // Yalnızca Notion'da "Yayında" işaretli yazılar gelir; taslaklar sitemap'e girmez.
  const notionPosts = await getNotionBlogPosts();
  const etkinlikler = await getEtkinlikler();
  const staticOnly = articles.filter((article) => !notionPosts.some((post) => post.slug === article.slug));

  return [
    ...pages.map((path) => ({ url: `${base}${path}`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: path === "" ? 1 : path === "/psikolojik-danismanlik" || path === "/kariyer-danismanligi" ? 0.9 : path === "/gizlilik" ? 0.3 : 0.7 })),
    ...notionPosts.map((post) => ({ url: `${base}/blog/${post.slug}`, lastModified: post.lastEdited ? new Date(post.lastEdited) : new Date(), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...(etkinlikler.length > 0 ? [{ url: `${base}/etkinlikler`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.7 }] : []),
    ...etkinlikler.map((item) => ({ url: `${base}/etkinlikler/${item.slug}`, lastModified: item.lastEdited ? new Date(item.lastEdited) : new Date(), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...staticOnly.map((article) => ({ url: `${base}/blog/${article.slug}`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
