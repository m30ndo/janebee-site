/**
 * Email rendering shared by the Studio editor (live preview) and the server (sending).
 * No server-only imports here: this file runs in the browser too.
 *
 * Merge tags: {{first_name}}, with an optional fallback {{first_name|there}}.
 */

export type TemplateKey = "welcome" | "order" | "rsvp";

export type MergeTag = { tag: string; label: string; sample: string; html?: boolean };

const common: MergeTag[] = [
  { tag: "first_name", label: "First name", sample: "Sam" },
  { tag: "email", label: "Their email", sample: "sam@example.com" },
  { tag: "site_url", label: "Website address", sample: "https://janebee.co.uk" },
];

export const TEMPLATE_META: Record<TemplateKey, { label: string; when: string; tags: MergeTag[] }> = {
  welcome: {
    label: "Sign-up welcome",
    when: "Sent when someone joins the Hive mailing list or creates an app account.",
    tags: common,
  },
  order: {
    label: "Painting / print bought",
    when: "Sent to the buyer as soon as Stripe confirms the payment.",
    tags: [
      ...common,
      { tag: "order_number", label: "Order number", sample: "JB-7F3A21" },
      {
        tag: "order_items", label: "What they bought (table)", html: true,
        sample: "Honey Trap, original on canvas × 1 — £1,250.00\nBee Mine, A3 giclée print × 2 — £90.00",
      },
      { tag: "order_total", label: "Total paid", sample: "£1,340.00" },
      { tag: "shipping_address", label: "Delivery address", sample: "Sam Smith\n12 High Street\nLancing\nBN15 8AA" },
    ],
  },
  rsvp: {
    label: "Event RSVP accepted",
    when: "Sent when a member taps “I'm going” on an event (not again if they only change guest numbers).",
    tags: [
      ...common,
      { tag: "event_title", label: "Event name", sample: "Private view: Very Naughty" },
      { tag: "event_date", label: "Date & time", sample: "Friday 18 December 2026, 7:00pm" },
      { tag: "event_location", label: "Where", sample: "The Studio, Brighton" },
      { tag: "guests_line", label: "Who's coming", sample: "You + 1 guest" },
      { tag: "event_link", label: "Link to the event", sample: "https://janebee.co.uk/members/events" },
    ],
  },
};

export const NEWSLETTER_TAGS: MergeTag[] = [
  ...common,
  { tag: "unsubscribe_url", label: "Unsubscribe link", sample: "https://janebee.co.uk/api/unsubscribe" },
];

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://janebee.co.uk").replace(/\/$/, "");

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Sample values for previews and test sends. */
export function sampleData(tags: MergeTag[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of tags) out[t.tag] = t.tag === "site_url" ? siteUrl() : t.sample;
  return out;
}

