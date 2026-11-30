"use client";

import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { MAX_EXTRA_IMAGES, type ExtraImage } from "@/lib/extra-images";
import { resize } from "./ImageUpload";

type Item = ExtraImage & { preview: string };

/**
 * Extra photos for a painting or product: upload several at once, reorder, remove.
 * Writes the list as JSON into a hidden "extra_images" field; nothing is kept until Save.
 */
export function ExtraImages({ folder, initial }: { folder: string; initial: (ExtraImage & { url: string | null })[] }) {
  const [items, setItems] = useState<Item[]>(initial.map(({ url, ...x }) => ({ ...x, preview: url ?? "" })));
  const [busy, setBusy] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const room = MAX_EXTRA_IMAGES - items.length;

  async function onFiles(files: FileList) {
    const list = Array.from(files).slice(0, room);
    if (!list.length) return;
    setError(false);
    setMessage(files.length > room ? `Only the first ${room} added — ${MAX_EXTRA_IMAGES} photos max.` : "");
    setBusy((b) => b + list.length);
    for (const file of list) {
      try {
        const { blob, w, h } = await resize(file);
        const name = `${folder}/${Date.now()}-${file.name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.jpg`;
        const { error: e } = await browserClient().storage.from("artwork").upload(name, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
        if (e) throw e;
        setItems((xs) => [...xs, { path: name, width: w, height: h, preview: URL.createObjectURL(blob) }]);
        setMessage("Uploaded — remember to Save.");
      } catch (e) {
        setError(true);
        setMessage(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      } finally {
        setBusy((b) => b - 1);
      }
    }
  }

  const move = (i: number, by: number) =>
    setItems((xs) => {
      const j = i + by;
      if (j < 0 || j >= xs.length) return xs;
      const next = [...xs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const remove = (i: number) => { setItems((xs) => xs.filter((_, k) => k !== i)); setMessage("Removed — remember to Save."); setError(false); };

  return (
    <div className="md:col-span-2">
      <input type="hidden" name="extra_images" value={JSON.stringify(items.map(({ path, width, height }) => ({ path, width, height })))} />
      <div className="flex flex-wrap gap-4">
        {items.map((x, i) => (
          <div key={x.path} className="group relative h-36 w-36 overflow-hidden rounded-xl border border-white/15 bg-white/[0.04]">
            {x.preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={x.preview} alt="" className="h-full w-full object-contain" />
            ) : (
              <span className="grid h-full place-items-center text-xs opacity-50">Image</span>
            )}
            <span className="absolute top-1.5 left-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[11px] tabular-nums">{i + 2}</span>
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/75 px-1.5 py-1 text-sm">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1.5 hover:text-honey disabled:opacity-30" title="Move earlier">←</button>
              <button type="button" onClick={() => remove(i)} className="px-1.5 text-xs hover:text-[#ff7a66]" title="Remove this photo">Remove</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="px-1.5 hover:text-honey disabled:opacity-30" title="Move later">→</button>
            </div>
          </div>
        ))}
        {room > 0 && (
          <label className={`grid h-36 w-36 cursor-pointer place-items-center rounded-xl border border-dashed border-white/25 text-center text-sm hover:border-honey hover:text-honey ${busy ? "pointer-events-none opacity-60" : ""}`}>
            <span>{busy ? `Uploading ${busy}…` : <>+ Add photos<br /><span className="text-xs opacity-60">select several at once</span></>}</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/heic"
              className="sr-only"
              disabled={busy > 0}
              onChange={(e) => { if (e.target.files) onFiles(e.target.files); e.target.value = ""; }}
            />
          </label>
        )}
      </div>
      <p className="mt-3 text-xs text-white/50">
        Shown after the main photo, in this order, on the item&apos;s page — details, framed, on the wall. Up to {MAX_EXTRA_IMAGES}.
      </p>
      {message && <p className={`mt-1 text-sm ${error ? "text-[#ff7a66]" : "opacity-80"}`}>{message}</p>}
    </div>
  );
}
