import type { ReactNode } from "react";
import type { RichTextSpan } from "@/lib/notion";

const SITE_HOSTS = ["sezginildes.com", "www.sezginildes.com"];

// Notion içi sayfa bağlantıları ("/3a39...") sitede karşılığı olmadığı için düz metin kalır.
function resolveHref(href?: string) {
  if (!href) return null;
  if (/^\/[0-9a-f]{32}/i.test(href) || href.includes("notion.so/")) return null;
  if (href.startsWith("/") || href.startsWith("#")) return { href, external: false };

  try {
    const url = new URL(href);
    if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) return null;
    const internal = SITE_HOSTS.includes(url.hostname);
    return { href: internal ? `${url.pathname}${url.search}${url.hash}` : href, external: !internal };
  } catch {
    return null;
  }
}

export default function NotionRichText({ spans }: { spans: RichTextSpan[] }) {
  return (
    <>
      {spans.map((span, index) => {
        let node: ReactNode = span.text;

        if (span.code) {
          node = <code className="rounded bg-[#efece6] px-1.5 py-0.5 text-[0.9em] text-[#17324f]">{node}</code>;
        }
        if (span.bold) node = <strong className="font-semibold text-[#17324f]">{node}</strong>;
        if (span.italic) node = <em>{node}</em>;
        if (span.underline) node = <span className="underline">{node}</span>;
        if (span.strikethrough) node = <s>{node}</s>;

        const link = resolveHref(span.href);
        if (link) {
          node = (
            <a
              href={link.href}
              className="font-medium text-[#17324f] underline decoration-[#b99155] underline-offset-4 hover:text-[#b99155]"
              {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {node}
            </a>
          );
        }

        return <span key={index}>{node}</span>;
      })}
    </>
  );
}
