"use client";

import { useEffect, useRef, useState } from "react";
import type { GalleryImage } from "@/lib/extra-images";

/**
 * The image area on a work or product page. One image: drawn exactly as before.
 * More than one: swipe sideways (phone) or click the thumbnails / arrows, which
 * slide the strip to that photo.
 */
export function ItemGallery({ main, extra = [], alt, tone = "dark" }: { main: string | null; extra?: GalleryImage[]; alt: string; tone?: "dark" | "light" }) {
  const images = [...(main ? [main] : []), ...extra.map((x) => x.src)];
  const strip = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  // keep the active thumbnail in step with swiping
  useEffect(() => {
    const el = strip.current;
    if (!el || images.length < 2) return;
    const slides = Array.from(el.children) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(slides.indexOf(e.target as HTMLElement)); }),
      { root: el, threshold: 0.6 },
    );
    slides.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [images.length]);

  if (!images.length) return null;
  const img = "max-h-[70dvh] w-auto max-w-full shadow-2xl";

  if (images.length === 1) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={images[0]} alt={alt} className={img} />;
  }

  const go = (i: number) => {
    const el = strip.current;
    const n = (i + images.length) % images.length;
    el?.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
    setActive(n);
  };
  const ring = tone === "dark" ? "ring-honey" : "ring-black";

  return (
    <div className="w-full min-w-0" role="group" aria-roledescription="carousel" aria-label={`${alt}: ${images.length} photos`}>
      <div className="relative">
        <div
          ref={strip}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onKeyDown={(e) => { if (e.key === "ArrowRight") go(active + 1); if (e.key === "ArrowLeft") go(active - 1); }}
          tabIndex={0}
        >
          {images.map((src, i) => (
            <div key={src + i} className="grid w-full shrink-0 snap-center place-items-center" aria-label={`Photo ${i + 1} of ${images.length}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={i === 0 ? alt : `${alt}, photo ${i + 1}`} loading={i === 0 ? "eager" : "lazy"} className={img} />
            </div>
          ))}
        </div>
        <button type="button" onClick={() => go(active - 1)} aria-label="Previous photo"
          className="absolute top-1/2 left-1 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/80 md:grid">←</button>
        <button type="button" onClick={() => go(active + 1)} aria-label="Next photo"
          className="absolute top-1/2 right-1 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/80 md:grid">→</button>
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {images.map((src, i) => (
          <button key={src + i} type="button" onClick={() => go(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === active}
            className={`h-14 w-14 overflow-hidden rounded-md transition md:h-16 md:w-16 ${i === active ? `ring-2 ${ring} opacity-100` : "opacity-55 hover:opacity-100"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
