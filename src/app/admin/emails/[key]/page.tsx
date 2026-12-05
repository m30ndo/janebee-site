import Link from "next/link";
import { notFound } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import { TEMPLATE_META, type TemplateKey } from "@/lib/email-render";
import { EmailEditor } from "@/components/admin/EmailEditor";
import { Notice, PageHead } from "@/components/admin/ui";
import { saveTemplate } from "../actions";

export default async function TemplateEdit({ params, searchParams }: PageProps<"/admin/emails/[key]">) {
  const { key } = await params;
  const q = await searchParams;
  if (!(key in TEMPLATE_META)) notFound();
  const meta = TEMPLATE_META[key as TemplateKey];
  const supabase = await serverClient();
  const { data: t } = await supabase.from("email_templates").select("*").eq("key", key).maybeSingle();
  if (!t) notFound();

  return (
    <>
      <Link href="/admin/emails" className="text-sm text-white/60 hover:text-white">← Automatic emails</Link>
      <PageHead title={meta.label}>{meta.when}</PageHead>
      {typeof q.tested === "string" && <p className="mb-6 rounded-xl border border-honey/40 bg-honey/10 px-4 py-3 text-sm text-honey">Saved, and a test is on its way to {q.tested}.</p>}
      <Notice searchParams={q} />

      <form action={saveTemplate}>
        <input type="hidden" name="key" value={key} />
        <label className="mb-6 flex items-center gap-3 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/10">
          <input type="checkbox" name="enabled" defaultChecked={t.enabled} className="h-5 w-5 accent-[#ee3f8c]" />
          <span>Send this email automatically</span>
        </label>

        <EmailEditor
          initial={{ subject: t.subject, preheader: t.preheader, html: t.html, text: t.text, text_auto: t.text_auto, use_frame: t.use_frame }}
          tags={meta.tags}
        />

        <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 bg-black/90 px-4 py-4 backdrop-blur">
          <button className="rounded-full bg-honey px-8 py-3 font-medium text-black hover:bg-white">Save</button>
          <button name="test" value="1" className="rounded-full border border-white/30 px-6 py-3 font-medium hover:border-honey hover:text-honey">Save &amp; send me a test</button>
        </div>
      </form>
    </>
  );
}
