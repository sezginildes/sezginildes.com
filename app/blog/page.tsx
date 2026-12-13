import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import SectionHeading from "@/components/SectionHeading";
import { articles } from "@/lib/articles";
import { getNotionBlogPosts } from "@/lib/notion";

export const metadata: Metadata = pageMetadata({
  title: "Blog",
  description: "Psikolojik danışmanlık, kariyer ve öğrenme üzerine yazılar.",
  path: "/blog",
});

type ListPost = { slug: string; title: string; category: string; excerpt: string; date: string; cover?: string };

export default async function BlogPage() {
  const notionPosts = await getNotionBlogPosts();
  const posts: ListPost[] = [
    ...notionPosts,
    ...articles.filter((article) => !notionPosts.some((post) => post.slug === article.slug)),
  ];
  return (
    <PageShell>
      <section className="shell py-20 sm:py-28">
        <SectionHeading as="h1" eyebrow="YAZILAR" title="Düşünmek, yön bulmanın bir parçası." intro="Psikolojik danışmanlık, kariyer gelişimi ve öğrenme üzerine notlar." />
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((article) => (
            <Link key={article.slug} href={`/blog/${article.slug}`} className="flex min-h-80 flex-col overflow-hidden rounded-3xl border border-[#17324f]/10 transition duration-200 ease-out hover:-translate-y-0.5 hover:border-[#b99155] hover:shadow-md hover:shadow-[#17324f]/5">
              {article.cover ? (
                // Notion görselleri değişken adresli olduğu için normal img kullanılıyor.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={article.cover} alt="" loading="lazy" className="aspect-[16/9] w-full border-b border-[#17324f]/10 object-cover" />
              ) : null}
              <div className="flex flex-1 flex-col p-7">
                <p className="text-xs font-bold tracking-[.15em] text-[#b99155]">{article.category.toLocaleUpperCase("tr-TR")} · {article.date}</p>
                <h2 className={`${article.cover ? "mt-4" : "mt-auto"} text-2xl font-semibold leading-tight text-[#17324f]`}>{article.title}</h2>
                <p className="mt-4 leading-7 text-slate-600">{article.excerpt}</p>
                <p className={`${article.cover ? "mt-auto pt-6" : "mt-6"} text-sm font-semibold text-[#17324f]`}>Yazıyı oku →</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