/** Order lines → an email-safe table (HTML) and a list (text). */
export function orderItemsBlock(lines: { name: string; quantity: number; amount: string }[]) {
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #333;margin:8px 0 18px">${lines
    .map(
      (l) =>
        `<tr><td style="padding:12px 0;border-bottom:1px solid #333;color:#ffffff;font-size:15px">${esc(l.name)}${l.quantity > 1 ? ` <span style="color:#939598">× ${l.quantity}</span>` : ""}</td><td align="right" style="padding:12px 0;border-bottom:1px solid #333;color:#ffffff;font-size:15px;white-space:nowrap">${esc(l.amount)}</td></tr>`,
    )
    .join("")}</table>`;
  const text = lines.map((l) => `- ${l.name}${l.quantity > 1 ? ` x ${l.quantity}` : ""}: ${l.amount}`).join("\n");
  return { html, text };
}

/** Sample order_items for previews. */
const sampleOrderItems = () =>
  orderItemsBlock([
    { name: "Honey Trap, original on canvas", quantity: 1, amount: "£1,250.00" },
    { name: "Bee Mine, A3 giclée print", quantity: 2, amount: "£90.00" },
  ]);

/**
 * Replace {{tags}}. In HTML mode values are escaped and line breaks become <br>,
 * except tags listed in `rawHtml` (pre-built HTML such as the order table).
 */
export function fillTags(src: string, data: Record<string, string>, mode: "html" | "text", rawHtml: Record<string, string> = {}) {
  return src.replace(/\{\{\s*([a-z_]+)\s*(?:\|([^}]*))?\}\}/gi, (_m, key: string, fallback?: string) => {
    const k = key.toLowerCase();
    if (mode === "html" && k in rawHtml) return rawHtml[k];
    const v = (data[k] ?? "").trim() || (fallback ?? "").trim();
    return mode === "html" ? esc(v).replace(/\n/g, "<br>") : v;
  });
}

/* ---------------------------------------------------------------- styling */

const BASE: Record<string, string> = {
  p: "margin:0 0 16px;font-size:16px;line-height:1.6;color:#e6e6e6",
  h1: "margin:0 0 20px;font-family:Georgia,serif;font-size:34px;line-height:1.1;font-weight:300;color:#ffffff",
  h2: "margin:28px 0 14px;font-family:Georgia,serif;font-size:26px;line-height:1.2;font-weight:300;color:#ffffff",
  h3: "margin:24px 0 10px;font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#ee3f8c",
  a: "color:#ee3f8c;text-decoration:underline",
  ul: "margin:0 0 16px;padding-left:22px;color:#e6e6e6;font-size:16px;line-height:1.6",
  ol: "margin:0 0 16px;padding-left:22px;color:#e6e6e6;font-size:16px;line-height:1.6",
  li: "margin:0 0 6px",
  img: "display:block;max-width:100%;height:auto;border:0",
  hr: "border:0;border-top:1px solid #333;margin:28px 0",
  blockquote: "margin:0 0 16px;padding:4px 0 4px 18px;border-left:3px solid #ee3f8c;font-family:Georgia,serif;font-size:20px;line-height:1.4;color:#ffffff",
};

/** Email clients ignore most <style>: give the common tags inline styles (existing styles win). */
export function inlineEmailStyles(html: string) {
  return html.replace(/<(p|h1|h2|h3|a|ul|ol|li|img|hr|blockquote)(\s[^>]*)?>/gi, (m, tag: string, attrs = "") => {
    const base = BASE[tag.toLowerCase()];
    const styleMatch = /\sstyle\s*=\s*"([^"]*)"/i.exec(attrs);
    if (!styleMatch) return `<${tag}${attrs} style="${base}">`;
    // keep the editor's own styles (colour, alignment, buttons) on top of the base
    return `<${tag}${attrs.replace(styleMatch[0], ` style="${base};${styleMatch[1]}"`)}>`;
  });
}

const hiddenPreheader = (p: string) =>
  p
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(p)}${"&nbsp;&zwnj;".repeat(40)}</div>`
    : "";

