import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { PageBackground } from "@/components/PageBackground";
import { Reveal } from "@/components/Reveal";
import { getSiteImages } from "@/lib/site-images";
import { getAbout } from "@/lib/settings";
import { Marked } from "@/lib/about";
import { img } from "@/lib/img";

export const metadata: Metadata = pageMeta({ path: "/about", title: "About Jane Bee, artist", description: "Meet Jane Bee, the UK artist painting coffee cups, lace, lipstick and the little moments everyone else forgets — in oils, acrylics and occasionally fingers." });

/** About Jane. All the words are edited in Studio → About page (defaults in lib/about). */

export default async function AboutPage() {
  const [images, a] = await Promise.all([getSiteImages(), getAbout()]);
  const portrait = images["about-portrait"];
  return (
    <div>
      <PageBackground page="about" />

      {/* hello */}
      <section className="relative overflow-hidden px-6 pt-12 pb-20 md:px-12 md:pt-16 md:pb-28">
        <span className="pointer-events-none absolute -top-32 -left-24 h-[30rem] w-[30rem] rounded-full bg-honey/15 blur-3xl" />
        <div className="relative grid gap-12 md:grid-cols-[1.2fr_1fr] md:items-start">
          <div className="stagger">
            <h1 className="font-title text-[16vw] leading-[0.88] font-light tracking-tight md:text-[8.5rem]">
              <Marked text={a.headline} breaks />
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/85">
              {a.intro}
            </p>
          </div>
          <div className="relative">
            {portrait?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img {...img(portrait.image, "(min-width: 768px) 40vw, 100vw", 1200)} alt="Jane Bee" className="aspect-[4/5] w-full object-cover" style={{ objectPosition: portrait.focus }} />
            ) : (
              <div className="grid aspect-[4/5] place-items-center border border-white/10 bg-white/[0.04] text-sm text-white/40">Portrait of Jane — add it in Studio → About page</div>
            )}
            <p className="brush-bg absolute -bottom-6 -left-4 rotate-[-4deg] px-8 py-4 font-hand text-2xl text-black md:-left-10 md:text-3xl">
              {a.caption}
            </p>
          </div>
        </div>
      </section>

      {/* big line */}
      <section className="border-y border-white/10 px-6 py-16 md:px-12 md:py-24">
        <Reveal>
          <p className="mx-auto max-w-5xl text-center font-serif text-4xl leading-[1.1] font-light md:text-6xl">
            <Marked text={a.bigLine} />
          </p>
        </Reveal>
      </section>

      {/* the story */}
      <section className="px-6 py-20 md:px-12 md:py-28">
        <div className="grid gap-14 md:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <p className="text-[11px] tracking-[0.3em] text-honey uppercase">{a.storyKicker}</p>
            <h2 className="mt-4 font-serif text-5xl leading-[0.95] font-light md:text-7xl">
              <Marked text={a.storyHeading} accent="italic" breaks />
            </h2>
          </Reveal>
          <Reveal className="space-y-6 text-lg leading-relaxed text-white/85" delay={120}>
            {a.story.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p, i) => (
              <p key={i} className="whitespace-pre-line">{p}</p>
            ))}
            <p className="font-serif text-3xl leading-snug text-white italic">
              <Marked text={a.storyClosing} accent="text-honey" />
            </p>
          </Reveal>
        </div>
      </section>

      {/* quick facts */}
      <section className="px-6 md:px-12">
        <Reveal className="bg-honey px-6 py-14 text-black md:px-14 md:py-20">
          <p className="text-[11px] font-semibold tracking-[0.3em] uppercase">{a.factsKicker}</p>
          <h2 className="mt-3 font-serif text-5xl leading-[0.95] font-light md:text-7xl">{a.factsHeading}</h2>
          <dl className="mt-12 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {a.facts.map((f, i) => (
              <div key={i} className="border-t border-black/25 pt-4">
                <dt className="text-[11px] font-semibold tracking-[0.25em] uppercase">{f.k}</dt>
                <dd className="mt-2 font-serif text-2xl leading-snug font-light">{f.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      {/* not sorry */}
      <section className="px-6 py-20 md:px-12 md:py-28">
        <div className="grid gap-12 md:grid-cols-[1fr_1.3fr]">
          <Reveal>
            <h2 className="font-serif text-5xl leading-[0.95] font-light md:text-7xl">
              <Marked text={a.sorryHeading} />
            </h2>
            <p className="mt-6 max-w-sm text-white/60">{a.sorryIntro}</p>
          </Reveal>
          <ol className="divide-y divide-white/10 border-y border-white/10">
            {a.sorry.map((line, i) => (
              <Reveal as="li" key={i} delay={i * 80} className="group flex items-baseline gap-6 py-6">
                <span className="w-8 shrink-0 text-xs text-honey tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-serif text-2xl leading-snug font-light transition-all duration-500 group-hover:translate-x-2 group-hover:text-honey group-hover:italic md:text-3xl">
                  {line}
                </span>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* how it works */}
      <section className="px-6 pb-20 md:px-12 md:pb-28">
        <div className="grid gap-px bg-white/10 md:grid-cols-3">
          {a.cards.map((c, i) => (
            <Reveal key={i} delay={i * 100} className="bg-black p-8 md:p-10">
              <p className="font-hand text-3xl text-honey">{c.t}</p>
              <p className="mt-4 leading-relaxed text-white/75">{c.d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* go on then */}
      <section className="px-6 pb-10 text-center md:px-12">
        <Reveal>
          <p className="font-serif text-4xl font-light md:text-6xl"><Marked text={a.ctaLine} /></p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/gallery" className="btn-sheen bg-honey px-9 py-4 font-medium text-black">Walk the gallery →</Link>
            <Link href="/the-hive" className="border border-white/40 px-9 py-4 font-medium transition hover:border-honey hover:text-honey">Join the Hive</Link>
            <Link href="/contact" className="border border-white/40 px-9 py-4 font-medium transition hover:border-honey hover:text-honey">Commission a piece</Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
