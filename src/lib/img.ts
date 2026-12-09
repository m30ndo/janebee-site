/**
 * Responsive, compressed images for photos stored in Supabase.
 * Sends them through Next's image optimiser (/_next/image), which resizes
 * and serves WebP/AVIF, instead of the full-size upload.
 * Anything else (local files, /logo, data: URLs) is passed through untouched.
 */
const WIDTHS = [384, 640, 828, 1080, 1200, 1920, 2048] as const;
const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

function optimisable(src?: string | null): src is string {
  return !!src && !!SUPABASE && src.startsWith(`${SUPABASE}/storage/v1/object/public/`);
}

function url(src: string, w: number) {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
}

/** Spread onto an <img>: {...img(src, "100vw")}. `max` caps the largest width offered. */
export function img(src: string | null | undefined, sizes: string, max = 2048) {
  if (!optimisable(src)) return { src: src ?? undefined };
  const ws = WIDTHS.filter((w) => w <= max);
  return {
    src: url(src, ws[ws.length - 1]),
    srcSet: ws.map((w) => `${url(src, w)} ${w}w`).join(", "),
    sizes,
  };
}
