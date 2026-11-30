/**
 * Extra photos for a painting or product (details, framed shots, in-room views).
 * The main image stays in `image_path`; these are stored in `extra_images`
 * (jsonb array) in the order they appear on the item's page.
 */
export type ExtraImage = { path: string; width: number | null; height: number | null };

/** What the item pages draw: a public URL plus its size. */
export type GalleryImage = { src: string; width: number | null; height: number | null };

export const MAX_EXTRA_IMAGES = 12;

const dim = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

/** Accepts anything (form JSON, a database value) and returns a clean, capped list. */
export function normaliseExtraImages(v: unknown): ExtraImage[] {
  let list: unknown = v;
  if (typeof v === "string") {
    try { list = JSON.parse(v); } catch { list = []; }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}))
    .filter((x) => typeof x.path === "string" && x.path.trim() && !x.path.includes(".."))
    .map((x) => ({ path: String(x.path).trim(), width: dim(x.width), height: dim(x.height) }))
    .slice(0, MAX_EXTRA_IMAGES);
}