/** The black Jane Bee frame: logo, content, strapline and (for newsletters) unsubscribe. */
export function frame(content: string, { preheader = "", unsubscribe }: { preheader?: string; unsubscribe?: string }) {
  const site = siteUrl();
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"></head>
<body style="margin:0;padding:0;background:#000000;color:#ffffff;font-family:Helvetica,Arial,sans-serif">
${hiddenPreheader(preheader)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000000"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding-bottom:28px"><a href="${site}"><img src="${site}/icons/icon-192.png" width="48" height="48" alt="Jane Bee" style="display:block;border:0"></a></td></tr>
<tr><td style="color:#e6e6e6;font-size:16px;line-height:1.6">${inlineEmailStyles(content)}</td></tr>
<tr><td style="border-top:1px solid #333;padding-top:18px;margin-top:12px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#939598">Raw · Honest · Playful · <s>Slightly</s> Very naughty</td></tr>
${unsubscribe ? `<tr><td style="padding-top:12px;font-size:12px;color:#777777">Don't want these? <a href="${esc(unsubscribe)}" style="color:#939598">Unsubscribe</a>.</td></tr>` : ""}
</table></td></tr></table></body></html>`;
}

/* ---------------------------------------------------------------- plain text */

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " ", zwnj: "", pound: "£", hellip: "…", mdash: "—", ndash: "–" };

/** A tidy plain-text version of the design, for inboxes that don't show HTML. */
export function htmlToText(html: string) {
  let s = html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, "")
    .replace(/<div style="display:none[\s\S]*?<\/div>/i, "")
    .replace(/<a\s[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, label: string) => {
      const l = label.replace(/<[^>]+>/g, "").trim();
      return !l || l === href ? href : `${l} (${href})`;
    })
    .replace(/<img\s[^>]*alt="([^"]+)"[^>]*>/gi, "[$1]")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<hr[^>]*>/gi, "\n----------\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<\/(p|div|h1|h2|h3|ul|ol|blockquote|table|tr)>/gi, "\n\n")
    .replace(/<\/td>/gi, "   ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#?[a-z0-9]+);/gi, (m, e: string) => ENT[e.toLowerCase()] ?? (e.startsWith("#") ? String.fromCharCode(Number(e.slice(1))) : m));
  s = s
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return s;
}

/* ---------------------------------------------------------------- the whole thing */

export type Draft = { subject: string; preheader: string; html: string; text: string; text_auto: boolean; use_frame: boolean };

/**
 * Build the final subject, HTML and text for one recipient.
 * `rawHtml` carries pre-built HTML tags (order table); `data` the rest.
 */
export function renderEmail(d: Draft, data: Record<string, string>, opts: { rawHtml?: Record<string, string>; unsubscribe?: string } = {}) {
  const vars = { site_url: siteUrl(), ...data, ...(opts.unsubscribe ? { unsubscribe_url: opts.unsubscribe } : {}) };
  const body = fillTags(d.html, vars, "html", opts.rawHtml);
  let html: string;
  if (d.use_frame) {
    // the frame adds its own unsubscribe line, so don't double up if the body already has one
    html = frame(body, { preheader: fillTags(d.preheader, vars, "text"), unsubscribe: d.html.includes("unsubscribe_url") ? undefined : opts.unsubscribe });
  } else {
    html = /<html[\s>]/i.test(body) ? body : `<!doctype html><html><body>${hiddenPreheader(fillTags(d.preheader, vars, "text"))}${body}</body></html>`;
    if (opts.unsubscribe && !d.html.includes("unsubscribe_url")) {
      const foot = `<p style="font-size:12px;color:#777777;text-align:center;padding:16px">Don't want these? <a href="${esc(opts.unsubscribe)}" style="color:#939598">Unsubscribe</a>.</p>`;
      html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${foot}</body>`) : html + foot;
    }
  }
  const textSrc = d.text_auto || !d.text.trim() ? htmlToText(d.html) : d.text;
  const rawText: Record<string, string> = {};
  for (const [k, v] of Object.entries(opts.rawHtml ?? {})) rawText[k] = data[`${k}__text`] ?? htmlToText(v);
  let text = fillTags(textSrc.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (m, k: string) => (k.toLowerCase() in rawText ? `\n${rawText[k.toLowerCase()]}\n` : m)), vars, "text");
  text = text.replace(/\n{3,}/g, "\n\n").trim();
  if (opts.unsubscribe && !textSrc.includes("unsubscribe_url")) text += `\n\n--\nUnsubscribe: ${opts.unsubscribe}`;
  return { subject: fillTags(d.subject, vars, "text"), html, text };
}

/** Preview/test render with sample values. */
export function renderSample(d: Draft, tags: MergeTag[], withUnsubscribe = false) {
  const data = sampleData(tags);
  const raw: Record<string, string> = {};
  if (tags.some((t) => t.tag === "order_items")) {
    const s = sampleOrderItems();
    raw.order_items = s.html;
    data.order_items__text = s.text;
  }
  return renderEmail(d, data, { rawHtml: raw, unsubscribe: withUnsubscribe ? `${siteUrl()}/api/unsubscribe?e=sample` : undefined });
}
