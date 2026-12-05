"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireMember } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { sendTemplate } from "@/lib/email-templates";
import { siteUrl } from "@/lib/email-render";

export async function rsvp(data: FormData) {
  const viewer = await requireMember("/members/events");
  const eventId = String(data.get("event_id") ?? "");
  const status = data.get("status") === "not_going" ? "not_going" : "going";
  const guests = Math.min(3, Math.max(0, parseInt(String(data.get("guests") ?? "0"), 10) || 0));
  const supabase = await serverClient();
  const { data: before } = await supabase.from("event_rsvps").select("status").eq("event_id", eventId).eq("member_id", viewer.id).maybeSingle();
  const { error } = await supabase
    .from("event_rsvps")
    .upsert({ event_id: eventId, member_id: viewer.id, status, guests: status === "going" ? guests : 0 }, { onConflict: "event_id,member_id" });

  // confirmation email when they say yes (not again for a guest-count change)
  if (!error && status === "going" && before?.status !== "going" && viewer.email) {
    const { data: ev } = await supabase.from("events").select("title, starts_at, location").eq("id", eventId).maybeSingle();
    if (ev) {
      after(() =>
        sendTemplate("rsvp", viewer.email, {
          first_name: viewer.firstName ?? "",
          event_title: ev.title,
          event_date: ev.starts_at ? ukDateTime(ev.starts_at) : "Date to be confirmed",
          event_location: ev.location ?? "Details to follow",
          guests_line: guests ? `You + ${guests} guest${guests > 1 ? "s" : ""}` : "Just you",
          event_link: `${siteUrl()}/members/events`,
        }),
      );
    }
  }
  redirect(`/members/events?replied=${status}`);
}

/** "Friday 18 December 2026, 7:00pm" in UK time. */
function ukDateTime(iso: string) {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(" ", "").toLowerCase();
  return `${day}, ${time}`;
}
