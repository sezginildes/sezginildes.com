import NotionRichText from "@/components/NotionRichText";
import type { NotionContentBlock } from "@/lib/notion";

export default function NotionBlockView({
  block,
}: {
  block: NotionContentBlock;
}) {
  const indent =
    block.depth && block.depth > 0
      ? {
          marginLeft: `${Math.min(
            block.depth,
            4
          ) * 20}px`,
        }
      : undefined;

  // GÖRSEL
  if (block.type === "image" && block.url) {
    return (
      <figure className="my-10">
        {/* Notion görselleri geçici imzalı URL kullandığı için
            burada Next Image yerine normal img kullanıyoruz. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={block.url}
          alt={
            block.caption ||
            "Blog yazısı görseli"
          }
          loading="lazy"
          className="h-auto w-full rounded-2xl border border-[#17324f]/10 object-cover shadow-sm"
        />

        {block.caption ? (
          <figcaption className="mt-3 text-center text-sm leading-6 text-slate-500">
            {block.caption}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  // AYRAÇ
  if (block.type === "divider") {
    return (
      <hr className="my-12 border-[#17324f]/10" />
    );
  }

  // ANA BAŞLIK
  if (block.type === "heading_1") {
    return (
      <h2 className="mt-14 text-4xl font-semibold leading-tight text-[#17324f]">
        <NotionRichText spans={block.rich} />
      </h2>
    );
  }

  // BAŞLIK
  if (block.type === "heading_2") {
    return (
      <h2 className="mt-12 text-3xl font-semibold leading-tight text-[#17324f]">
        <NotionRichText spans={block.rich} />
      </h2>
    );
  }

  // ALT BAŞLIK
  if (block.type === "heading_3") {
    return (
      <h3 className="mt-9 text-2xl font-semibold leading-tight text-[#17324f]">
        <NotionRichText spans={block.rich} />
      </h3>
    );
  }

  // MADDE İŞARETLİ LİSTE
  if (
    block.type === "bulleted_list_item"
  ) {
    return (
      <div
        className="flex gap-3 text-lg leading-8 text-slate-600"
        style={indent}
      >
        <span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b99155]" />
        <p><NotionRichText spans={block.rich} /></p>
      </div>
    );
  }

  // NUMARALI LİSTE
  if (
    block.type === "numbered_list_item"
  ) {
    return (
      <div
        className="flex gap-3 text-lg leading-8 text-slate-600"
        style={indent}
      >
        <span className="font-semibold text-[#b99155]">
          →
        </span>
        <p><NotionRichText spans={block.rich} /></p>
      </div>
    );
  }

  // ALINTI
  if (block.type === "quote") {
    return (
      <blockquote className="my-8 border-l-2 border-[#b99155] pl-5 text-lg italic leading-8 text-slate-600">
        <NotionRichText spans={block.rich} />
      </blockquote>
    );
  }

  // KOD BLOĞU
  if (block.type === "code") {
    return (
      <pre className="my-8 overflow-x-auto whitespace-pre-wrap rounded-2xl bg-[#17324f] p-5 text-sm leading-7 text-white">
        <code>{block.text}</code>
      </pre>
    );
  }

  // CALLOUT
  if (block.type === "callout") {
    return (
      <div className="my-8 rounded-2xl bg-[#efece6] p-6 text-lg leading-8 text-slate-700">
        <NotionRichText spans={block.rich} />
      </div>
    );
  }

  // NORMAL PARAGRAF
  return (
    <p
      className="text-lg leading-8 text-slate-600"
      style={indent}
    >
      <NotionRichText spans={block.rich} />
    </p>
  );
}
