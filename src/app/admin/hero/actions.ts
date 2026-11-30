"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { normaliseHero } from "@/lib/home-hero";
import { normaliseHeadline } from "@/lib/home-headline";

export async function saveHomeHero(data: FormData) {
  await requireAdmin();
  let raw: unknown = null;
  try { raw = JSON.parse(String(data.get("hero") ?? "null")); } catch { raw = null; }
  const supabase = await serverClient();
  const { error } = await supabase.from("site_settings").upsert({ key: "home_hero", value: normaliseHero(raw), updated_at: new Date().toISOString() });
  if (error) redirect(`/admin/hero?error=${encodeURIComponent(error.message)}`);
  updateTag("settings");
  redirect("/admin/hero?saved=1");
}

export async function saveHomeHeadline(data: FormData) {
  await requireAdmin();
  const value = normaliseHeadline({ text: data.get("text"), highlight: data.get("highlight") });
  const supabase = await serverClient();
  const { error } = await supabase.from("site_settings").upsert({ key: "home_headline", value, updated_at: new Date().toISOString() });
  if (error) redirect(`/admin/hero?error=${encodeURIComponent(error.message)}`);
  updateTag("settings");
  redirect("/admin/hero?saved=1");
}
