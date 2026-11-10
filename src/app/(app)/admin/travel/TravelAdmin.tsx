"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";
import { CoverUpload, FileUpload, fileInputClass } from "@/components/admin/MediaUpload";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { readMediaSeconds } from "@/lib/media/duration";
import { formatLyrics, formatTime, mergeTranslation, parseLyrics } from "@/lib/music/lyrics";
import {
  createTravelUploadTicket,
  deleteTravelItem,
  deleteTravelVideo,
  saveTravelChannel,
  saveTravelDestination,
  saveTravelGuide,
  saveTravelTrip,
  saveTravelVideo,
  type TravelAdminResult,
  type TravelChannelInput,
  type TravelDestinationInput,
  type TravelGuideInput,
  type TravelTripInput,
  type TravelVideoInput,
} from "@/lib/travel/admin-actions";
import { GUIDE_KINDS, TRAVEL_CATEGORIES, TRAVEL_REGIONS, flagOf, type GuideKind, type TravelCategory, type TravelChannelRow, type TravelDestinationRow, type TravelGuideRow, type TravelRegion, type TravelTripRow, type TravelVideoRow } from "@/lib/travel/types";
import { Check, Labeled, LyricsSync, textareaClass } from "../music/MusicAdmin";

type Status = { tone: "error" | "success"; text: string } | null;
const selectClass = "h-13 rounded-field border border-line bg-surface px-4 text-[15px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const err = (r: TravelAdminResult) => (r.ok ? "" : r.error === "title" ? "A title / name is required." : r.error === "forbidden" ? "Only admins can do this." : "Couldn't save. Try again.");

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function ItemList<T extends { id: string }>({ items, label, sub, image, onEdit, onDelete, empty }: { items: T[]; label: (t: T) => string; sub?: (t: T) => string; image?: (t: T) => string | null; onEdit: (t: T) => void; onDelete: (t: T) => void; empty: string }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((it) => (
        <li key={it.id} className="flex items-center gap-3 rounded-2xl border border-line p-2">
          {image &&
            (image(it) ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={image(it)!} alt="" className="h-11 w-16 rounded-xl object-cover" />
            ) : (
              <span className="h-11 w-16 rounded-xl bg-cream-deep" />
            ))}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium" dir="auto">
              {label(it)}
            </span>
            {sub && <span className="block truncate text-xs text-ink-soft">{sub(it)}</span>}
          </span>
          <button type="button" onClick={() => onEdit(it)} className="rounded-full border border-line px-3 py-1 text-xs">
            Edit
          </button>
          <button type="button" aria-label="Delete" onClick={() => onDelete(it)} className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger">
            <TrashIcon width={16} height={16} />
          </button>
        </li>
      ))}
      {items.length === 0 && <li className="text-sm text-ink-faint">{empty}</li>}
    </ul>
  );
}

/* ---------- videos ---------- */

const EMPTY_VIDEO: TravelVideoInput = {
  id: null,
  channel_id: "",
  destination_id: "",
  category: "vlogs",
  title: "",
  title_en: "",
  description: "",
  description_en: "",
  tags_text: "",
  thumbnail_url: null,
  video_path: null,
  duration_seconds: null,
  transcript_text: "",
  chapters_text: "",
  place_name: "",
  lat: "",
  lng: "",
  is_new: true,
  is_featured: false,
  is_available: true,
  is_preview: false,
  sort_order: 0,
};
const videoInput = (v: TravelVideoRow): TravelVideoInput => ({
  id: v.id,
  channel_id: v.channel_id ?? "",
  destination_id: v.destination_id ?? "",
  category: v.category,
  title: v.title,
  title_en: v.title_en ?? "",
  description: v.description ?? "",
  description_en: v.description_en ?? "",
  tags_text: (v.tags ?? []).join(", "),
  thumbnail_url: v.thumbnail_url,
  video_path: v.video_path,
  duration_seconds: v.duration_seconds === null ? null : Number(v.duration_seconds),
  transcript_text: formatLyrics(Array.isArray(v.transcript) ? v.transcript : []),
  chapters_text: (Array.isArray(v.chapters) ? v.chapters : []).map((c) => `${formatTime(c.t)} ${c.title}`).join("\n"),
  place_name: v.place_name ?? "",
  lat: v.lat === null ? "" : String(v.lat),
  lng: v.lng === null ? "" : String(v.lng),
  is_new: v.is_new,
  is_featured: v.is_featured,
  is_available: v.is_available,
  is_preview: v.is_preview,
  sort_order: v.sort_order,
});

