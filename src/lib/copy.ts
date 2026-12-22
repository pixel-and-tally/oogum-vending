// What the owners change in the hub's Edit website tab: wording and pictures.
// src/copy.ts holds the originals. Saved edits live in the store under "copy"
// (what's live now) and "copy-history" (earlier versions, newest first), and
// each picture on its own under "photo-<id>".
import { copyEntries, photoEntries, vars } from "../copy";
import { tidy, toHtml, toPlain } from "./copy-format";
import { getStore, newId, type Store } from "./store";

export type SavedPhoto = { /** Uploaded picture, or "" for the original file. */ id: string; alt: string };
export type CopyVersion = {
  id: string;
  savedAt: string;
  by: string;
  /** Only what differs from the originals. */
  text: Record<string, string>;
  photos: Record<string, SavedPhoto>;
};
/** null puts the original back. `file` means a new picture comes with the save. */
export type CopyChanges = {
  text?: Record<string, string | null>;
  photos?: Record<string, { alt: string; file?: boolean } | null>;
};

export const KEEP_VERSIONS = 10;
export const MAX_PHOTO_BYTES = 1_500_000;
export const MAX_ALT = 200;
const PHOTO_ID = /^[0-9a-f-]{36}$/;

const original = (): CopyVersion => ({ id: "original", savedAt: "", by: "", text: {}, photos: {} });

// What pages show right now. One store read per Worker instance every 30 seconds.
const TTL = 30_000;
let current = original();
let loadedAt = 0;

const show = (v: CopyVersion) => {
  current = v;
  loadedAt = Date.now();
  return v;
};

export async function loadCopy({ store, fresh = false }: { store?: Store; fresh?: boolean } = {}): Promise<CopyVersion> {
  if (!store && !fresh && Date.now() - loadedAt < TTL) return current;
  try {
    const s = store ?? (await getStore());
    return show((await s.read<CopyVersion>("copy"))[0] ?? original());
  } catch (err) {
    // Keep showing the last good copy and try again on the next page view.
    console.error("Edit website: read failed", err);
    if (fresh || store) throw err;
    return current;
  }
}

export const rawText = (key: string, v = current) => v.text[key] ?? copyEntries[key]?.text ?? "";
export const plainText = (key: string) => toPlain(rawText(key), vars());
export const htmlText = (key: string, editing = false) => {
  if (!copyEntries[key]) console.error(`Edit website: no wording called "${key}" in src/copy.ts`);
  return toHtml(rawText(key), vars(), editing);
};

export function photo(key: keyof typeof photoEntries, v = current) {
  const saved = v.photos[key];
  return { src: saved?.id ? `/photos/${saved.id}.jpg` : photoEntries[key].src, alt: toPlain(saved?.alt ?? photoEntries[key].alt, vars()) };
}

/** Checks a save and works out the new version. `errors` is keyed like the changes. */
export function applyChanges(from: CopyVersion, changes: CopyChanges, photoIds: Record<string, string> = {}) {
  const errors: Record<string, string> = {};
  const text = { ...from.text };
  const photos = { ...from.photos };
  const facts = vars();

  for (const [key, value] of Object.entries(changes.text ?? {})) {
    const entry = Object.hasOwn(copyEntries, key) ? copyEntries[key] : undefined;
    if (!entry) {
      errors[key] = "That part of the page can't be changed.";
      continue;
    }
    const next = value === null ? entry.text : tidy(String(value), facts);
    const length = toPlain(next, facts).trim().length;
    if (next === entry.text) delete text[key];
    else if (!length) errors[key] = `${entry.label} can't be blank.`;
    else if (length > entry.max) errors[key] = `${entry.label} is ${length - entry.max} letters too long.`;
    else text[key] = next;
  }

  for (const [key, value] of Object.entries(changes.photos ?? {})) {
    const entry = Object.hasOwn(photoEntries, key) ? photoEntries[key] : undefined;
    if (!entry) {
      errors[key] = "That picture can't be changed.";
      continue;
    }
    if (value === null) {
      delete photos[key];
      continue;
    }
    const alt = String(value.alt ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_ALT);
    if (!alt) errors[key] = `Describe the picture: ${entry.label}.`;
    else photos[key] = { id: photoIds[key] ?? photos[key]?.id ?? "", alt };
  }

  return Object.keys(errors).length ? { ok: false as const, errors } : { ok: true as const, text, photos };
}

export type Difference = { label: string; before: string; after: string };

/** What a visitor would notice between two versions, in words. */
export function differences(a: CopyVersion, b: CopyVersion): Difference[] {
  const facts = vars();
  const words = Object.keys(copyEntries).flatMap((key) => {
    const [before, after] = [toPlain(rawText(key, a), facts), toPlain(rawText(key, b), facts)];
    return before === after ? [] : [{ label: copyEntries[key].label, before, after }];
  });
  const pictures = Object.keys(photoEntries).flatMap((key) => {
    const [before, after] = [photo(key, a), photo(key, b)];
    const say = (p: typeof before) => `${p.src} (${p.alt})`;
    return say(before) === say(after) ? [] : [{ label: photoEntries[key].label, before: say(before), after: say(after) }];
  });
  return [...words, ...pictures];
}

