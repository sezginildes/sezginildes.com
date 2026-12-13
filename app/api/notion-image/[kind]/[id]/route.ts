import { NextResponse } from "next/server";
import { resolveNotionImage } from "@/lib/notion";

// Notion'a yüklenen görsellerin imzalı bağlantıları yaklaşık bir saatte geçersiz olur.
// Sayfalar bu kalıcı adresi kullanır; burası her istekte (CDN önbelleği dışında)
// Notion'dan güncel bağlantıyı alıp oraya yönlendirir. Taslak yazıların görselleri dönmez.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ kind: string; id: string }> }
) {
  const { kind, id } = await params;

  if (kind !== "block" && kind !== "cover") {
    return new NextResponse(null, { status: 404 });
  }

  const image = await resolveNotionImage(kind, id);

  if (!image) {
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "public, s-maxage=60" },
    });
  }

  // CDN, yönlendirmeyi bağlantının süresi dolmadan en az 5 dakika önce bırakır.
  let maxAge = 1800;
  if (image.expiresAt) {
    const secondsLeft = Math.floor((Date.parse(image.expiresAt) - Date.now()) / 1000) - 300;
    if (Number.isFinite(secondsLeft)) maxAge = Math.max(0, Math.min(maxAge, secondsLeft));
  }

  const response = NextResponse.redirect(image.url, 307);
  response.headers.set(
    "Cache-Control",
    maxAge > 0 ? `public, max-age=0, s-maxage=${maxAge}` : "no-store"
  );

  return response;
}
