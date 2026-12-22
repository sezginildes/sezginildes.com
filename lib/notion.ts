import { cache } from "react";

const token = process.env.NOTION_API_TOKEN;
const blogDataSourceId = process.env.NOTION_BLOG_DATA_SOURCE_ID;

const NOTION_VERSION = "2026-03-11";
const REVALIDATE_SECONDS = 300;

type NotionBlock = {
  id: string;
  type: string;
  has_children?: boolean;
  parent?: { type?: string; page_id?: string; block_id?: string };
  [key: string]: unknown;
};

export type NotionPage = {
  id: string;
  last_edited_time?: string;
  parent?: {
    type?: string;
    data_source_id?: string;
    database_id?: string;
  };
  properties?: Record<string, unknown>;
};

type NotionFile = {
  type?: string;
  external?: { url?: string };
  file?: { url?: string; expiry_time?: string };
};

export type RichTextSpan = {
  text: string;
  href?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
};

export type NotionContentBlock = {
  id: string;
  type: string;
  text: string;
  rich: RichTextSpan[];
  url?: string;
  caption?: string;
  language?: string;
  depth?: number;
};

export type NotionPostMeta = {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  date: string;
  isoDate?: string;
  lastEdited?: string;
  cover?: string;
};

export type NotionBlogPost = NotionPostMeta & {
  blocks: NotionContentBlock[];
};

/* ---------- Yardımcılar ---------- */

const UUID_PATTERN =
  /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;

export function isNotionId(value: string) {
  return UUID_PATTERN.test(value);
}

function normalizeId(value?: string) {
  return (value ?? "").replace(/-/g, "").toLowerCase();
}

function richText(value: unknown): RichTextSpan[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!item || typeof item !== "object" || !("plain_text" in item)) {
      return [];
    }

    const entry = item as {
      plain_text?: string;
      href?: string | null;
      annotations?: Partial<Omit<RichTextSpan, "text" | "href">>;
    };

    const text = String(entry.plain_text ?? "");
    if (!text) return [];

    const annotations = entry.annotations ?? {};

    return [
      {
        text,
        href: entry.href ?? undefined,
        bold: Boolean(annotations.bold),
        italic: Boolean(annotations.italic),
        underline: Boolean(annotations.underline),
        strikethrough: Boolean(annotations.strikethrough),
        code: Boolean(annotations.code),
      },
    ];
  });
}

export function plainText(value: unknown) {
  return richText(value)
    .map((span) => span.text)
    .join("");
}

export async function notionRequest(
  path: string,
  init?: RequestInit & { fresh?: boolean }
) {
  if (!token) return null;

  const { fresh, ...rest } = init ?? {};

  const response = await fetch(`https://api.notion.com/v1${path}`, {
    ...rest,
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
      ...rest.headers,
    },
    // Görsel yönlendirmesi her seferinde taze imzalı bağlantı ister.
    ...(fresh
      ? { cache: "no-store" as const }
      : { next: { revalidate: REVALIDATE_SECONDS } }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("Notion API error:", response.status, path, error);
    return null;
  }

  return response.json();
}

export function formatDate(value: unknown) {
  if (!value || typeof value !== "object" || !("start" in value) || !value.start) {
    return { label: "", iso: undefined };
  }

  const iso = String(value.start);

  return {
    label: new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Europe/Istanbul",
    }).format(new Date(iso)),
    iso,
  };
}

/**
 * Notion'a yüklenen dosyaların bağlantıları yaklaşık bir saat sonra geçersiz olur.
 * Bu yüzden sayfaya kalıcı bir site adresi yazılır; o adres her istendiğinde
 * Notion'dan taze bağlantıyı alıp yönlendirir (bkz. app/api/notion-image).
 * Dışarıdan bağlanmış (external) görseller olduğu gibi kullanılır.
 */
function fileUrl(file: NotionFile | undefined, proxyPath: string) {
  if (!file) return undefined;
  if (file.type === "external") return file.external?.url;
  return proxyPath;
}

/* ---------- Bloklar ---------- */

function mapBlock(block: NotionBlock, depth = 0): NotionContentBlock | null {
  if (block.type === "image") {
    const image = block.image as (NotionFile & { caption?: unknown }) | undefined;
    const url = fileUrl(image, `/api/notion-image/block/${block.id}`);

    if (!url) return null;

    return {
      id: block.id,
      type: "image",
      text: "",
      rich: [],
      url,
      caption: plainText(image?.caption),
      depth,
    };
  }

  if (block.type === "divider") {
    return { id: block.id, type: "divider", text: "", rich: [], depth };
  }

  const content = block[block.type] as
    | { rich_text?: unknown; language?: string }
    | undefined;

  const rich = richText(content?.rich_text);
  const text = rich.map((span) => span.text).join("");

  if (!text) return null;

  return {
    id: block.id,
    type: block.type,
    text,
    rich,
    language: content?.language,
    depth,
  };
}

// 100 blok sınırını aşmak için sayfalı çeker
async function getRawChildren(parentId: string) {
  const results: NotionBlock[] = [];
  let cursor: string | null = null;

  do {
    const cursorPart = cursor ? `&start_cursor=${encodeURIComponent(cursor)}` : "";
    const data = await notionRequest(
      `/blocks/${parentId}/children?page_size=100${cursorPart}`
    );

    if (!data?.results) break;

    results.push(...(data.results as NotionBlock[]));
    cursor = data.has_more ? String(data.next_cursor ?? "") : null;
  } while (cursor);

  return results;
}

