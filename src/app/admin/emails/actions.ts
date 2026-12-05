"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { TEMPLATE_META, type TemplateKey } from "@/lib/email-render";
import { readDraft, sendTestTo } from "@/lib/email-drafts";

const str = (d: FormData, k: string) => String(d.get(k) ?? "");

export async function saveTemplate(d: FormData) {
  const admin = await requireAdmin();
  const key = str(d, "key") as TemplateKey;
  if (!(key in TEMPLATE_META)) redirect("/admin/emails");
  const draft = readDraft(d);
  const back = `/admin/emails/${key}`;
  if (!draft.subject) redirect(`${back}?error=${encodeURIComponent("Give it a subject line.")}`);

  const supabase = await serverClient();
  const { error } = await supabase
    .from("email_templates")
    .update({ ...draft, enabled: d.get("enabled") === "on", updated_at: new Date().toISOString() })
    .eq("key", key);
  if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);

  if (d.get("test")) {
    const r = await sendTestTo(admin.email, draft, key);
    redirect(`${back}?${r.error ? `error=${encodeURIComponent(r.error)}` : `tested=${encodeURIComponent(admin.email)}`}`);
  }
  redirect(`${back}?saved=1`);
}
