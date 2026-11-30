/**
 * The home page headline (Studio → Hero editor). Two parts: the plain words,
 * then the last word(s) shown in italic honey. Stored in `site_settings`
 * (key "home_headline").
 */
export type HomeHeadline = { text: string; highlight: string };

export const DEFAULT_HEADLINE: HomeHeadline = { text: "Every piece holds a", highlight: "memory." };

const MAX = 120;
const clean = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, MAX) : "");

export function normaliseHeadline(v: unknown): HomeHeadline {
  const o = (v && typeof v === "object" ? v : {}) as Partial<HomeHeadline>;
  const text = clean(o.text), highlight = clean(o.highlight);
  // nothing saved yet (or both cleared) → keep the original line
  if (!text && !highlight) return DEFAULT_HEADLINE;
  return { text, highlight };
}
