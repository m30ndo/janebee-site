import { serverClient } from "@/lib/supabase/server";
import { imageUrl } from "@/lib/supabase/public";
import { SITE_IMAGES } from "@/lib/site-images";
import { saveSiteImage } from "@/app/admin/actions";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { FocusPicker } from "@/components/admin/CarouselControls";
import { Field, Notice, PageHead, Section, inputCls } from "@/components/admin/ui";
import { factsToText, normaliseAbout } from "@/lib/about";
import { saveAboutText } from "./actions";

export default async function AboutAdmin({ searchParams }: PageProps<"/admin/about">) {
  const supabase = await serverClient();
  const { data } = await supabase.from("site_images").select("*");
  const byKey = new Map((data ?? []).map((r) => [r.key, r]));
  const { data: aboutRow } = await supabase.from("site_settings").select("value").eq("key", "about").maybeSingle();
  const a = normaliseAbout(aboutRow?.value);
  const marks = "*word* = highlighted · ~word~ = faded";

  return (
    <>
      <PageHead title="About page">Jane&apos;s portrait and all the words on the About page. (The background photo behind the page is in Backgrounds.)</PageHead>
      <Notice searchParams={await searchParams} />
      {SITE_IMAGES.map((img) => {
        const row = byKey.get(img.key);
        const url = imageUrl(row?.image_path);
        return (
          <form key={img.key} id={img.key} action={saveSiteImage} className="scroll-mt-6">
            <input type="hidden" name="key" value={img.key} />
            <Section title={img.label}>
              <ImageUpload folder="site" initialPath={row?.image_path} initialUrl={url} initialWidth={row?.image_width} initialHeight={row?.image_height} hint={img.hint} />
              <FocusPicker initial={row?.focus ?? "center"} image={url} />
              <div className="flex flex-wrap items-center gap-4 md:col-span-2">
                <button className="rounded-full bg-honey px-6 py-2.5 text-sm font-medium text-black hover:bg-white">Save portrait</button>
                {row?.image_path && <button name="clear" value="1" className="text-sm text-white/60 underline underline-offset-4 hover:text-white">Remove photo</button>}
              </div>
            </Section>
          </form>
        );
      })}
      <form id="text" action={saveAboutText} className="scroll-mt-6">
        <h2 className="mt-10 mb-4 font-h2 text-2xl">The words</h2>
        <p className="mb-6 max-w-2xl text-sm text-white/60">
          Leave a box empty to bring back the original wording. In the short lines, wrap words in <code className="text-honey">*stars*</code> to
          highlight them and <code className="text-honey">~tildes~</code> to fade them.
        </p>

        <Section title="Hello (top of the page)">
          <Field label="Big headline" hint={`New line = line break · ${marks}`}>
            <textarea name="headline" rows={2} defaultValue={a.headline} className={inputCls} />
          </Field>
          <Field label="Caption on the portrait">
            <input name="caption" defaultValue={a.caption} className={inputCls} />
          </Field>
          <Field label="Intro paragraph" wide>
            <textarea name="intro" rows={3} defaultValue={a.intro} className={inputCls} />
          </Field>
        </Section>

        <Section title="Big line">
          <Field label="Line across the page" hint={marks} wide>
            <textarea name="bigLine" rows={2} defaultValue={a.bigLine} className={inputCls} />
          </Field>
        </Section>

        <Section title="The story">
          <Field label="Small label">
            <input name="storyKicker" defaultValue={a.storyKicker} className={inputCls} />
          </Field>
          <Field label="Heading" hint={`New line = line break · *word* = italic`}>
            <textarea name="storyHeading" rows={2} defaultValue={a.storyHeading} className={inputCls} />
          </Field>
          <Field label="Story" hint="Blank line = new paragraph" wide>
            <textarea name="story" rows={12} defaultValue={a.story} className={`${inputCls} leading-relaxed`} />
          </Field>
          <Field label="Closing line (big italic)" hint={marks} wide>
            <input name="storyClosing" defaultValue={a.storyClosing} className={inputCls} />
          </Field>
        </Section>

        <Section title="Quick facts (yellow panel)">
          <Field label="Small label">
            <input name="factsKicker" defaultValue={a.factsKicker} className={inputCls} />
          </Field>
          <Field label="Heading">
            <input name="factsHeading" defaultValue={a.factsHeading} className={inputCls} />
          </Field>
          <Field label="Facts" hint="One per line, as Label: answer (up to 12)" wide>
            <textarea name="facts" rows={7} defaultValue={factsToText(a.facts)} className={inputCls} />
          </Field>
        </Section>

        <Section title="Not sorry for">
          <Field label="Heading" hint={marks}>
            <input name="sorryHeading" defaultValue={a.sorryHeading} className={inputCls} />
          </Field>
          <Field label="Line under the heading">
            <input name="sorryIntro" defaultValue={a.sorryIntro} className={inputCls} />
          </Field>
          <Field label="The list" hint="One per line (up to 12)" wide>
            <textarea name="sorry" rows={6} defaultValue={a.sorry.join("\n")} className={inputCls} />
          </Field>
        </Section>

        <Section title="Three boxes">
          {a.cards.map((c, i) => (
            <div key={i} className="space-y-3 md:col-span-2 md:grid md:grid-cols-[1fr_2fr] md:gap-4 md:space-y-0">
              <Field label={`Box ${i + 1} title`}>
                <input name={`card${i}_t`} defaultValue={c.t} className={inputCls} />
              </Field>
              <Field label="Text">
                <textarea name={`card${i}_d`} rows={3} defaultValue={c.d} className={inputCls} />
              </Field>
            </div>
          ))}
        </Section>

        <Section title="Sign-off">
          <Field label="Last line above the buttons" hint={marks} wide>
            <input name="ctaLine" defaultValue={a.ctaLine} className={inputCls} />
          </Field>
        </Section>

        <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-4 border-t border-white/10 bg-black/90 px-4 py-4 backdrop-blur">
          <button className="rounded-full bg-honey px-8 py-3 font-medium text-black hover:bg-white">Save text</button>
          <button name="reset" value="1" className="text-sm text-white/60 underline underline-offset-4 hover:text-white">Reset to the original text</button>
        </div>
      </form>
    </>
  );
}
