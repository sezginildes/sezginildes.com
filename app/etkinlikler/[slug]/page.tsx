import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import EtkinlikDosyalari from "@/components/EtkinlikDosyalari";
import NewsletterForm from "@/components/NewsletterForm";
import NotionBlockView from "@/components/NotionBlockView";
import PageShell from "@/components/PageShell";
import { getEtkinlik } from "@/lib/etkinlikler";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getEtkinlik(slug);
  if (!item) return {};

  return pageMetadata({
    title: `${item.title}: sınıf rehberlik etkinliği`,
    description: item.summary,
    path: `/etkinlikler/${item.slug}`,
    ogType: "article",
    publishedTime: item.isoDate,
  });
}

export default async function EtkinlikPage({ params }: Props) {
  const { slug } = await params;
  const item = await getEtkinlik(slug);
  if (!item) notFound();

  const facts = [
    ["Kazanım", item.outcome],
    ["Süre", item.minutes ? `${item.minutes} dakika` : ""],
    ["Düzey", item.level],
  ].filter(([, value]) => value);

  return (
    <PageShell>
      <article className="shell py-16 sm:py-24">
        <Link href="/etkinlikler" className="text-sm font-semibold text-[#17324f]">← Tüm etkinlikler</Link>

        <div className="mt-10 grid gap-12 lg:grid-cols-[1.25fr_.75fr] lg:items-start">
          <div>
            <p className="eyebrow">{item.topic}</p>
            <h1 className="display mt-4 text-5xl leading-[1.02] sm:text-6xl">{item.title}</h1>
            <p className="mt-6 max-w-2xl text-xl leading-9 text-slate-600">{item.summary}</p>

            <dl className="mt-8 grid max-w-2xl gap-3 border-y border-[#17324f]/10 py-6">
              {facts.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[6rem_1fr] gap-3 leading-7">
                  <dt className="font-semibold text-[#17324f]">{label}</dt>
                  <dd className="text-slate-600">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8"><EtkinlikDosyalari item={item} /></div>

            <div className="mt-14 max-w-2xl space-y-5">
              {item.blocks.map((block) => <NotionBlockView key={block.id} block={block} />)}
            </div>

            <p className="mt-12 max-w-2xl text-sm leading-6 text-slate-500">
              Dosyaları kaynak göstererek, ticari olmayan amaçla kullanabilir ve çoğaltabilirsiniz.
            </p>
          </div>

          {item.cover ? (
            <div className="order-first mx-auto w-full max-w-64 lg:sticky lg:top-28 lg:order-none lg:max-w-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.cover} alt={`${item.title} öğrenci kağıdının ön yüzü`} width={910} height={1287} className="h-auto w-full rounded-xl border border-[#17324f]/15 shadow-sm" />
            </div>
          ) : null}
        </div>
      </article>

      <NewsletterForm title="Yeni etkinlik çıkınca haber alın." text="Yeni sınıf etkinlikleri, yazılar ve eğitim duyuruları e-posta adresinize gelsin. Dilediğiniz an listeden ayrılabilirsiniz." />
    </PageShell>
  );
}
