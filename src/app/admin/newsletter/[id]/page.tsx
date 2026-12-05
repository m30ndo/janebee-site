import Link from "next/link";
import { notFound } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import { formatUk } from "@/lib/dates";
import { NEWSLETTER_TAGS } from "@/lib/email-render";
import { mailingList } from "@/lib/email-templates";
import { EmailEditor } from "@/components/admin/EmailEditor";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { NewsletterSendButton } from "@/components/admin/NewsletterSendButton";
import { Notice, PageHead } from "@/components/admin/ui";
import { deleteNewsletter, duplicateNewsletter, saveNewsletter } from "../actions";

// sending to the whole list runs inside this page's action
export const maxDuration = 300;

const AUDIENCES = [
  { key: "everyone", label: "Everyone", hint: "App members and the Hive mailing list, without doubles" },
  { key: "members", label: "App members only", hint: "People with a Hive app account (email turned on)" },
  { key: "hive", label: "Hive mailing list only", hint: "Newsletter sign-ups from the website" },
] as const;

const STARTER = `<h3>From the studio</h3>
<h1>Something new is drying on the easel.</h1>
<p>Hi {{first_name|you}},</p>
<p>Write your news here. Add pictures, buttons and links with the toolbar above.</p>
<p>Jane x</p>`;

export default async function NewsletterEdit({ params, searchParams }: PageProps<"/admin/newsletter/[id]">) {
  const { id } = await params;
  const q = await searchParams;
  const supabase = await serverClient();
  const { data: n } = id === "new" ? { data: null } : await supabase.from("newsletters").select("*").eq("id", id).maybeSingle();
  if (id !== "new" && !n) notFound();
  const sent = !!n && n.status !== "draft";
  const stats = (n?.stats ?? {}) as Record<string, number | string>;

  const [everyone, members, hive] = sent ? [0, 0, 0] : (await Promise.all([mailingList("everyone"), mailingList("members"), mailingList("hive")])).map((l) => l.length);

  return (
    <>
      <Link href="/admin/newsletter" className="text-sm text-white/60 hover:text-white">← Newsletter</Link>
      <PageHead title={n?.subject || "New newsletter"}>
        {sent ? `Sent ${formatUk(n.sent_at, true)}${stats.sent != null ? ` to ${stats.sent} of ${stats.recipients} people` : ""}.` : "Design it, send yourself a test, then send it to everyone."}
      </PageHead>
      {q.sent && <p className="mb-6 rounded-xl border border-honey/40 bg-honey/10 px-4 py-3 text-sm text-honey">Sent. {stats.sent} emails went out.</p>}
      {typeof q.tested === "string" && <p className="mb-6 rounded-xl border border-honey/40 bg-honey/10 px-4 py-3 text-sm text-honey">Saved, and a test is on its way to {q.tested}.</p>}
      {stats.error && <p className="mb-6 rounded-xl border border-[#ff7a66]/40 bg-[#ff7a66]/10 px-4 py-3 text-sm text-[#ffb3a6]">Email: {String(stats.error)}</p>}
      <Notice searchParams={q} />

      <form action={saveNewsletter}>
        <input type="hidden" name="id" value={n?.id ?? ""} />

        <fieldset disabled={sent} className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <legend className="px-2 text-xs font-medium tracking-[0.18em] text-honey uppercase">Who gets it</legend>
          <div className="grid gap-3 md:grid-cols-3">
            {AUDIENCES.map((a) => (
              <label key={a.key} className="flex cursor-pointer items-start gap-3">
                <input type="radio" name="audience" value={a.key} defaultChecked={(n?.audience ?? "everyone") === a.key} className="mt-1 accent-[#ee3f8c]" />
                <span>
                  <span className="block">{a.label}{!sent && <span className="text-white/50"> · {{ everyone, members, hive }[a.key]}</span>}</span>
                  <span className="text-xs text-white/50">{a.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <EmailEditor
          initial={{ subject: n?.subject ?? "", preheader: n?.preheader ?? "", html: n?.html ?? STARTER, text: n?.text ?? "", text_auto: n?.text_auto ?? true, use_frame: n?.use_frame ?? true }}
          tags={NEWSLETTER_TAGS}
          unsubscribe
          disabled={sent}
        />

        {!sent && (
          <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-black/90 px-4 py-4 backdrop-blur">
            <div className="flex flex-wrap items-center gap-3">
              <button className="rounded-full border border-white/30 px-6 py-3 font-medium hover:border-honey hover:text-honey">Save draft</button>
              <button name="test" value="1" className="rounded-full border border-white/30 px-6 py-3 font-medium hover:border-honey hover:text-honey">Send me a test</button>
              <NewsletterSendButton counts={{ everyone, members, hive }} />
            </div>
            {n && <DeleteButton action={deleteNewsletter} what="this draft" />}
          </div>
        )}
      </form>

      {n && (
        <form action={duplicateNewsletter} className="mt-6">
          <input type="hidden" name="id" value={n.id} />
          <button className="text-sm text-white/60 underline underline-offset-4 hover:text-honey">Use this as the start of a new newsletter</button>
        </form>
      )}
    </>
  );
}
