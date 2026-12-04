import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProductForViewer } from "@/lib/data";
import { ProductView } from "@/components/views/ProductView";
import { getPublicProduct, ldJson, pageMeta, productLd, snippet } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">): Promise<Metadata> {
  const slug = (await params).slug;
  const p = await getPublicProduct(slug);
  // members-first items stay out of search until they go public
  if (!p) return { title: "Shop", robots: { index: false, follow: true } };
  return pageMeta({
    path: `/shop/${slug}`,
    title: p.name,
    description: snippet(p.description) ?? `${p.name} by artist Jane Bee. Tracked UK delivery.`,
    image: p.image,
  });
}

async function Product({ params }: { params: PageProps<"/shop/[slug]">["params"] }) {
  const slug = (await params).slug;
  const [p, pub] = await Promise.all([getProductForViewer(slug), getPublicProduct(slug)]);
  if (!p) notFound();
  return (
    <>
      {pub && <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(productLd(pub))} />}
      <ProductView p={p} />
    </>
  );
}

export default function ProductPage({ params }: PageProps<"/shop/[slug]">) {
  return (
    <div className="px-6 py-10 md:px-12 md:py-16">
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <Product params={params} />
      </Suspense>
    </div>
  );
}
