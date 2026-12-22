import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import EtkinlikDosyalari from "@/components/EtkinlikDosyalari";
import NewsletterForm from "@/components/NewsletterForm";
import PageShell from "@/components/PageShell";
import SectionHeading from "@/components/SectionHeading";
import { getEtkinlikler } from "@/lib/etkinlikler";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: "Sınıf Rehberlik Etkinlikleri",
  description: "Lise sınıf rehberlik saatleri için öğrenci çalışma kağıtları ve öğretmen uygulama yönergeleri. Ücretsiz PDF.",
  path: "/etkinlikler",
});

export default async function EtkinliklerPage() {
  const items = await getEtkinlikler();

  // Notion'da yayında etkinlik yoksa sayfa görünmez.
  if (items.length === 0) notFound();

  return (
    <PageShell>
      <section className="shell py-20 sm:py-28">
        <SectionHeading
          as="h1"
          eyebrow="REHBER ÖĞRETMENLER İÇİN"
          title="Sınıf rehberlik etkinlikleri"
          intro="Her etkinlikte iki dosya var: çift yüz basılan öğrenci kağıdı ve sınıf öğretmeninin adım adım izleyebileceği yönerge. PDR eğitimi olmayan öğretmenler de uygulayabilsin diye yazıldı."
        />

        <div className="mt-14 space-y-6">
          {items.map((item) => (
            <article key={item.id} className="grid gap-8 rounded-3xl border border-[#17324f]/10 p-6 sm:p-8 md:grid-cols-[13rem_1fr] md:items-center">
              {item.cover ? (
                <Link href={`/etkinlikler/${item.slug}`} tabIndex={-1} aria-hidden="true" className="mx-auto block w-full max-w-52">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.cover} alt="" width={910} height={1287} loading="lazy" className="h-auto w-full rounded-lg border border-[#17324f]/15 shadow-sm" />
                </Link>
              ) : null}
              <div className={item.cover ? "" : "md:col-span-2"}>
                <p className="text-xs font-bold tracking-[.15em] text-[#b99155]">
                  {[item.topic.toLocaleUpperCase("tr-TR"), item.minutes ? `${item.minutes} DK` : "", item.level.toLocaleUpperCase("tr-TR")].filter(Boolean).join(" · ")}
                </p>
                <h2 className="mt-3 text-2xl font-semibold leading-tight text-[#17324f] sm:text-3xl">
                  <Link href={`/etkinlikler/${item.slug}`} className="hover:underline">{item.title}</Link>
                </h2>
                <p className="mt-4 max-w-2xl leading-7 text-slate-600">{item.summary}</p>
                {item.outcome ? (
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600"><strong className="text-[#17324f]">Kazanım:</strong> {item.outcome}</p>
                ) : null}
                <div className="mt-6"><EtkinlikDosyalari item={item} /></div>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-10 max-w-2xl text-sm leading-6 text-slate-500">
          Dosyaları kaynak göstererek, ticari olmayan amaçla kullanabilir ve çoğaltabilirsiniz.
        </p>
      </section>

      <NewsletterForm title="Yeni etkinlik çıkınca haber alın." text="Yeni sınıf etkinlikleri, yazılar ve eğitim duyuruları e-posta adresinize gelsin. Dilediğiniz an listeden ayrılabilirsiniz." />
    </PageShell>
  );
}
