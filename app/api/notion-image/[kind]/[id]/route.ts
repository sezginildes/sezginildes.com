import { NextResponse } from "next/server";
import { resolveNotionImage } from "@/lib/notion";

// Notion'a yüklenen görsellerin imzalı bağlantıları yaklaşık bir saatte geçersiz olur ve
// HEAD isteklerine hep 403 döner. O bağlantıya yönlendirmek, geç gelen tarayıcı ve botlara
// (ör. Googlebot) 403 gösteriyordu. Bu yüzden görsel buradan, sitenin kendi adresinden sunulur.
// Taslak yazıların görselleri dönmez.

// Notion'da değişen veya yayından kaldırılan görsel CDN'de en fazla bir gün eski haliyle kalır.
const IMAGE_CACHE = "public, max-age=3600, s-maxage=86400";

function empty(status: number, cacheControl: string) {
  return new NextResponse(null, { status, headers: { "Cache-Control": cacheControl } });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ kind: string; id: string }> }
) {
  const { kind, id } = await params;

  if (kind !== "block" && kind !== "cover") {
    return new NextResponse(null, { status: 404 });
  }

  const image = await resolveNotionImage(kind, id);
  if (!image) return empty(404, "public, s-maxage=60");

  let source: Response;
  try {
    source = await fetch(image.url, { cache: "no-store" });
  } catch (error) {
    console.error("Notion görseli alınamadı:", kind, id, error);
    return empty(502, "no-store");
  }

  const type = source.headers.get("content-type") ?? "";
  if (!source.ok || !source.body || !type.startsWith("image/")) {
    console.error("Notion görseli alınamadı:", kind, id, source.status, type);
    // Beklenmez: Next'in fetch sarmalayıcısında cancel() hiç bitmeyebilir ve yanıtı kilitler.
    source.body?.cancel().catch(() => {});
    return empty(502, "no-store");
  }

  return new NextResponse(source.body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": IMAGE_CACHE,
      "X-Content-Type-Options": "nosniff",
      // SVG doğrudan açılırsa içindeki betikler sitenin adresinde çalışmasın.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