function VideoForm({ initial, channels, destinations, onDone }: { initial: TravelVideoInput; channels: TravelChannelRow[]; destinations: TravelDestinationRow[]; onDone: (msg: string) => void }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const [sync, setSync] = useState(false);
  const set = <K extends keyof TravelVideoInput>(k: K, v: TravelVideoInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const onError = (text: string) => setStatus({ tone: "error", text });
  const lines = parseLyrics(form.transcript_text);
  async function onLrc(e: ChangeEvent<HTMLInputElement>, kind: "subs" | "fa") {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const parsed = parseLyrics(await file.text());
    if (!parsed.length) return onError(`No lines found in ${file.name}.`);
    if (kind === "subs") set("transcript_text", formatLyrics(parsed));
    else {
      const base = parseLyrics(form.transcript_text);
      if (!base.length) return onError("Add the Korean subtitles first, then the translation file.");
      set("transcript_text", formatLyrics(mergeTranslation(base, parsed)));
    }
  }
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const r = await saveTravelVideo(form);
        setSaving(false);
        if (!r.ok) return onError(err(r));
        onDone(form.id ? "Video updated." : "Video added.");
      }}
      className="flex flex-col gap-4"
    >
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title (Persian)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
        <Field label="Title (English)" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} ltr />
        <Labeled label="Type">
          <select value={form.category} onChange={(e) => set("category", e.target.value as TravelCategory)} className={selectClass}>
            {TRAVEL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Labeled>
        <Labeled label="Destination">
          <select value={form.destination_id} onChange={(e) => set("destination_id", e.target.value)} className={selectClass}>
            <option value="">—</option>
            {destinations.map((d) => (
              <option key={d.id} value={d.id}>
                {flagOf(d.country_code)} {d.name}
              </option>
            ))}
          </select>
        </Labeled>
        <Labeled label="Channel">
          <select value={form.channel_id} onChange={(e) => set("channel_id", e.target.value)} className={selectClass}>
            <option value="">—</option>
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Labeled>
        <Field label="Order" type="number" value={String(form.sort_order)} onChange={(e) => set("sort_order", Number(e.target.value))} ltr />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="About (Persian)">
          <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} dir="auto" className={textareaClass} />
        </Labeled>
        <Labeled label="About (English)">
          <textarea rows={3} value={form.description_en} onChange={(e) => set("description_en", e.target.value)} dir="ltr" className={textareaClass} />
        </Labeled>
      </div>
      <Field label="Hashtags (comma separated)" value={form.tags_text} onChange={(e) => set("tags_text", e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Thumbnail (16:9 photo)">
          <CoverUpload image={form.thumbnail_url} onImage={(u) => set("thumbnail_url", u)} folder="travel" onError={onError} onBusy={setBusy} />
        </Labeled>
        <Labeled label="Video file (mp4 / webm)" hint={form.duration_seconds ? `Length ${formatTime(form.duration_seconds)}` : undefined}>
          {form.video_path && (
            <span className="truncate text-xs text-ink-soft" dir="ltr">
              {form.video_path}
            </span>
          )}
          <FileUpload
            accept="video/mp4,video/webm,video/quicktime"
            getTicket={(file) => createTravelUploadTicket(file.name)}
            onFileChosen={(file) => {
              setSrc(URL.createObjectURL(file));
              void readMediaSeconds(file).then((s) => s && set("duration_seconds", s));
            }}
            onUploaded={(t) => set("video_path", t.path)}
            onError={onError}
            onBusy={setBusy}
          />
        </Labeled>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Place name (map tab)" value={form.place_name} onChange={(e) => set("place_name", e.target.value)} />
        <Field label="Latitude (e.g. 47.5622)" value={form.lat} onChange={(e) => set("lat", e.target.value)} ltr />
        <Field label="Longitude (e.g. 13.6493)" value={form.lng} onChange={(e) => set("lng", e.target.value)} ltr />
      </div>
      <Labeled label="Chapters (optional)" hint="One per line: 00:00 Intro · 03:20 Old town">
        <textarea rows={4} value={form.chapters_text} onChange={(e) => set("chapters_text", e.target.value)} dir="auto" className={`${textareaClass} font-mono text-[13px] leading-6`} />
      </Labeled>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Subtitles file (.lrc)">
          <input type="file" accept=".lrc,.txt,text/plain" onChange={(e) => onLrc(e, "subs")} className={fileInputClass} />
        </Labeled>
        <Labeled label="Persian translation file (.lrc, optional)">
          <input type="file" accept=".lrc,.txt,text/plain" onChange={(e) => onLrc(e, "fa")} className={fileInputClass} />
        </Labeled>
      </div>
      <Labeled label={`Subtitles (${lines.length} lines, ${lines.filter((l) => l.t !== null).length} timed)`} hint="[mm:ss.xx] Korean | Persian">
        <textarea rows={5} value={form.transcript_text} onChange={(e) => set("transcript_text", e.target.value)} dir="ltr" className={`${textareaClass} font-mono text-[13px] leading-6`} />
      </Labeled>
      {sync ? (
        <LyricsSync src={src} text={form.transcript_text} onChange={(t) => set("transcript_text", t)} />
      ) : (
        <button type="button" disabled={!src || lines.length === 0} onClick={() => setSync(true)} className="self-start rounded-full border border-line px-4 py-2 text-sm font-medium disabled:opacity-40" title="Choose the video file in this form first">
          Time the subtitles with the video
        </button>
      )}
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Check label="“New Trip” badge" checked={form.is_new} onChange={(v) => set("is_new", v)} />
        <Check label="Featured (top banner)" checked={form.is_featured} onChange={(v) => set("is_featured", v)} />
        <Check label="Available" checked={form.is_available} onChange={(v) => set("is_available", v)} />
        <Check label="Preview (admins only)" checked={form.is_preview} onChange={(v) => set("is_preview", v)} />
      </div>
      <div className="flex gap-3">
        <Button type="submit" loading={saving} disabled={busy}>
          {form.id ? "Save video" : "Add video"}
        </Button>
        {form.id && (
          <button type="button" onClick={() => onDone("")} className="text-sm text-ink-soft">
            Cancel edit
          </button>
        )}
      </div>
    </form>
  );
}

