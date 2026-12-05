"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { DEFAULT_ABOUT, normaliseAbout, textToFacts } from "@/lib/about";

export async function saveAboutText(data: FormData) {
  await requireAdmin();
  const get = (k: string) => String(data.get(k) ?? "");
  const value = data.get("reset")
    ? DEFAULT_ABOUT
    : normaliseAbout({
        headline: get("headline"),
        intro: get("intro"),
        caption: get("caption"),
        bigLine: get("bigLine"),
        storyKicker: get("storyKicker"),
        storyHeading: get("storyHeading"),
        story: get("story"),
        storyClosing: get("storyClosing"),
        factsKicker: get("factsKicker"),
        factsHeading: get("factsHeading"),
        facts: textToFacts(get("facts")),
        sorryHeading: get("sorryHeading"),
        sorryIntro: get("sorryIntro"),
        sorry: get("sorry").split("\n"),
        cards: [0, 1, 2].map((i) => ({ t: get(`card${i}_t`), d: get(`card${i}_d`) })),
        ctaLine: get("ctaLine"),
      });
  const supabase = await serverClient();
  const { error } = await supabase.from("site_settings").upsert({ key: "about", value, updated_at: new Date().toISOString() });
  if (error) redirect(`/admin/about?error=${encodeURIComponent(error.message)}#text`);
  updateTag("settings");
  redirect("/admin/about?saved=1#text");
}