const isJpeg = (b: Uint8Array) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

type SaveResult = { ok: true; before: CopyVersion; after: CopyVersion } | { ok: false; errors: Record<string, string> };

/** Makes `next` live and moves the current version into the history. */
async function publish(s: Store, before: CopyVersion, history: CopyVersion[], after: CopyVersion): Promise<SaveResult> {
  const kept = [before, ...history].filter((v) => v.id !== "original").slice(0, KEEP_VERSIONS);
  // History first: if the second write fails, nothing is lost.
  await s.write("copy-history", kept);
  await s.write("copy", [after]);
  show(after);
  // Drop pictures no version uses any more.
  const ids = (vs: CopyVersion[]) => new Set(vs.flatMap((v) => Object.values(v.photos).map((p) => p.id)).filter(Boolean));
  const inUse = ids([after, ...kept]);
  for (const id of ids([before, ...history])) if (!inUse.has(id)) await s.remove(`photo-${id}`);
  return { ok: true, before, after };
}

export async function saveCopy(changes: CopyChanges, files: Record<string, Uint8Array>, by: string, store?: Store): Promise<SaveResult> {
  const s = store ?? (await getStore());
  // Changes go on top of what's saved now, so two owners editing different parts don't undo each other.
  const before = (await s.read<CopyVersion>("copy"))[0] ?? original();
  const photoIds: Record<string, string> = {};
  const errors: Record<string, string> = {};
  for (const [key, change] of Object.entries(changes.photos ?? {})) {
    if (!change?.file) continue;
    const bytes = files[key];
    if (!bytes || !isJpeg(bytes)) errors[key] = "That picture didn't come through. Pick it again.";
    else if (bytes.length > MAX_PHOTO_BYTES) errors[key] = "That picture is too big. Try another one.";
    else photoIds[key] = newId();
  }
  const next = applyChanges(before, changes, photoIds);
  if (!next.ok) Object.assign(errors, next.errors);
  if (!next.ok || Object.keys(errors).length) return { ok: false, errors };

  for (const [key, id] of Object.entries(photoIds)) await s.write(`photo-${id}`, [Buffer.from(files[key]).toString("base64")]);
  const after: CopyVersion = { id: newId(), savedAt: new Date().toISOString(), by, text: next.text, photos: next.photos };
  if (!differences(before, after).length) return { ok: true, before, after: before };
  return publish(s, before, await copyHistory(s), after);
}

export async function copyHistory(store?: Store): Promise<CopyVersion[]> {
  return (store ?? (await getStore())).read<CopyVersion>("copy-history");
}

/** Brings an earlier version back ("original" is the site as Blake built it). What's live now goes into the history. */
export async function restoreCopy(id: string, by: string, store?: Store): Promise<SaveResult> {
  const s = store ?? (await getStore());
  const history = await copyHistory(s);
  const wanted = id === "original" ? original() : history.find((v) => v.id === id);
  if (!wanted) return { ok: false, errors: { version: "That version isn't saved any more." } };
  const before = (await s.read<CopyVersion>("copy"))[0] ?? original();
  const after = { ...wanted, id: newId(), savedAt: new Date().toISOString(), by };
  if (!differences(before, after).length) return { ok: true, before, after: before };
  return publish(s, before, history, after);
}

export async function readPhoto(id: string, store?: Store): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!PHOTO_ID.test(id)) return null;
  const [data] = await (store ?? (await getStore())).read<string>(`photo-${id}`);
  return data ? new Uint8Array(Buffer.from(data, "base64")) : null;
}

/** Tells Blake what changed, so a typo or a claim that isn't true gets caught. */
export function editEmail(by: string, before: CopyVersion, after: CopyVersion, origin: string) {
  const changes = differences(before, after);
  const who = by ? by[0].toUpperCase() + by.slice(1) : "An owner";
  const link = (s: string) => s.replace(/^\//, `${origin}/`);
  return {
    subject: `${who} changed ${changes.length === 1 ? "1 thing" : `${changes.length} things`} on the Oogum website`,
    text: [
      `${who} saved changes in Edit website. They are live now.`,
      ...changes.flatMap((c) => ["", c.label, `Before: ${link(c.before)}`, `After: ${link(c.after)}`]),
      "",
      `To undo it: ${origin}/hub/website/, then Earlier versions.`,
    ].join("\n"),
  };
}

export async function sendEditEmail(by: string, before: CopyVersion, after: CopyVersion, origin: string, fetcher: typeof fetch = fetch) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return console.warn("Edit website: RESEND_API_KEY is not set, no email sent");
  const res = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.HOST_FROM_EMAIL || "Oogum Vending website <onboarding@resend.dev>",
      to: [process.env.EDITS_TO_EMAIL || "blake@pixelandtally.com"],
      ...editEmail(by, before, after, origin),
    }),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}: ${await res.text()}`);
}
