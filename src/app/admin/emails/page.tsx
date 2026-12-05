import Link from "next/link";
import { serverClient } from "@/lib/supabase/server";
import { formatUk } from "@/lib/dates";
import { emailConfigured } from "@/lib/email";
import { TEMPLATE_META, type TemplateKey } from "@/lib/email-render";
import { Notice, PageHead } from "@/components/admin/ui";

export default async function EmailsAdmin({ searchParams }: PageProps<"/admin/emails">) {
  const supabase = await serverClient();
  const { data: rows } = await supabase.from("email_templates").select("key, enabled, subject, updated_at");
  const byKey = new Map((rows ?? []).map((r) => [r.key, r]));

  return (
    <>
      <PageHead title="Automatic emails" action={{ href: "/admin/newsletter", label: "Newsletter →" }}>
        The emails that go out on their own. Edit the words and design here; they send automatically when it happens.
      </PageHead>
      <Notice searchParams={await searchParams} />
      {!emailConfigured() && (
        <p className="mb-6 rounded-xl border border-[#ff7a66]/40 bg-[#ff7a66]/10 px-4 py-3 text-sm text-[#ffb3a6]">
          Email isn&apos;t switched on yet: add RESEND_API_KEY and EMAIL_FROM in Vercel. You can still write and preview everything here.
        </p>
      )}
      <ul className="space-y-3">
        {(Object.keys(TEMPLATE_META) as TemplateKey[]).map((key) => {
          const meta = TEMPLATE_META[key];
          const row = byKey.get(key);
          return (
            <li key={key}>
              <Link href={`/admin/emails/${key}`} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10 hover:ring-honey/60">
                <span className="min-w-0 flex-1">
                  <span className="block font-h2 text-2xl">{meta.label}</span>
                  <span className="mt-1 block text-sm text-white/60">{meta.when}</span>
                  {row && <span className="mt-2 block truncate text-xs text-white/40">Subject: {row.subject} · edited {formatUk(row.updated_at, false)}</span>}
                </span>
                <span className={`rounded-full px-3 py-1 text-xs ${row?.enabled ? "bg-honey/15 text-honey" : "bg-white/10 text-white/60"}`}>{row?.enabled ? "On" : "Off"}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
