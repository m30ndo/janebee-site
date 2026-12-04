import type { MetadataRoute } from "next";
import { abs, getSitemapData } from "@/lib/seo";

/** sitemap.xml — public pages, works, journal posts and shop items (members-only content stays out). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { works, posts, products } = await getSitemapData();
  const pages: MetadataRoute.Sitemap = [
    { url: abs("/"), changeFrequency: "weekly", priority: 1 },
    { url: abs("/shop"), changeFrequency: "weekly", priority: 0.9 },
    { url: abs("/gallery"), changeFrequency: "weekly", priority: 0.8 },
    { url: abs("/about"), changeFrequency: "monthly", priority: 0.8 },
    { url: abs("/journal"), changeFrequency: "weekly", priority: 0.7 },
    { url: abs("/the-hive"), changeFrequency: "monthly", priority: 0.6 },
    { url: abs("/contact"), changeFrequency: "yearly", priority: 0.5 },
  ];
  return [
    ...pages,
    ...works.map((w) => ({ url: abs(`/work/${w.slug}`), changeFrequency: "monthly" as const, priority: 0.8, ...(w.image ? { images: [w.image] } : {}) })),
    ...products.map((p) => ({ url: abs(`/shop/${p.slug}`), changeFrequency: "weekly" as const, priority: 0.7, ...(p.image ? { images: [p.image] } : {}) })),
    ...posts.map((p) => ({ url: abs(`/journal/${p.slug}`), lastModified: p.date, changeFrequency: "monthly" as const, priority: 0.6, ...(p.image ? { images: [p.image] } : {}) })),
  ];
}
