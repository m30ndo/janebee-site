import Link from "next/link";
import { serverClient } from "@/lib/supabase/server";
import { formatUk } from "@/lib/dates";
import { emailConfigured } from "@/lib/email";
import { Notice, PageHead } from "@/components/admin/ui";

const AUDIENCE_LABEL: Record<string, string> = { everyone: "Everyone", members: "App members", hive: "Hive mailing list" };

export default async function NewsletterAdmin({ searchParams }: PageProps<"/admin/newsletter">) {
  const supabase = await serverClient();
  const head = { count: "exact" as const, head: true };
  const [{ data: list }, { count: members }, { count: hive }, { count: optouts }] = await Promise.all([
    supabase.from("newsletters").select("id, subject, audience, status, sent_at, updated_at, stats").order("updated_at", { ascending: false }).limit(100),
    supabase.from("profiles").select("id", head),
    supabase.from("hive_signups").select("id", head).eq("consent", true),
    supabase.from("email_optouts").select("email", head),
  ]);

  return (
    <>
      <PageHead title="Newsletter" action={{ href: "/admin/newsletter/new", label: "+ New newsletter" }}>
        Design an email and send it to everyone registered: app members and the Hive mailing list, without doubles. Everyone gets their own unsubscribe link.
      </PageHead>
      <Notice searchParams={await searchParams} />
      <div className="mb-8 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-white/[0.06] px-4 py-2">{members ?? 0} app members</span>
        <span className="rounded-full bg-white/[0.06] px-4 py-2">{hive ?? 0} on the Hive list</span>
        <span className="rounded-full bg-white/[0.06] px-4 py-2 text-white/60">{optouts ?? 0} unsubscribed</span>
        {!emailConfigured() && <span className="rounded-full bg-[#ff7a66]/15 px-4 py-2 text-[#ffb3a6]">Email not set up yet (Resend keys in Vercel)</span>}
      </div>

      <ul className="space-y-3">
        {(list ?? []).map((n) => {
          const s = (n.stats ?? {}) as Record<string, number | string>;
          return (
            <li key={n.id}>
              <Link href={`/admin/newsletter/${n.id}`} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 hover:ring-honey/60">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-h2 text-xl">{n.subject || "(no subject)"}</span>
                  <span className="text-xs opacity-60">
                    {AUDIENCE_LABEL[n.audience]}
                    {n.status === "sent" && s.sent != null && ` · ${s.sent} of ${s.recipients} sent`}
                  </span>
                </span>
                <span className={`rounded-full px-3 py-1 text-xs ${n.status === "sent" ? "bg-honey/15 text-honey" : "bg-white/10 text-white/70"}`}>
                  {n.status === "sent" ? `Sent ${formatUk(n.sent_at, false)}` : n.status === "sending" ? "Sending…" : "Draft"}
                </span>
              </Link>
            </li>
          );
        })}
        {!list?.length && <li className="rounded-2xl bg-white/[0.04] p-5 text-sm opacity-60 ring-1 ring-white/10">No newsletters yet.</li>}
      </ul>
    </>
  );
}
