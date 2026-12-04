import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLegalPage, getLegalPages, LEGAL_DEFAULTS } from "@/lib/legal";
import { LegalView } from "@/components/views/LegalView";

export function generateStaticParams() {
  return LEGAL_DEFAULTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/legal/[slug]">): Promise<Metadata> {
  const slug = (await params).slug;
  const page = await getLegalPage(slug);
  return { title: page?.title ?? "Legal", alternates: { canonical: `/legal/${slug}` } };
}

export default async function LegalPage({ params }: PageProps<"/legal/[slug]">) {
  const [page, all] = await Promise.all([getLegalPage((await params).slug), getLegalPages()]);
  if (!page) notFound();
  return (
    <div className="px-6 py-12 md:px-12 md:py-20">
      <LegalView page={page} all={all} />
    </div>
  );
}
