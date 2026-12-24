import { cache } from "react";
import {
  formatDate,
  getBlocks,
  notionRequest,
  plainText,
  type NotionContentBlock,
  type NotionPage,
} from "@/lib/notion";
import { SITE_HOSTS } from "@/lib/site";

// Notion'daki "Sınıf Rehberlik Etkinlikleri" veritabanı (gizli bilgi değildir).
const dataSourceId =
  process.env.NOTION_ACTIVITY_DATA_SOURCE_ID || "43e91e46-ad47-8149-a517-000b054d2a95";

export type Etkinlik = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  outcome: string;
  topic: string;
  level: string;
  minutes?: number;
  worksheet?: string;
  guide?: string;
  cover?: string;
  isoDate?: string;
  lastEdited?: string;
};

export type EtkinlikDetay = Etkinlik & { blocks: NotionContentBlock[] };

const publishedFilter = { property: "Yayında", checkbox: { equals: true } };

function mapEtkinlik(page: NotionPage): Etkinlik | null {
  const properties = page.properties ?? {};

  const text = (name: string) =>
    plainText((properties[name] as { rich_text?: unknown })?.rich_text).trim();

  // Sitenin kendi dosyaları göreli adrese çevrilir; böylece önizlemede de açılır.
  const link = (name: string) => {
    const url = (properties[name] as { url?: string | null })?.url?.trim();
    if (!url) return undefined;
    const origin = SITE_HOSTS.map((host) => `https://${host}`).find((item) => url.startsWith(`${item}/`));
    if (origin) return url.slice(origin.length);
    return url.startsWith("https://") ? url : undefined;
  };

  const title = plainText((properties["Başlık"] as { title?: unknown })?.title).trim();
  const slug = text("Slug");
  if (!title || !slug) return null;

  return {
    id: page.id,
    slug,
    title,
    summary: text("Özet"),
    outcome: text("Kazanım"),
    topic: (properties["Konu"] as { select?: { name?: string } | null })?.select?.name ?? "Etkinlik",
    level: text("Düzey"),
    minutes: (properties["Süre (dk)"] as { number?: number | null })?.number ?? undefined,
    worksheet: link("Öğrenci Kağıdı"),
    guide: link("Öğretmen Yönergesi"),
    cover: link("Kapak"),
    isoDate: formatDate((properties["Yayın Tarihi"] as { date?: unknown })?.date).iso,
    lastEdited: page.last_edited_time,
  };
}

/** Notion'da "Yayında" işaretli etkinlikler. Taslaklar dönmez. */
export const getEtkinlikler = cache(async (): Promise<Etkinlik[]> => {
  const data = await notionRequest(`/data_sources/${dataSourceId}/query`, {
    method: "POST",
    body: JSON.stringify({
      page_size: 100,
      filter: publishedFilter,
      sorts: [{ property: "Yayın Tarihi", direction: "descending" }],
    }),
  });

  return ((data?.results ?? []) as NotionPage[])
    .map(mapEtkinlik)
    .filter((item): item is Etkinlik => Boolean(item));
});

/** Tek bir yayındaki etkinlik ve Notion sayfasındaki açıklaması. */
export const getEtkinlik = cache(async (slug: string): Promise<EtkinlikDetay | undefined> => {
  const item = (await getEtkinlikler()).find((entry) => entry.slug === slug);
  return item ? { ...item, blocks: await getBlocks(item.id) } : undefined;
});
