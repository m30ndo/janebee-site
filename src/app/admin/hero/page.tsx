import { serverClient } from "@/lib/supabase/server";
import { normaliseHero } from "@/lib/home-hero";
import { Field, Notice, PageHead, Section, inputCls } from "@/components/admin/ui";
import { normaliseHeadline } from "@/lib/home-headline";
import { HeroEditor } from "@/components/admin/HeroEditor";
import { saveHomeHeadline, saveHomeHero } from "./actions";

export default async function HeroAdmin({ searchParams }: PageProps<"/admin/hero">) {
  const supabase = await serverClient();
  const { data } = await supabase.from("site_settings").select("value").eq("key", "home_hero").maybeSingle();
  const { data: hl } = await supabase.from("site_settings").select("value").eq("key", "home_headline").maybeSingle();
  const headline = normaliseHeadline(hl?.value);
  return (
    <>
      <PageHead title="Hero editor" action={{ href: "/", label: "See the home page" }}>
        The first image on the home page, as visitors see it. Pick Phone, Tablet or Desktop, then drag: the headline to place it, the pink bar to set the photo&apos;s height, and in Photo focus the dot onto the part of the photo that must stay in view. The photo itself is set in Backgrounds.
      </PageHead>
      <Notice searchParams={await searchParams} />
      <form action={saveHomeHeadline} className="mb-8">
        <Section title="Headline">
          <Field label="Headline" hint="The plain words, e.g. “Every piece holds a”.">
            <input name="text" defaultValue={headline.text} maxLength={120} className={inputCls} />
          </Field>
          <Field label="Highlighted words" hint="Shown last, in italic honey, e.g. “memory.”. Leave empty for none.">
            <input name="highlight" defaultValue={headline.highlight} maxLength={120} className={inputCls} />
          </Field>
          <div className="md:col-span-2 flex items-center gap-4">
            <button className="rounded-full bg-honey px-8 py-3 font-medium text-black hover:bg-white">Save headline</button>
            <span className="text-xs text-white/50">On desktop it stays on one line and shrinks to fit, so shorter lines show bigger.</span>
          </div>
        </Section>
      </form>
      <HeroEditor initial={normaliseHero(data?.value)} save={saveHomeHero} />
    </>
  );
}