/* ---------- the page ---------- */

const TABS = ["videos", "destinations", "channels", "guides", "trips"] as const;

export function TravelAdmin({ channels, destinations, videos, guides, trips }: { channels: TravelChannelRow[]; destinations: TravelDestinationRow[]; videos: TravelVideoRow[]; guides: TravelGuideRow[]; trips: TravelTripRow[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("videos");
  const [status, setStatus] = useState<Status>(null);
  const [round, setRound] = useState(0);
  const [video, setVideo] = useState(EMPTY_VIDEO);
  const emptyDest: TravelDestinationInput = { id: null, name: "", name_en: "", country_code: "", region: "asia", image_url: null, description: "", description_en: "", is_popular: false, sort_order: 0 };
  const emptyChannel: TravelChannelInput = { id: null, name: "", name_en: "", avatar_url: null, is_verified: false, sort_order: 0 };
  const emptyGuide: TravelGuideInput = { id: null, kind: "tips", destination_id: "", title: "", title_en: "", body: "", body_en: "", cover_url: null, is_available: true, sort_order: 0 };
  const emptyTrip: TravelTripInput = { id: null, destination_id: "", title: "", title_en: "", subtitle: "", subtitle_en: "", cover_url: null, days: "", body: "", body_en: "", video_ids: [], is_available: true, sort_order: 0 };
  const [dest, setDest] = useState(emptyDest);
  const [channel, setChannel] = useState(emptyChannel);
  const [guide, setGuide] = useState(emptyGuide);
  const [trip, setTrip] = useState(emptyTrip);
  const [busy, setBusy] = useState(false);
  const destName = new Map(destinations.map((d) => [d.id, `${flagOf(d.country_code)} ${d.name}`]));

  const done = (msg: string) => {
    setVideo(EMPTY_VIDEO);
    setDest(emptyDest);
    setChannel(emptyChannel);
    setGuide(emptyGuide);
    setTrip(emptyTrip);
    setRound((r) => r + 1);
    setStatus(msg ? { tone: "success", text: msg } : null);
  };
  const run = async (r: Promise<TravelAdminResult>, msg: string) => {
    const res = await r;
    if (!res.ok) return setStatus({ tone: "error", text: err(res) });
    done(msg);
  };
  const remove = async (kind: "channel" | "destination" | "guide" | "trip", id: string, name: string) => {
    if (!confirm(`Delete "${name}"?`)) return;
    const r = await deleteTravelItem(kind, id);
    if (!r.ok) setStatus({ tone: "error", text: err(r) });
  };
  const destSelect = (value: string, onChange: (v: string) => void) => (
    <Labeled label="Destination">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
        <option value="">—</option>
        {destinations.map((d) => (
          <option key={d.id} value={d.id}>
            {flagOf(d.country_code)} {d.name}
          </option>
        ))}
      </select>
    </Labeled>
  );

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${tab === t ? "bg-ink text-white" : "bg-cream-deep text-ink-soft"}`}>
            {t}
          </button>
        ))}
      </nav>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}

      {tab === "videos" && (
        <>
          <Panel title={video.id ? "Edit video" : "New video"}>
            <VideoForm key={`v-${video.id ?? "new"}-${round}`} initial={video} channels={channels} destinations={destinations} onDone={done} />
          </Panel>
          <ItemList
            items={videos}
            label={(v) => v.title}
            sub={(v) => `${v.category} · ${destName.get(v.destination_id ?? "") ?? "no destination"} · ${v.views} views${v.video_path ? "" : " · no file"}${v.is_featured ? " · featured" : ""}${v.is_available ? "" : v.is_preview ? " · preview" : " · hidden"}`}
            image={(v) => v.thumbnail_url}
            onEdit={(v) => setVideo(videoInput(v))}
            onDelete={async (v) => {
              if (!confirm(`Delete "${v.title}" and its video file?`)) return;
              const r = await deleteTravelVideo(v.id);
              if (!r.ok) setStatus({ tone: "error", text: err(r) });
            }}
            empty="No videos yet."
          />
        </>
      )}

      {tab === "destinations" && (
        <>
          <Panel title={dest.id ? "Edit destination" : "New destination"}>
            <form key={`d-${round}-${dest.id}`} noValidate onSubmit={(e) => (e.preventDefault(), void run(saveTravelDestination(dest), "Destination saved."))} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name (Persian)" value={dest.name} onChange={(e) => setDest({ ...dest, name: e.target.value })} />
                <Field label="Name (English)" value={dest.name_en} onChange={(e) => setDest({ ...dest, name_en: e.target.value })} ltr />
                <Field label="Country code (2 letters, e.g. JP, IT — shows the flag)" value={dest.country_code} onChange={(e) => setDest({ ...dest, country_code: e.target.value })} ltr />
                <Labeled label="Region">
                  <select value={dest.region} onChange={(e) => setDest({ ...dest, region: e.target.value as TravelRegion })} className={selectClass}>
                    {TRAVEL_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </Labeled>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Labeled label="About (Persian)">
                  <textarea rows={3} value={dest.description} onChange={(e) => setDest({ ...dest, description: e.target.value })} dir="auto" className={textareaClass} />
                </Labeled>
                <Labeled label="About (English)">
                  <textarea rows={3} value={dest.description_en} onChange={(e) => setDest({ ...dest, description_en: e.target.value })} dir="ltr" className={textareaClass} />
                </Labeled>
              </div>
              <Labeled label="Photo">
                <CoverUpload image={dest.image_url} onImage={(u) => setDest({ ...dest, image_url: u })} folder="travel-destinations" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
              </Labeled>
              <div className="flex flex-wrap items-center gap-6">
                <Check label="Popular" checked={dest.is_popular} onChange={(v) => setDest({ ...dest, is_popular: v })} />
                <Field label="Order" type="number" value={String(dest.sort_order)} onChange={(e) => setDest({ ...dest, sort_order: Number(e.target.value) })} ltr />
              </div>
              <Button type="submit" disabled={busy}>
                {dest.id ? "Save destination" : "Add destination"}
              </Button>
            </form>
          </Panel>
          <ItemList
            items={destinations}
            label={(d) => `${flagOf(d.country_code)} ${d.name}`}
            sub={(d) => `${d.region}${d.is_popular ? " · popular" : ""} · ${videos.filter((v) => v.destination_id === d.id).length} videos`}
            image={(d) => d.image_url}
            onEdit={(d) => setDest({ id: d.id, name: d.name, name_en: d.name_en ?? "", country_code: d.country_code ?? "", region: d.region, image_url: d.image_url, description: d.description ?? "", description_en: d.description_en ?? "", is_popular: d.is_popular, sort_order: d.sort_order })}
            onDelete={(d) => remove("destination", d.id, d.name)}
            empty="No destinations yet."
          />
        </>
      )}

      {tab === "channels" && (
        <>
          <Panel title={channel.id ? "Edit channel" : "New channel"}>
            <form key={`c-${round}-${channel.id}`} noValidate onSubmit={(e) => (e.preventDefault(), void run(saveTravelChannel(channel), "Channel saved."))} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Name (Persian)" value={channel.name} onChange={(e) => setChannel({ ...channel, name: e.target.value })} />
                <Field label="Name (English)" value={channel.name_en} onChange={(e) => setChannel({ ...channel, name_en: e.target.value })} ltr />
                <Field label="Order" type="number" value={String(channel.sort_order)} onChange={(e) => setChannel({ ...channel, sort_order: Number(e.target.value) })} ltr />
              </div>
              <Labeled label="Profile photo">
                <CoverUpload image={channel.avatar_url} onImage={(u) => setChannel({ ...channel, avatar_url: u })} folder="travel-channels" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
              </Labeled>
              <Check label="Verified badge" checked={channel.is_verified} onChange={(v) => setChannel({ ...channel, is_verified: v })} />
              <Button type="submit" disabled={busy}>
                {channel.id ? "Save channel" : "Add channel"}
              </Button>
            </form>
          </Panel>
          <ItemList items={channels} label={(c) => c.name} image={(c) => c.avatar_url} onEdit={(c) => setChannel({ id: c.id, name: c.name, name_en: c.name_en ?? "", avatar_url: c.avatar_url, is_verified: c.is_verified, sort_order: c.sort_order })} onDelete={(c) => remove("channel", c.id, c.name)} empty="No channels yet." />
        </>
      )}

      {tab === "guides" && (
        <>
          <Panel title={guide.id ? "Edit guide" : "New written guide"}>
            <form key={`g-${round}-${guide.id}`} noValidate onSubmit={(e) => (e.preventDefault(), void run(saveTravelGuide(guide), "Guide saved."))} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Title (Persian)" value={guide.title} onChange={(e) => setGuide({ ...guide, title: e.target.value })} />
                <Field label="Title (English)" value={guide.title_en} onChange={(e) => setGuide({ ...guide, title_en: e.target.value })} ltr />
                <Labeled label="Kind">
                  <select value={guide.kind} onChange={(e) => setGuide({ ...guide, kind: e.target.value as GuideKind })} className={selectClass}>
                    {GUIDE_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </Labeled>
                {destSelect(guide.destination_id, (v) => setGuide({ ...guide, destination_id: v }))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Labeled label="Text (Persian)">
                  <textarea rows={8} value={guide.body} onChange={(e) => setGuide({ ...guide, body: e.target.value })} dir="auto" className={textareaClass} />
                </Labeled>
                <Labeled label="Text (English)">
                  <textarea rows={8} value={guide.body_en} onChange={(e) => setGuide({ ...guide, body_en: e.target.value })} dir="ltr" className={textareaClass} />
                </Labeled>
              </div>
              <Labeled label="Cover photo (optional)">
                <CoverUpload image={guide.cover_url} onImage={(u) => setGuide({ ...guide, cover_url: u })} folder="travel-guides" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
              </Labeled>
              <Check label="Available" checked={guide.is_available} onChange={(v) => setGuide({ ...guide, is_available: v })} />
              <Button type="submit" disabled={busy}>
                {guide.id ? "Save guide" : "Add guide"}
              </Button>
            </form>
          </Panel>
          <ItemList
            items={guides}
            label={(g) => g.title}
            sub={(g) => `${g.kind} · ${destName.get(g.destination_id ?? "") ?? "general"}`}
            image={(g) => g.cover_url}
            onEdit={(g) => setGuide({ id: g.id, kind: g.kind, destination_id: g.destination_id ?? "", title: g.title, title_en: g.title_en ?? "", body: g.body ?? "", body_en: g.body_en ?? "", cover_url: g.cover_url, is_available: g.is_available, sort_order: g.sort_order })}
            onDelete={(g) => remove("guide", g.id, g.title)}
            empty="No guides yet."
          />
        </>
      )}

      {tab === "trips" && (
        <>
          <Panel title={trip.id ? "Edit suggested trip" : "New suggested trip"}>
            <form key={`t-${round}-${trip.id}`} noValidate onSubmit={(e) => (e.preventDefault(), void run(saveTravelTrip(trip), "Trip saved."))} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Title (Persian, e.g. ۷ روز در ژاپن)" value={trip.title} onChange={(e) => setTrip({ ...trip, title: e.target.value })} />
                <Field label="Title (English, e.g. 7 Days in Japan)" value={trip.title_en} onChange={(e) => setTrip({ ...trip, title_en: e.target.value })} ltr />
                <Field label="Subtitle (Persian, e.g. رم • ونیز • فلورانس)" value={trip.subtitle} onChange={(e) => setTrip({ ...trip, subtitle: e.target.value })} />
                <Field label="Subtitle (English)" value={trip.subtitle_en} onChange={(e) => setTrip({ ...trip, subtitle_en: e.target.value })} ltr />
                <Field label="Days" type="number" value={trip.days} onChange={(e) => setTrip({ ...trip, days: e.target.value })} ltr />
                {destSelect(trip.destination_id, (v) => setTrip({ ...trip, destination_id: v }))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Labeled label="Itinerary (Persian)" hint="One line per stop; start a line with “روز ۲:” to put it on day 2 when a learner turns it into their own trip.">
                  <textarea rows={8} value={trip.body} onChange={(e) => setTrip({ ...trip, body: e.target.value })} dir="auto" className={textareaClass} />
                </Labeled>
                <Labeled label="Itinerary (English)" hint="“Day 2: …” works the same.">
                  <textarea rows={8} value={trip.body_en} onChange={(e) => setTrip({ ...trip, body_en: e.target.value })} dir="ltr" className={textareaClass} />
                </Labeled>
              </div>
              <Labeled label="Cover photo">
                <CoverUpload image={trip.cover_url} onImage={(u) => setTrip({ ...trip, cover_url: u })} folder="travel-trips" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
              </Labeled>
              <Labeled label="Videos in this trip">
                <ul className="max-h-56 overflow-y-auto rounded-field border border-line p-2 text-sm">
                  {videos.map((v) => {
                    const on = trip.video_ids.includes(v.id);
                    return (
                      <li key={v.id}>
                        <label className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-cream">
                          <input type="checkbox" checked={on} onChange={() => setTrip({ ...trip, video_ids: on ? trip.video_ids.filter((x) => x !== v.id) : [...trip.video_ids, v.id] })} className="size-4" />
                          <span className="truncate" dir="auto">
                            {v.title}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </Labeled>
              <Check label="Available" checked={trip.is_available} onChange={(v) => setTrip({ ...trip, is_available: v })} />
              <Button type="submit" disabled={busy}>
                {trip.id ? "Save trip" : "Add trip"}
              </Button>
            </form>
          </Panel>
          <ItemList
            items={trips}
            label={(x) => x.title}
            sub={(x) => `${x.days ?? "?"} days · ${destName.get(x.destination_id ?? "") ?? "—"} · ${x.video_ids.length} videos`}
            image={(x) => x.cover_url}
            onEdit={(x) =>
              setTrip({ id: x.id, destination_id: x.destination_id ?? "", title: x.title, title_en: x.title_en ?? "", subtitle: x.subtitle ?? "", subtitle_en: x.subtitle_en ?? "", cover_url: x.cover_url, days: x.days ? String(x.days) : "", body: x.body ?? "", body_en: x.body_en ?? "", video_ids: x.video_ids ?? [], is_available: x.is_available, sort_order: x.sort_order })
            }
            onDelete={(x) => remove("trip", x.id, x.title)}
            empty="No suggested trips yet."
          />
        </>
      )}
    </div>
  );
}
