import { Fragment, type ReactNode } from "react";

/**
 * About page copy (Studio → About page). Stored in `site_settings` (key "about").
 * Anything left blank falls back to the original wording below.
 *
 * Inline marks used in the short lines:
 *   *word*  → highlighted (honey italic, or just italic in some headings)
 *   ~word~  → faded
 *   new line → line break (headings only)
 */

export type AboutFact = { k: string; v: string };
export type AboutCard = { t: string; d: string };

export type AboutCopy = {
  headline: string;
  intro: string;
  caption: string;
  bigLine: string;
  storyKicker: string;
  storyHeading: string;
  story: string;
  storyClosing: string;
  factsKicker: string;
  factsHeading: string;
  facts: AboutFact[];
  sorryHeading: string;
  sorryIntro: string;
  sorry: string[];
  cards: AboutCard[];
  ctaLine: string;
};

export const DEFAULT_ABOUT: AboutCopy = {
  headline: "Hello,\nI'm *Jane.*",
  intro:
    "I paint the bits of life people usually tidy away. The look across a bar. The bed you didn't make. The coffee that went cold because the conversation was better.",
  caption: "Caught mid-mischief.",
  bigLine: "Every piece holds a memory. ~Some of them~ *I probably shouldn't tell you about.*",
  storyKicker: "The story so far",
  storyHeading: "Bee-hind\nthe *name.*",
  story: `Everyone called me Bee long before I picked up a brush. Busy, a bit buzzy, and quite capable of a sting if you push your luck. The name stuck. So did the habit of collecting moments other people forget.

I don't paint from a grand plan. I paint from a feeling that won't leave me alone: a smell of coffee, a scrap of lace, a song that was playing when something happened. The canvas is where I finally let it out. Sometimes it comes out pretty. Often it comes out cheeky. It always comes out honest.

There are coffee cups in a lot of my work. That's not an accident. Coffee is where the good conversations happen — the confessions, the gossip, the “you'll never guess what he said”. If you look closely, most of my paintings are eavesdropping.`,
  storyClosing: "Never going to be everyone's cup of tea. More of an *espresso* girl.",
  factsKicker: "The short version",
  factsHeading: "Jane, in a hurry.",
  facts: [
    { k: "Coffee", v: "Espresso. Double. Don't talk to me first." },
    { k: "Paints with", v: "Oils, acrylics, whatever's closest, occasionally her fingers" },
    { k: "Studio soundtrack", v: "Loud. Then louder." },
    { k: "Favourite colour", v: "Pink. Obviously. Look around." },
    { k: "Can't paint without", v: "A memory she can't quite shake" },
    { k: "Will never paint", v: "Anything polite enough for a dentist's waiting room" },
  ],
  sorryHeading: "Things I'm *not* sorry for.",
  sorryIntro: "A short list. It gets longer every time someone says “you can't paint that”.",
  sorry: [
    "For the lace that shows a little more than it should.",
    "For painting the morning after, not the night before.",
    "For leaving the drips in. They were there. So was I.",
    "For the titles. Especially the titles.",
    "For never being everyone's cup of tea.",
  ],
  cards: [
    { t: "Come closer", d: "The best bits are small. A smudge of lipstick on a cup, a word hidden in the lace. Lean in — I painted them for the people who do." },
    { t: "One of one", d: "Every original exists once. When it's gone, it's gone. Prints are for the ones who missed out (and the ones who want it in every room)." },
    { t: "Join the Hive", d: "Members see new work first, get first dibs on originals and an invite when I throw open the studio doors. Usually with wine." },
  ],
  ctaLine: "Go on then. *Have a nosy.*",
};

const LONG = 4000;
const SHORT = 300;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r/g, "").trim().slice(0, max) : "");

export function normaliseAbout(v: unknown): AboutCopy {
  const o = (v && typeof v === "object" ? v : {}) as Partial<Record<keyof AboutCopy, unknown>>;
  const pick = (key: keyof AboutCopy, max = SHORT) => str(o[key], max) || (DEFAULT_ABOUT[key] as string);

  const facts = Array.isArray(o.facts)
    ? o.facts.map((f) => ({ k: str((f as AboutFact)?.k, 60), v: str((f as AboutFact)?.v, SHORT) })).filter((f) => f.k && f.v).slice(0, 12)
    : [];
  const sorry = Array.isArray(o.sorry) ? o.sorry.map((l) => str(l, SHORT)).filter(Boolean).slice(0, 12) : [];
  const cards = DEFAULT_ABOUT.cards.map((def, i) => {
    const c = Array.isArray(o.cards) ? (o.cards[i] as AboutCard | undefined) : undefined;
    return { t: str(c?.t, 60) || def.t, d: str(c?.d, 600) || def.d };
  });

  return {
    headline: pick("headline"),
    intro: pick("intro", 1200),
    caption: pick("caption", 80),
    bigLine: pick("bigLine"),
    storyKicker: pick("storyKicker", 60),
    storyHeading: pick("storyHeading", 120),
    story: pick("story", LONG),
    storyClosing: pick("storyClosing"),
    factsKicker: pick("factsKicker", 60),
    factsHeading: pick("factsHeading", 120),
    facts: facts.length ? facts : DEFAULT_ABOUT.facts,
    sorryHeading: pick("sorryHeading", 120),
    sorryIntro: pick("sorryIntro"),
    sorry: sorry.length ? sorry : DEFAULT_ABOUT.sorry,
    cards,
    ctaLine: pick("ctaLine"),
  };
}

/** "Label: value" per line ⇄ facts list (used by the Studio form). */
export const factsToText = (f: AboutFact[]) => f.map((x) => `${x.k}: ${x.v}`).join("\n");
export const textToFacts = (t: string): AboutFact[] =>
  t.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(":");
    return i > 0 ? { k: l.slice(0, i).trim(), v: l.slice(i + 1).trim() } : { k: l, v: "" };
  });

/**
 * Renders the inline marks: *highlight*, ~faded~ and (if `breaks`) new lines as <br />.
 * Plain text only — nothing is injected as HTML.
 */
export function Marked({ text, accent = "text-honey italic", breaks = false }: { text: string; accent?: string; breaks?: boolean }) {
  const lines = breaks ? text.split("\n") : [text.replace(/\n+/g, " ")];
  return (
    <>
      {lines.map((line, li) => (
        <Fragment key={li}>
          {li > 0 && <br />}
          {line.split(/(\*[^*]+\*|~[^~]+~)/g).filter(Boolean).map((part, i): ReactNode => {
            if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <span key={i} className={accent}>{part.slice(1, -1)}</span>;
            if (part.startsWith("~") && part.endsWith("~") && part.length > 2) return <span key={i} className="text-white/50">{part.slice(1, -1)}</span>;
            return <Fragment key={i}>{part}</Fragment>;
          })}
        </Fragment>
      ))}
    </>
  );
}
