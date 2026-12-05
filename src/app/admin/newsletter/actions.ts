"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { adminClient, serverClient } from "@/lib/supabase/server";
import { sendEmails, unsubscribeUrl, emailConfigured, type Email } from "@/lib/email";
import { renderEmail } from "@/lib/email-render";
import { mailingList, type Audience } from "@/lib/email-templates";
import { readDraft, sendTestTo } from "@/lib/email-drafts";

const AUDIENCES: Audience[] = ["everyone", "members", "hive"];

export async function saveNewsletter(d: FormData) {
  const admin = await requireAdmin();
  const id = String(d.get("id") ?? "");
  const draft = readDraft(d);
  const audienceIn = String(d.get("audience") ?? "") as Audience;
  const row = { ...draft, audience: AUDIENCES.includes(audienceIn) ? audienceIn : "everyone", updated_at: new Date().toISOString() };
  const back = `/admin/newsletter/${id || "new"}`;
  if (!row.subject) redirect(`${back}?error=${encodeURIComponent("Give it a subject line.")}`);

  const supabase = await serverClient();
  const { data, error } = id
    ? await supabase.from("newsletters").update(row).eq("id", id).eq("status", "draft").select("id").single()
    : await supabase.from("newsletters").insert({ ...row, created_by: admin.id }).select("id").single();
  if (error || !data) redirect(`${back}?error=${encodeURIComponent(error?.message ?? "Couldn't save (already sent?)")}`);

  if (d.get("test")) {
    const r = await sendTestTo(admin.email, draft, "newsletter");
    redirect(`/admin/newsletter/${data.id}?${r.error ? `error=${encodeURIComponent(r.error)}` : `tested=${encodeURIComponent(admin.email)}`}`);
  }
  if (d.get("send")) return sendNewsletter(data.id);
  redirect(`/admin/newsletter/${data.id}?saved=1`);
}

/** Sends a saved draft to its audience. Claimed first, so a double-click can't send twice. */
async function sendNewsletter(id: string) {
  await requireAdmin();
  if (!emailConfigured()) redirect(`/admin/newsletter/${id}?error=${encodeURIComponent("Email isn't set up yet (RESEND_API_KEY / EMAIL_FROM in Vercel).")}`);
  const db = adminClient();
  const { data: n } = await db.from("newsletters").update({ status: "sending" }).eq("id", id).eq("status", "draft").select("*").maybeSingle();
  if (!n) redirect(`/admin/newsletter/${id}?error=${encodeURIComponent("Already sent.")}`);

  const people = await mailingList(n.audience as Audience);
  const emails: Email[] = people.map((p) => {
    const unsub = unsubscribeUrl(p.email);
    const { subject, html, text } = renderEmail(n, { first_name: p.firstName ?? "", email: p.email }, { unsubscribe: unsub });
    return { to: p.email, subject, html, text, unsubscribeUrl: unsub };
  });
  const r = await sendEmails(emails);

  if (r.sent === 0 && r.error) {
    // nothing went out: back to draft so it can be fixed and retried
    await db.from("newsletters").update({ status: "draft", stats: { error: r.error } }).eq("id", id);
    redirect(`/admin/newsletter/${id}?error=${encodeURIComponent(r.error)}`);
  }
  await db
    .from("newsletters")
    .update({ status: "sent", sent_at: new Date().toISOString(), stats: { recipients: people.length, sent: r.sent, ...(r.error ? { error: r.error } : {}) } })
    .eq("id", id);
  redirect(`/admin/newsletter/${id}?sent=1`);
}

export async function deleteNewsletter(d: FormData) {
  await requireAdmin();
  const supabase = await serverClient();
  await supabase.from("newsletters").delete().eq("id", String(d.get("id") ?? "")).eq("status", "draft");
  redirect("/admin/newsletter");
}

/** Start a new draft from an earlier newsletter (same design, new send). */
export async function duplicateNewsletter(d: FormData) {
  const admin = await requireAdmin();
  const supabase = await serverClient();
  const { data: n } = await supabase.from("newsletters").select("subject, preheader, html, text, text_auto, use_frame, audience").eq("id", String(d.get("id") ?? "")).maybeSingle();
  if (!n) redirect("/admin/newsletter");
  const { data } = await supabase.from("newsletters").insert({ ...n, subject: `${n.subject} (copy)`, created_by: admin.id }).select("id").single();
  redirect(`/admin/newsletter/${data?.id ?? ""}`);
}
