import type { Etkinlik } from "@/lib/etkinlikler";

export default function EtkinlikDosyalari({ item }: { item: Etkinlik }) {
  const base = "rounded-full px-5 py-3 text-sm font-semibold transition active:scale-[0.97]";

  return (
    <div className="flex flex-wrap gap-3">
      {item.worksheet ? (
        <a href={item.worksheet} target="_blank" rel="noreferrer" aria-label={`${item.title}: öğrenci kağıdı (PDF)`} className={`${base} bg-[#17324f] text-white hover:bg-[#10283f]`}>
          Öğrenci kağıdı (PDF)
        </a>
      ) : null}
      {item.guide ? (
        <a href={item.guide} target="_blank" rel="noreferrer" aria-label={`${item.title}: öğretmen yönergesi (PDF)`} className={`${base} border border-[#17324f]/25 text-[#17324f] hover:border-[#17324f]`}>
          Öğretmen yönergesi (PDF)
        </a>
      ) : null}
    </div>
  );
}
