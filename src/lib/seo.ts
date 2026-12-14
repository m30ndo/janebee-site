import "server-only";
import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient, imageUrl } from "@/lib/supabase/public";
import { CONTACT, SOCIALS } from "@/lib/contact";
import type { Painting } from "@/lib/painting";

/** Search & sharing helpers: canonical URLs, Open Graph, sitemap data and JSON-LD. */

export const SITE_URL = "https://www.janebee.co.uk";
export const SITE_NAME = "Jane Bee";
export const DEFAULT_OG_IMAGE = "/og-default.png";
export const abs = (path: string) => new URL(path, SITE_URL).toString();
/** Image URL made absolute (site images are stored as "/art/…"); null stays null. */
export const absImg = (src: string | null | undefined) => (src ? abs(src) : null);

const offline = !process.env.NEXT_PUBLIC_SUPABASE_URL;

/** Works still named "placeholder-…" are stand-ins: keep them out of search until they're real. */
export const isPlaceholderSlug = (slug: string) => /^placeholder/i.test(slug);

/** Trim text to a search-snippet length on a word boundary. */
export function snippet(text: string | null | undefined, max = 155): string | undefined {
  const t = (text ?? "").replace(/[#*_>`\[\]]/g, "").replace(/\s+/g, " ").trim();
  if (!t) return undefined;
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

/** Page metadata with canonical + Open Graph + Twitter filled in consistently. */
export function pageMeta(o: {
  path: string; title: string; description?: string; image?: string | null; type?: "website" | "article";
  noindex?: boolean; absoluteTitle?: boolean;
}): Metadata {
  const ogTitle = o.absoluteTitle ? o.title : `${o.title} · ${SITE_NAME}`;
  const img = o.image ?? DEFAULT_OG_IMAGE;
  const images = [{ url: img, alt: o.title }];
  return {
    title: o.absoluteTitle ? { absolute: o.title } : o.title,
    description: o.description,
    alternates: { canonical: o.path },
    openGraph: {
      type: o.type ?? "website", siteName: SITE_NAME, locale: "en_GB", url: o.path,
      title: ogTitle, description: o.description, images,
    },
    twitter: { card: "summary_large_image", title: ogTitle, description: o.description, images: [img] },
    ...(o.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** "Oil on canvas, 60 × 80 cm, 2026" */
export function workSpec(p: Pick<Painting, "medium" | "widthCm" | "heightCm" | "year">): string {
  return [p.medium, p.widthCm && p.heightCm ? `${p.widthCm} × ${p.heightCm} cm` : null, p.year].filter(Boolean).join(", ");
}

/* ------------------------------------------------------------ public data (no cookies, cacheable) */

const isPublicNow = (from: string | null) => !!from && Date.parse(from) <= Date.now();

export type PublicPost = { slug: string; title: string; excerpt: string | null; body: string | null; cover: string | null; publicFrom: string };
export type PublicProduct = { slug: string; name: string; description: string | null; image: string | null; prices: number[]; inStock: boolean };

export async function getPublicPost(slug: string): Promise<PublicPost | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("journal");
  if (offline) return null;
  const { data } = await publicClient().from("posts").select("slug, title, excerpt, body, cover_path, public_from").eq("slug", slug).maybeSingle();
  if (!data || !isPublicNow(data.public_from)) return null;
  return { slug: data.slug, title: data.title, excerpt: data.excerpt, body: data.body, cover: imageUrl(data.cover_path), publicFrom: data.public_from! };
}

export async function getPublicProduct(slug: string): Promise<PublicProduct | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("shop");
  if (offline) return null;
  const { data } = await publicClient()
    .from("products").select("slug, name, description, image_path, public_from, product_variants(price_pence, stock)")
    .eq("slug", slug).eq("active", true).maybeSingle();
  if (!data || !isPublicNow(data.public_from)) return null;
  const v = (data.product_variants ?? []) as { price_pence: number; stock: number | null }[];
  return {
    slug: data.slug, name: data.name, description: data.description, image: imageUrl(data.image_path),
    prices: v.map((x) => x.price_pence), inStock: v.some((x) => x.stock === null || x.stock > 0),
  };
}

/** Everything public, for sitemap.xml. */
export async function getSitemapData() {
  "use cache";
  cacheLife("hours");
  cacheTag("gallery", "journal", "shop");
  if (offline) return { works: [], posts: [], products: [] };
  const db = publicClient();
  const [works, posts, products] = await Promise.all([
    db.from("paintings").select("slug, image_path, title"),
    db.from("posts").select("slug, public_from, cover_path"),
    db.from("products").select("slug, public_from, image_path").eq("active", true),
  ]);
  return {
    works: (works.data ?? []).filter((w) => !isPlaceholderSlug(w.slug)).map((w) => ({ slug: w.slug, image: absImg(imageUrl(w.image_path)) })),
    posts: (posts.data ?? []).filter((p) => isPublicNow(p.public_from)).map((p) => ({ slug: p.slug, date: p.public_from as string, image: absImg(imageUrl(p.cover_path)) })),
    products: (products.data ?? []).filter((p) => isPublicNow(p.public_from)).map((p) => ({ slug: p.slug, image: absImg(imageUrl(p.image_path)) })),
  };
}

/* ------------------------------------------------------------ JSON-LD */

const PERSON_ID = `${SITE_URL}/#jane`;

export function personLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person", "@id": PERSON_ID, name: "Jane Bee", alternateName: ["Janey Bee", "janeybee.art"],
        jobTitle: "Artist", url: SITE_URL, image: abs("/icons/icon-512.png"),
        sameAs: SOCIALS.map((s) => s.href),
        ...(CONTACT.location ? { homeLocation: { "@type": "Place", name: CONTACT.location } } : {}),
        ...(CONTACT.email ? { email: `mailto:${CONTACT.email}` } : {}),
      },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, inLanguage: "en-GB", publisher: { "@id": PERSON_ID } },
    ],
  };
}

