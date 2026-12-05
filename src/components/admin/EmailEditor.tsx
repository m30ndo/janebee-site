"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { htmlToText, renderSample, type MergeTag } from "@/lib/email-render";
import { inputCls } from "./ui";

type Tab = "visual" | "html" | "text" | "preview";

export type EditorInitial = { subject: string; preheader: string; html: string; text: string; text_auto: boolean; use_frame: boolean };

const BTN_STYLE =
  "display:inline-block;background:#ee3f8c;color:#000000;text-decoration:none;font-weight:bold;font-size:13px;letter-spacing:3px;text-transform:uppercase;padding:16px 28px";
const SWATCHES = [
  { name: "White", value: "#ffffff" },
  { name: "Acid pink", value: "#ee3f8c" },
  { name: "Honey yellow", value: "#f6c90e" },
  { name: "Wing grey", value: "#939598" },
];
const BLOCKS = [
  { tag: "p", label: "Paragraph" },
  { tag: "h1", label: "Big heading" },
  { tag: "h2", label: "Heading" },
  { tag: "h3", label: "Pink label" },
  { tag: "blockquote", label: "Quote" },
];
const isFullDoc = (h: string) => /<(html|head|body)[\s>]/i.test(h);

/**
 * The Studio email editor: Visual (word-processor style), HTML (the raw code),
 * Plain text (for inboxes without HTML) and Preview (exactly what lands, with sample data).
 * Everything posts with the surrounding form as subject, preheader, html, text, text_auto, use_frame.
 */
