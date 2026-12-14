import Link from "next/link";
import { notFound } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import { imageUrl } from "@/lib/supabase/public";
import { toLocalInput } from "@/lib/dates";
import { deleteRoom, movePainting, saveRoom } from "@/app/admin/actions";
import { floorStyles, frameStyles, wallStyles } from "@/lib/painting";
import { Field, Notice, PageHead, ReleaseFields, SaveBar, Section, inputCls } from "@/components/admin/ui";

export default async function RoomEdit({ params, searchParams }: PageProps<"/admin/rooms/[id]">) {
  const { id } = await params;
  const isNew = id === "new";
  const supabase = await serverClient();
  const { data: room } = isNew ? { data: null } : await supabase.from("collections").select("*").eq("id", id).maybeSingle();
  if (!isNew && !room) notFound();
  const { data: works } = isNew
    ? { data: [] }
    : await supabase.from("paintings").select("id, kind, title, number, image_path, status").eq("collection_id", id).order("sort_order").order("created_at");
  const { count } = await supabase.from("collections").select("id", { count: "exact", head: true });

  return (
    <>
      <PageHead title={isNew ? "New room" : room!.name}>
        <Link href="/admin/rooms" className="underline underline-offset-4">← All rooms</Link>
        {!isNew && <> · <Link href={`/gallery?room=${room!.slug}`} className="underline underline-offset-4">Walk this room</Link></>}
      </PageHead>
      <Notice searchParams={await searchParams} />

      <form action={saveRoom}>
        <input type="hidden" name="id" value={room?.id ?? ""} />
        <Section title="Room">
          <Field label="Name" hint="Shown on the far wall and in the room list.">
            <input name="name" required defaultValue={room?.name ?? ""} className={inputCls} />
          </Field>
          <Field label="Order" hint="1 = the first room visitors enter.">
            <input name="sort_order" type="number" min={0} defaultValue={room?.sort_order ?? (count ?? 0) + 1} className={inputCls} />
          </Field>
          <Field label="Introduction" hint="One line under the room name." wide>
            <input name="intro" defaultValue={room?.intro ?? ""} className={inputCls} />
          </Field>
          <Field label="Wall finish" hint="You can also try finishes live in the gallery's Style menu.">
            <select name="wall_style" defaultValue={room?.wall_style ?? "plaster"} className={inputCls}>
              {wallStyles.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
            </select>
          </Field>
          <Field label="Frames" hint="Used for every work in the room unless a painting sets its own.">
            <select name="frame_style" defaultValue={room?.frame_style ?? "black"} className={inputCls}>
              {frameStyles.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-3 self-end pb-3 text-sm">
            <input type="checkbox" name="honeycomb" defaultChecked={room?.honeycomb ?? true} className="h-4 w-4 accent-honey" />
            Honeycomb pattern on both end walls
          </label>
          <Field label="Wall colour">
            <input name="wall_colour" type="color" defaultValue={room?.wall_colour ?? "#efe9df"} className="h-11 w-24 rounded-lg border border-white/20" />
          </Field>
          <Field label="Floor">
            <select name="floor_style" defaultValue={room?.floor_style ?? "marble"} className={inputCls}>
              {floorStyles.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </Field>
          <Field label="Web address" hint="Leave empty to make one from the name.">
            <input name="slug" defaultValue={room?.slug ?? ""} className={inputCls} />
          </Field>
        </Section>
        <ReleaseFields publicFrom={toLocalInput(room?.public_from)} membersFrom={toLocalInput(room?.members_from)} />
        <SaveBar deleteAction={isNew ? undefined : deleteRoom} id={room?.id} what="this room (its works stay, unassigned)" />
      </form>

      {!isNew && (
        <section className="mt-10">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-serif text-2xl">Hanging order</h2>
            <span className="flex gap-4 text-sm">
              <Link href={`/admin/paintings/new?room=${room!.id}`} className="underline underline-offset-4">+ Add a painting</Link>
              <Link href={`/admin/paintings/new?room=${room!.id}&kind=photo`} className="underline underline-offset-4">+ Add a photo</Link>
            </span>
          </div>
          <p className="mb-4 text-sm opacity-70">Works hang alternately on the left and right walls, front to back.</p>
          <ol className="space-y-2">
            {(works ?? []).map((w, i) => (
              <li key={w.id} className="flex items-center gap-4 rounded-xl bg-white/[0.04] ring-1 ring-white/10 p-3">
                <span className="w-6 text-center text-sm opacity-50">{i + 1}</span>
                {w.image_path && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl(w.image_path)!} alt="" className="h-12 w-12 rounded object-cover" />
                )}
                <Link href={`/admin/paintings/${w.id}`} className="flex-1 hover:underline">{w.title}{w.kind === "photo" && <span className="ml-2 text-xs text-honey">Photo</span>}{w.kind === "box_art" && <span className="ml-2 text-xs text-honey">Box Art</span>}{w.kind === "framed" && <span className="ml-2 text-xs text-honey">Framed</span>}{w.kind === "object_art" && <span className="ml-2 text-xs text-honey">Object Art</span>}</Link>
                <span className="text-xs opacity-60">{i % 2 === 0 ? "Left wall" : "Right wall"}</span>
                <form action={movePainting} className="flex gap-1">
                  <input type="hidden" name="id" value={w.id} />
                  <input type="hidden" name="room_id" value={room!.id} />
                  <button name="dir" value="up" disabled={i === 0} className="rounded-lg px-2 py-1 hover:bg-white/10 disabled:opacity-20" aria-label="Move earlier">↑</button>
                  <button name="dir" value="down" disabled={i === (works?.length ?? 0) - 1} className="rounded-lg px-2 py-1 hover:bg-white/10 disabled:opacity-20" aria-label="Move later">↓</button>
                </form>
              </li>
            ))}
            {(works ?? []).length === 0 && <li className="rounded-xl bg-white/[0.04] ring-1 ring-white/10 p-5 text-sm opacity-60">No works in this room yet.</li>}
          </ol>
        </section>
      )}
    </>
  );
}
