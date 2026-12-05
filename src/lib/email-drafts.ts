import "server-only";
import { sendEmails } from "@/lib/email";
import { NEWSLETTER_TAGS, TEMPLATE_META, renderSample, type Draft, type TemplateKey } from "@/lib/email-render";

const str = (d: FormData, k: string) => String(d.get(k) ?? "");

/** The editor's fields, shared by automatic emails and newsletters. */
export function readDraft(d: FormData): Draft {
  return {
    subject: str(d, "subject").trim().slice(0, 200),
    preheader: str(d, "preheader").trim().slice(0, 200),
    html: str(d, "html").slice(0, 200_000),
    text: str(d, "text").slice(0, 100_000),
    text_auto: d.get("text_auto") === "1",
    use_frame: d.get("use_frame") === "1",
  };
}

/** Sends the draft, filled with sample details, to the signed-in admin. */
export async function sendTestTo(email: string, draft: Draft, kind: TemplateKey | "newsletter") {
  const tags = kind === "newsletter" ? NEWSLETTER_TAGS : TEMPLATE_META[kind].tags;
  const { subject, html, text } = renderSample(draft, tags, kind === "newsletter");
  return sendEmails([{ to: email, subject: `[TEST] ${subject}`, html, text }]);
}