export function artworkLd(p: Painting) {
  const url = abs(`/work/${p.slug}`);
  const forSale = p.status === "available" && p.pricePence;
  return {
    "@context": "https://schema.org",
    "@type": ["VisualArtwork", ...(forSale ? ["Product"] : [])],
    "@id": url, url, name: p.title,
    description: snippet(p.glimpse ?? p.story, 300),
    image: absImg(p.image) ?? undefined,
    creator: { "@id": PERSON_ID, "@type": "Person", name: "Jane Bee" },
    artform: p.kind === "photo" ? "Photograph" : p.kind === "box_art" ? "Box art" : p.kind === "framed" ? "Framed artwork" : p.kind === "object_art" ? "Object art" : "Painting",
    artMedium: p.medium ?? undefined,
    dateCreated: p.year ? String(p.year) : undefined,
    ...(p.widthCm ? { width: { "@type": "Distance", name: `${p.widthCm} cm` } } : {}),
    ...(p.heightCm ? { height: { "@type": "Distance", name: `${p.heightCm} cm` } } : {}),
    artEdition: "1",
    ...(forSale
      ? {
          brand: { "@type": "Brand", name: "Jane Bee" },
          offers: {
            "@type": "Offer", url, priceCurrency: "GBP", price: (p.pricePence! / 100).toFixed(2),
            availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition",
            seller: { "@id": PERSON_ID },
          },
        }
      : {}),
  };
}

export function productLd(p: PublicProduct) {
  const url = abs(`/shop/${p.slug}`);
  const low = p.prices.length ? Math.min(...p.prices) / 100 : null;
  const high = p.prices.length ? Math.max(...p.prices) / 100 : null;
  return {
    "@context": "https://schema.org",
    "@type": "Product", "@id": url, url, name: p.name,
    description: snippet(p.description, 300), image: absImg(p.image) ?? undefined,
    brand: { "@type": "Brand", name: "Jane Bee" },
    ...(low !== null
      ? {
          offers: {
            "@type": "AggregateOffer", priceCurrency: "GBP", lowPrice: low.toFixed(2), highPrice: high!.toFixed(2), offerCount: p.prices.length,
            availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        }
      : {}),
  };
}

export function articleLd(p: PublicPost) {
  const url = abs(`/journal/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting", "@id": url, url, mainEntityOfPage: url, headline: p.title,
    description: snippet(p.excerpt ?? p.body, 300), image: absImg(p.cover) ?? undefined,
    datePublished: p.publicFrom, author: { "@id": PERSON_ID, "@type": "Person", name: "Jane Bee" }, inLanguage: "en-GB",
  };
}

/** <script type="application/ld+json"> body, safe against "</script>" in content. */
export const ldJson = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
