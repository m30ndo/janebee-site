import "server-only";
import { adminClient } from "@/lib/supabase/server";
import { sendEmails, unsubscribeUrl, type Email } from "@/lib/email";
import { renderEmail, type Draft, type TemplateKey } from "@/lib/email-render";

/**
 * The automatic emails (Studio → Emails): sign-up welcome, order confirmation, RSVP.
 * Each send is best-effort: a failure is logged, never shown to the visitor.
 */

export async function loadTemplate(key: TemplateKey): Promise<(Draft & { enabled: boolean }) | null> {
  try {
    const { data } = await adminClient().from("email_templates").select("*").eq("key", key).maybeSingle();
    return data ?? null;
  } catch {
    return null;
  }
}

export async function sendTemplate(
  key: TemplateKey,
  to: string,
  data: Record<string, string>,
  rawHtml: Record<string, string> = {},
): Promise<{ sent: boolean; error?: string }> {
  const t = await loadTemplate(key);
  if (!t || !t.enabled || !to) return { sent: false, error: !t ? "template missing" : "switched off" };
  const email = to.trim().toLowerCase();
  // the welcome starts a mailing relationship, so it carries an unsubscribe link
  const unsub = key === "welcome" ? unsubscribeUrl(email) : undefined;
  const { subject, html, text } = renderEmail(t, { email, ...data }, { rawHtml, unsubscribe: unsub });
  const msg: Email = { to: email, subject, html, text, unsubscribeUrl: unsub };
  const r = await sendEmails([msg]);
  if (r.error) console.error(`[email:${key}]`, r.error);
  return { sent: r.sent > 0, error: r.error };
}

/* ---------------------------------------------------------------- mailing list */

export type Audience = "members" | "hive" | "everyone";
export type Recipient = { email: string; firstName: string | null };

/** Everyone who should get a newsletter: app members (email on), Hive sign-ups (consented), minus unsubscribes, no doubles. */
export async function mailingList(audience: Audience): Promise<Recipient[]> {
  const db = adminClient();
  const out = new Map<string, Recipient>();
  if (audience !== "hive") {
    const { data } = await db.from("profiles").select("email, first_name, notify_email");
    for (const p of data ?? []) if (p.email && p.notify_email !== false) out.set(p.email.toLowerCase(), { email: p.email.toLowerCase(), firstName: p.first_name });
  }
  if (audience !== "members") {
    const { data } = await db.from("hive_signups").select("email, first_name").eq("consent", true);
    for (const h of data ?? []) if (h.email && !out.has(h.email.toLowerCase())) out.set(h.email.toLowerCase(), { email: h.email.toLowerCase(), firstName: h.first_name });
  }
  const { data: optouts } = await db.from("email_optouts").select("email");
  for (const o of optouts ?? []) out.delete(o.email.toLowerCase());
  return [...out.values()];
}