export function EmailEditor({ initial, tags, unsubscribe = false, disabled = false }: { initial: EditorInitial; tags: MergeTag[]; unsubscribe?: boolean; disabled?: boolean }) {
  const [subject, setSubject] = useState(initial.subject);
  const [preheader, setPreheader] = useState(initial.preheader);
  const [html, setHtml] = useState(initial.html);
  const [text, setText] = useState(initial.text || htmlToText(initial.html));
  const [textAuto, setTextAuto] = useState(initial.text_auto);
  const [useFrame, setUseFrame] = useState(initial.use_frame);
  const [tab, setTab] = useState<Tab>(isFullDoc(initial.html) ? "html" : "visual");
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [busy, setBusy] = useState("");
  const canvas = useRef<HTMLDivElement>(null);
  const saved = useRef<Range | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const visualOk = !isFullDoc(html);

  // put the HTML into the visual canvas whenever we arrive on the Visual tab
  useEffect(() => {
    if (tab === "visual" && canvas.current && canvas.current.innerHTML !== html) canvas.current.innerHTML = html;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const autoText = useMemo(() => htmlToText(html), [html]);
  const preview = useMemo(
    () => renderSample({ subject, preheader, html, text: textAuto ? "" : text, text_auto: textAuto, use_frame: useFrame }, tags, unsubscribe),
    [subject, preheader, html, text, textAuto, useFrame, tags, unsubscribe],
  );

  /* ---------------------------------------------------------- visual editing */

  const sync = () => canvas.current && setHtml(canvas.current.innerHTML);
  const remember = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && canvas.current?.contains(sel.anchorNode)) saved.current = sel.getRangeAt(0).cloneRange();
  };
  const restore = () => {
    canvas.current?.focus();
    const sel = window.getSelection();
    if (saved.current && sel) { sel.removeAllRanges(); sel.addRange(saved.current); }
  };
  const cmd = (name: string, value?: string) => {
    restore();
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(name, false, value);
    remember();
    sync();
  };
  const insert = (h: string) => cmd("insertHTML", h);

  function addLink() {
    remember();
    const url = window.prompt("Link to (https://…, /members/…, or mailto:…)", "https://");
    if (!url || url === "https://") return;
    const href = url.startsWith("/") ? `{{site_url}}${url}` : url;
    if (saved.current && !saved.current.collapsed) cmd("createLink", href);
    else insert(`<a href="${attr(href)}">${escText(url)}</a>&nbsp;`);
  }

  function addButton() {
    remember();
    const label = window.prompt("Button words", "See it first");
    if (!label) return;
    const url = window.prompt("Button goes to (https://… or /members/…)", "/gallery");
    if (!url) return;
    const href = url.startsWith("/") ? `{{site_url}}${url}` : url;
    insert(`<p><a href="${attr(href)}" style="${BTN_STYLE}">${escText(label)}</a></p><p><br></p>`);
  }

  function addImageUrl() {
    remember();
    const url = window.prompt("Image address (https://…)", "https://");
    if (url && url !== "https://") insert(`<p><img src="${attr(url)}" alt="" width="560" style="display:block;width:100%;max-width:560px;height:auto;border:0"></p>`);
  }

  async function uploadImage(file: File) {
    setBusy("Uploading image…");
    try {
      const { blob, ext, type } = await shrink(file);
      const name = uploadName(file, ext);
      const { error } = await browserClient().storage.from("artwork").upload(name, blob, { contentType: type, cacheControl: "31536000", upsert: false });
      if (error) throw error;
      const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/artwork/${name}`;
      const alt = window.prompt("Describe the picture in a few words (for screen readers and blocked images)", "") ?? "";
      insert(`<p><img src="${attr(url)}" alt="${attr(alt)}" width="560" style="display:block;width:100%;max-width:560px;height:auto;border:0"></p>`);
      setBusy("");
    } catch (e) {
      setBusy(`Upload failed: ${e instanceof Error ? e.message : "try again"}`);
    }
  }

  function addTag(t: MergeTag) {
    if (tab !== "visual") {
      setHtml((h) => h + (t.html ? `\n<div>{{${t.tag}}}</div>` : `{{${t.tag}}}`));
      return;
    }
    insert(t.html ? `<div>{{${t.tag}}}</div><p><br></p>` : `{{${t.tag}}}`);
  }

  /* ---------------------------------------------------------- render */

  const tabBtn = (t: Tab, label: string) => (
    <button
      type="button"
      onClick={() => { if (tab === "visual") sync(); setTab(t); }}
      className={`rounded-full px-4 py-2 text-sm ${tab === t ? "bg-honey font-medium text-black" : "text-white/70 hover:text-white"}`}
    >
      {label}
    </button>
  );

  return (
    <fieldset disabled={disabled} className="space-y-5">
      <input type="hidden" name="html" value={html} />
      <input type="hidden" name="text" value={textAuto ? autoText : text} />
      <input type="hidden" name="text_auto" value={textAuto ? "1" : "0"} />
      <input type="hidden" name="use_frame" value={useFrame ? "1" : "0"} />

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-sm font-medium text-white/90">Subject line</span>
          <input name="subject" required maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} className={inputCls} />
          <span className="mt-1 block text-xs text-white/50">Merge tags work here too, e.g. {"{{first_name}}"}.</span>
        </label>
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-sm font-medium text-white/90">Preview text</span>
          <input name="preheader" maxLength={200} value={preheader} onChange={(e) => setPreheader(e.target.value)} className={inputCls} placeholder="The grey line shown after the subject in most inboxes" />
        </label>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-2">
          <div className="flex flex-wrap gap-1">
            {tabBtn("visual", "Visual")}
            {tabBtn("html", "HTML")}
            {tabBtn("text", "Plain text")}
            {tabBtn("preview", "Preview")}
          </div>
          <label className="flex items-center gap-2 px-2 text-xs text-white/70">
            <input type="checkbox" checked={useFrame} onChange={(e) => setUseFrame(e.target.checked)} className="h-4 w-4 accent-[#ee3f8c]" />
            Wrap in the Jane Bee frame (logo, black background, footer)
          </label>
        </div>

        {/* merge tags: available on every editing tab */}
        {tab !== "preview" && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 px-3 py-2 text-xs">
            <span className="mr-1 text-white/50">Insert:</span>
            {tags.map((t) => (
              <button key={t.tag} type="button" onMouseDown={(e) => { e.preventDefault(); if (tab === "visual") remember(); }} onClick={() => addTag(t)}
                title={`{{${t.tag}}}`} className="rounded-full border border-white/15 px-2.5 py-1 text-white/80 hover:border-honey hover:text-honey">
                {t.label}
              </button>
            ))}
            <span className="ml-1 text-white/40">Fallback: {"{{first_name|there}}"}</span>
          </div>
        )}

        {tab === "visual" && (visualOk ? (
          <>
            <Toolbar
              onBlock={(t) => cmd("formatBlock", t)}
              cmd={cmd}
              onLink={addLink}
              onButton={addButton}
              onImageUpload={() => { remember(); fileInput.current?.click(); }}
              onImageUrl={addImageUrl}
            />
            <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); e.target.value = ""; }} />
            {busy && <p className="px-4 pt-3 text-xs text-honey">{busy}</p>}
            <div className="p-3 md:p-5">
              <div className="mx-auto max-w-[620px] rounded-xl bg-black p-6 ring-1 ring-white/10 md:p-8">
                <div
                  ref={canvas}
                  contentEditable={!disabled}
                  suppressContentEditableWarning
                  onInput={sync}
                  onBlur={() => { remember(); sync(); }}
                  onKeyUp={remember}
                  onMouseUp={remember}
                  className="jb-email-canvas min-h-[320px] outline-none"
                />
              </div>
            </div>
          </>
        ) : (
          <div className="p-6 text-sm text-white/70">
            This email is a complete HTML document (it has its own &lt;html&gt;/&lt;body&gt;), so edit it on the <button type="button" className="text-honey underline" onClick={() => setTab("html")}>HTML tab</button> and check it on Preview.
          </div>
        ))}

        {tab === "html" && (
          <div className="p-3 md:p-5">
            <p className="mb-2 text-xs text-white/50">
              {useFrame ? "This is the content that sits inside the Jane Bee frame. Paste in your own design here if you like." : "Frame off: this is the whole email. Paste a complete HTML email (with inline styles) here."}
            </p>
            <textarea
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              spellCheck={false}
              rows={22}
              className={`${inputCls} font-mono text-[13px] leading-relaxed`}
            />
          </div>
        )}

        {tab === "text" && (
          <div className="p-3 md:p-5">
            <label className="mb-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={textAuto} onChange={(e) => { if (!e.target.checked) setText(autoText); setTextAuto(e.target.checked); }} className="h-4 w-4 accent-[#ee3f8c]" />
              Write the plain-text version from the design automatically
            </label>
            <textarea
              value={textAuto ? autoText : text}
              onChange={(e) => setText(e.target.value)}
              readOnly={textAuto}
              rows={18}
              className={`${inputCls} font-mono text-[13px] leading-relaxed ${textAuto ? "opacity-70" : ""}`}
            />
            <p className="mt-2 text-xs text-white/50">Some people (and some spam filters) only see this version. Untick the box to write your own.</p>
          </div>
        )}

        {tab === "preview" && (
          <div className="p-3 md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 rounded-lg bg-white/[0.06] px-4 py-2.5 text-sm">
                <span className="font-medium">{preview.subject || "(no subject)"}</span>
                {preheader && <span className="text-white/50"> — {preheader}</span>}
              </div>
              <div className="flex gap-1 rounded-full bg-white/[0.06] p-1 text-xs">
                {(["desktop", "phone"] as const).map((d) => (
                  <button key={d} type="button" onClick={() => setDevice(d)} className={`rounded-full px-3 py-1.5 capitalize ${device === d ? "bg-white text-black" : "text-white/70"}`}>{d}</button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl bg-neutral-800 p-4">
              <iframe title="Email preview" sandbox="" srcDoc={preview.html} className="mx-auto block h-[720px] rounded-lg bg-black" style={{ width: device === "phone" ? 375 : 680 }} />
            </div>
            <p className="mt-2 text-xs text-white/50">Shown with sample details (Sam, a made-up order or event). Use “Send me a test” to see it in a real inbox.</p>
          </div>
        )}
      </div>

      <style>{CANVAS_CSS}</style>
    </fieldset>
  );
}

/* ------------------------------------------------------------------ toolbar */

function Toolbar({ onBlock, cmd, onLink, onButton, onImageUpload, onImageUrl }: {
  onBlock: (tag: string) => void; cmd: (c: string, v?: string) => void;
  onLink: () => void; onButton: () => void; onImageUpload: () => void; onImageUrl: () => void;
}) {
  const b = "grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm text-white/80 hover:bg-white/10 hover:text-white";
  const keep = (e: React.MouseEvent) => e.preventDefault(); // keep the text selection when clicking a tool
  const sep = <span className="mx-1 h-6 w-px bg-white/10" />;
  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-white/10 bg-neutral-950/95 px-2 py-1.5 backdrop-blur">
      <select
        aria-label="Text style"
        defaultValue=""
        onChange={(e) => { if (e.target.value) onBlock(e.target.value); e.target.value = ""; }}
        className="h-9 rounded-lg border border-white/15 bg-neutral-900 px-2 text-sm text-white"
      >
        <option value="" disabled>Text style…</option>
        {BLOCKS.map((x) => <option key={x.tag} value={x.tag}>{x.label}</option>)}
      </select>
      {sep}
      <button type="button" onMouseDown={keep} onClick={() => cmd("bold")} className={`${b} font-bold`} title="Bold">B</button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("italic")} className={`${b} italic`} title="Italic">I</button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("underline")} className={`${b} underline`} title="Underline">U</button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("strikeThrough")} className={`${b} line-through`} title="Strike through">S</button>
      {sep}
      {SWATCHES.map((s) => (
        <button key={s.value} type="button" onMouseDown={keep} onClick={() => cmd("foreColor", s.value)} className={b} title={`Colour: ${s.name}`}>
          <span className="h-4 w-4 rounded-full ring-1 ring-white/30" style={{ background: s.value }} />
        </button>
      ))}
      <label className={`${b} cursor-pointer`} title="Any colour">
        <span className="text-xs">+</span>
        <input type="color" className="sr-only" onChange={(e) => cmd("foreColor", e.target.value)} />
      </label>
      {sep}
      <button type="button" onMouseDown={keep} onClick={() => cmd("justifyLeft")} className={b} title="Align left"><Icon d="M4 6h16M4 12h10M4 18h14" /></button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("justifyCenter")} className={b} title="Centre"><Icon d="M4 6h16M7 12h10M5 18h14" /></button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("justifyRight")} className={b} title="Align right"><Icon d="M4 6h16M10 12h10M6 18h14" /></button>
      {sep}
      <button type="button" onMouseDown={keep} onClick={() => cmd("insertUnorderedList")} className={b} title="Bullet list"><Icon d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("insertOrderedList")} className={b} title="Numbered list"><span className="text-xs">1.</span></button>
      {sep}
      <button type="button" onMouseDown={keep} onClick={onLink} className={b} title="Link"><Icon d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("unlink")} className={`${b} text-xs`} title="Remove link">unlink</button>
      <button type="button" onMouseDown={keep} onClick={onButton} className={`${b} text-xs`} title="Pink button"><span className="rounded bg-honey px-2 py-0.5 text-[10px] font-bold tracking-wider text-black">BUTTON</span></button>
      <button type="button" onMouseDown={keep} onClick={onImageUpload} className={b} title="Upload a picture"><Icon d="M4 5h16v14H4zM4 15l4-4 5 5M14 13l2-2 4 4M15.5 8.5h.01" /></button>
      <button type="button" onMouseDown={keep} onClick={onImageUrl} className={`${b} text-xs`} title="Picture from a web address">img url</button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("insertHorizontalRule")} className={b} title="Divider line"><Icon d="M4 12h16" /></button>
      {sep}
      <button type="button" onMouseDown={keep} onClick={() => cmd("removeFormat")} className={`${b} text-xs`} title="Clear formatting">clear</button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("undo")} className={b} title="Undo"><Icon d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></button>
      <button type="button" onMouseDown={keep} onClick={() => cmd("redo")} className={b} title="Redo"><Icon d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" /></button>
    </div>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

/* ------------------------------------------------------------------ helpers */

const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const escText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const uploadName = (file: File, ext: string) =>
  `emails/${Date.now()}-${file.name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${ext}`;

/** Emails don't need giant photos: max 1200px wide JPEG (GIFs kept, PNGs stay PNG). */
async function shrink(file: File): Promise<{ blob: Blob; ext: string; type: string }> {
  if (file.type === "image/gif") {
    if (file.size > 5 * 1024 * 1024) throw new Error("That GIF is over 5 MB — too heavy for email.");
    return { blob: file, ext: "gif", type: "image/gif" };
  }
  const png = file.type === "image/png";
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bmp.width);
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const type = png ? "image/png" : "image/jpeg";
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't read that image"))), type, 0.85));
  return { blob, ext: png ? "png" : "jpg", type };
}

/** The canvas looks like the email: black, white text, pink links. */
const CANVAS_CSS = `
.jb-email-canvas{color:#e6e6e6;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6}
.jb-email-canvas p{margin:0 0 16px}
.jb-email-canvas h1{margin:0 0 20px;font-family:Georgia,serif;font-size:34px;line-height:1.1;font-weight:300;color:#fff}
.jb-email-canvas h2{margin:28px 0 14px;font-family:Georgia,serif;font-size:26px;line-height:1.2;font-weight:300;color:#fff}
.jb-email-canvas h3{margin:24px 0 10px;font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#ee3f8c}
.jb-email-canvas a{color:#ee3f8c;text-decoration:underline}
.jb-email-canvas ul{list-style:disc;padding-left:22px;margin:0 0 16px}
.jb-email-canvas ol{list-style:decimal;padding-left:22px;margin:0 0 16px}
.jb-email-canvas li{margin:0 0 6px}
.jb-email-canvas img{max-width:100%;height:auto}
.jb-email-canvas hr{border:0;border-top:1px solid #333;margin:28px 0}
.jb-email-canvas blockquote{margin:0 0 16px;padding:4px 0 4px 18px;border-left:3px solid #ee3f8c;font-family:Georgia,serif;font-size:20px;line-height:1.4;color:#fff}
.jb-email-canvas:empty:before{content:"Start writing…";color:#666}
`;