// Alt blokları da sırayla çeker
export async function getBlocks(parentId: string, depth = 0): Promise<NotionContentBlock[]> {
  const rawBlocks = await getRawChildren(parentId);
  const output: NotionContentBlock[] = [];

  for (const block of rawBlocks) {
    const mapped = mapBlock(block, depth);
    if (mapped) output.push(mapped);

    // Görselin altı yoktur; alt sayfa ve veritabanı içerikleri yazıya taşınmaz.
    if (
      block.has_children &&
      block.type !== "child_page" &&
      block.type !== "child_database"
    ) {
      output.push(...(await getBlocks(block.id, depth + 1)));
    }
  }

  return output;
}

/* ---------- Yazılar ---------- */

function mapPost(page: NotionPage): NotionPostMeta | null {
  const properties = page.properties ?? {};

  const title = plainText((properties.Başlık as { title?: unknown })?.title);
  const slug = plainText((properties.Slug as { rich_text?: unknown })?.rich_text).trim();

  if (!title || !slug) return null;

  const category = (properties.Kategori as { select?: { name?: string } | null })
    ?.select?.name;
  const date = formatDate((properties["Yayın Tarihi"] as { date?: unknown })?.date);
  const coverFile = (properties["Kapak Görseli"] as { files?: NotionFile[] })?.files?.[0];

  return {
    id: page.id,
    title,
    slug,
    category: category ?? "Yazılar",
    excerpt: plainText((properties.Özet as { rich_text?: unknown })?.rich_text),
    date: date.label,
    isoDate: date.iso,
    lastEdited: page.last_edited_time,
    cover: fileUrl(coverFile, `/api/notion-image/cover/${page.id}`),
  };
}

const publishedFilter = {
  property: "Yayında",
  checkbox: { equals: true },
};

/** Yayındaki yazıların yalnızca künye bilgileri (liste ve sitemap için). */
export async function getNotionBlogPosts(): Promise<NotionPostMeta[]> {
  if (!token || !blogDataSourceId) return [];

  const data = await notionRequest(`/data_sources/${blogDataSourceId}/query`, {
    method: "POST",
    body: JSON.stringify({
      page_size: 100,
      filter: publishedFilter,
      sorts: [{ property: "Yayın Tarihi", direction: "descending" }],
    }),
  });

  if (!data?.results) return [];

  return (data.results as NotionPage[])
    .map(mapPost)
    .filter((post): post is NotionPostMeta => Boolean(post));
}

/** Tek bir yayındaki yazı ve içeriği. Taslaklar burada da dönmez. */
export const getNotionBlogPost = cache(
  async (slug: string): Promise<NotionBlogPost | undefined> => {
    if (!token || !blogDataSourceId || !slug) return undefined;

    const data = await notionRequest(`/data_sources/${blogDataSourceId}/query`, {
      method: "POST",
      body: JSON.stringify({
        page_size: 1,
        filter: {
          and: [publishedFilter, { property: "Slug", rich_text: { equals: slug } }],
        },
      }),
    });

    const page = (data?.results as NotionPage[] | undefined)?.[0];
    const post = page ? mapPost(page) : null;

    if (!post || post.slug !== slug) return undefined;

    return { ...post, blocks: await getBlocks(post.id) };
  }
);

/* ---------- Görsel yönlendirmesi için ---------- */

function isPublishedBlogPage(page: NotionPage | null) {
  if (!page || !blogDataSourceId) return false;

  const parentMatches =
    normalizeId(page.parent?.data_source_id) === normalizeId(blogDataSourceId);
  const published = Boolean(
    (page.properties?.["Yayında"] as { checkbox?: boolean } | undefined)?.checkbox
  );

  return parentMatches && published;
}

async function getFreshPage(pageId: string) {
  return (await notionRequest(`/pages/${pageId}`, { fresh: true })) as NotionPage | null;
}

/**
 * Yayındaki bir yazının görselinin güncel Notion bağlantısını döndürür.
 * Görsel taslak bir yazıya aitse ya da blog veritabanında değilse hiçbir şey döndürmez.
 */
export async function resolveNotionImage(
  kind: "block" | "cover",
  id: string
): Promise<{ url: string; expiresAt?: string } | null> {
  if (!token || !isNotionId(id)) return null;

  if (kind === "cover") {
    const page = await getFreshPage(id);
    if (!isPublishedBlogPage(page)) return null;

    const file = (page?.properties?.["Kapak Görseli"] as { files?: NotionFile[] })
      ?.files?.[0];
    const url = file?.type === "external" ? file.external?.url : file?.file?.url;

    return url ? { url, expiresAt: file?.file?.expiry_time } : null;
  }

  const block = (await notionRequest(`/blocks/${id}`, { fresh: true })) as NotionBlock | null;
  if (!block || block.type !== "image") return null;

  // Görselin hangi sayfaya ait olduğunu bul (iç içe bloklar için en fazla 5 adım).
  let parent = block.parent;
  for (let step = 0; step < 5 && parent?.type === "block_id" && parent.block_id; step += 1) {
    const parentBlock = (await notionRequest(`/blocks/${parent.block_id}`, {
      fresh: true,
    })) as NotionBlock | null;
    parent = parentBlock?.parent;
  }

  if (parent?.type !== "page_id" || !parent.page_id) return null;
  if (!isPublishedBlogPage(await getFreshPage(parent.page_id))) return null;

  const image = block.image as NotionFile | undefined;
  const url = image?.type === "external" ? image.external?.url : image?.file?.url;

  return url ? { url, expiresAt: image?.file?.expiry_time } : null;
}
