// Everything is stored on the family's own device, in IndexedDB. Nothing about
// the patient is sent to our server: there is no server-side database at all.

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Attempt, Card, Lang, ProbeResult, Profile, SessionRecord, Word } from "./types";

interface Schema extends DBSchema {
  profile: { key: string; value: Profile };
  words: { key: string; value: Word; indexes: { level: number } };
  cards: { key: string; value: Card; indexes: { due: number } };
  sessions: { key: string; value: SessionRecord; indexes: { startedAt: number } };
  attempts: { key: string; value: Attempt; indexes: { sessionId: string; wordId: string } };
  media: { key: string; value: Blob };
  meta: { key: string; value: unknown };
  probes: { key: string; value: ProbeResult; indexes: { round: number } };
}

let dbPromise: Promise<IDBPDatabase<Schema>> | null = null;

export function db(): Promise<IDBPDatabase<Schema>> {
  if (!dbPromise) {
    dbPromise = openDB<Schema>("shabd-saathi", 2, {
      upgrade(d, oldVersion) {
        if (oldVersion < 2) {
          // v2: naming checks (baseline and weekly probes, no cues or feedback)
          d.createObjectStore("probes", { keyPath: "id" }).createIndex("round", "round");
        }
        if (oldVersion >= 1) return;
        d.createObjectStore("profile", { keyPath: "id" });
        d.createObjectStore("words", { keyPath: "id" }).createIndex("level", "level");
        d.createObjectStore("cards", { keyPath: "wordId" }).createIndex("due", "due");
        d.createObjectStore("sessions", { keyPath: "id" }).createIndex("startedAt", "startedAt");
        const attempts = d.createObjectStore("attempts", { keyPath: "id" });
        attempts.createIndex("sessionId", "sessionId");
        attempts.createIndex("wordId", "wordId");
        d.createObjectStore("media");
        d.createObjectStore("meta");
      },
    });
  }
  return dbPromise;
}

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export async function getProfile(): Promise<Profile | undefined> {
  return (await db()).get("profile", "me");
}

/**
 * Asks the browser to keep this site's data (names, photos, history) instead of clearing it when the
 * phone is short on space. It is only a request: the browser may say no, and it does not stop someone
 * clearing site data by hand. Safe to call more than once.
 */
export async function keepData(): Promise<boolean> {
  try {
    const store = typeof navigator !== "undefined" ? navigator.storage : undefined;
    if (!store?.persist) return false;
    return (await store.persisted?.()) || (await store.persist());
  } catch {
    return false;
  }
}

export async function saveProfile(p: Profile): Promise<void> {
  await (await db()).put("profile", p);
}

export async function allWords(): Promise<Word[]> {
  const d = await db();
  const words = await d.getAll("words");
  // One-time upgrade: starter words saved with drawings now use the photos.
  const { upgradedPhoto, missingStarterWords } = await import("./starter");
  for (const w of words) {
    const photo = upgradedPhoto(w);
    if (photo) {
      w.photo = photo;
      await d.put("words", w);
    }
  }
  // One-time top-up: built-in words added in a later version. Done once, so a word the family
  // deleted on purpose doesn't come back.
  const profile = await d.get("profile", "me");
  if (profile && !(await d.get("meta", "starterAddedDec2026"))) {
    const extra = missingStarterWords(words, profile.lang, Date.now());
    for (const w of extra) await d.put("words", w);
    words.push(...extra);
    await d.put("meta", true, "starterAddedDec2026");
  }
  return words;
}

export async function getWord(id: string): Promise<Word | undefined> {
  return (await db()).get("words", id);
}

/** Saves a word. A photo or recording it no longer uses is deleted, so replaced files don't pile up. */
export async function saveWord(w: Word): Promise<void> {
  const d = await db();
  const tx = d.transaction(["words", "media"], "readwrite");
  const before = await tx.objectStore("words").get(w.id);
  for (const old of [before?.photo, before?.audio]) {
    // Built-in pictures are paths ("/photos/…"); only stored files are keys.
    if (old && !old.startsWith("/") && old !== w.photo && old !== w.audio) await tx.objectStore("media").delete(old);
  }
  await tx.objectStore("words").put(w);
  await tx.done;
}

export async function deleteWord(id: string): Promise<void> {
  const d = await db();
  const w = await d.get("words", id);
  const tx = d.transaction(["words", "cards", "media"], "readwrite");
  await tx.objectStore("words").delete(id);
  await tx.objectStore("cards").delete(id);
  if (w?.photo && !w.photo.startsWith("/")) await tx.objectStore("media").delete(w.photo);
  if (w?.audio) await tx.objectStore("media").delete(w.audio);
  await tx.done;
}

export async function allCards(): Promise<Map<string, Card>> {
  const cards = await (await db()).getAll("cards");
  return new Map(cards.map((c) => [c.wordId, c]));
}

export async function putMedia(blob: Blob): Promise<string> {
  const key = uid();
  await (await db()).put("media", blob, key);
  return key;
}

export async function getMedia(key: string): Promise<Blob | undefined> {
  return (await db()).get("media", key);
}

export async function allSessions(): Promise<SessionRecord[]> {
  return (await db()).getAllFromIndex("sessions", "startedAt");
}

export async function getSession(id: string): Promise<SessionRecord | undefined> {
  return (await db()).get("sessions", id);
}

/** Records the carer's one answer about mood for a session. A session is rated once; later calls change nothing. */
export async function saveMood(sessionId: string, mood: 1 | 2 | 3): Promise<void> {
  const tx = (await db()).transaction("sessions", "readwrite");
  const s = await tx.store.get(sessionId);
  if (s && s.mood === undefined) await tx.store.put({ ...s, mood });
  await tx.done;
}

export async function sessionAttempts(sessionId: string): Promise<Attempt[]> {
  return (await db()).getAllFromIndex("attempts", "sessionId", sessionId);
}

export async function allAttempts(): Promise<Attempt[]> {
  return (await db()).getAll("attempts");
}

/** Saves a finished session, its attempts and the updated cards in one transaction. */
export async function saveSession(s: SessionRecord, attempts: Attempt[], cards: Card[], profile?: Profile) {
  const d = await db();
  const tx = d.transaction(["sessions", "attempts", "cards", "profile"], "readwrite");
  await tx.objectStore("sessions").put(s);
  for (const a of attempts) await tx.objectStore("attempts").put(a);
  for (const c of cards) await tx.objectStore("cards").put(c);
  if (profile) await tx.objectStore("profile").put(profile);
  await tx.done;
}

export async function allProbes(): Promise<ProbeResult[]> {
  return (await db()).getAll("probes");
}

export async function saveProbes(results: ProbeResult[]): Promise<void> {
  const tx = (await db()).transaction("probes", "readwrite");
  for (const r of results) await tx.store.put(r);
  await tx.done;
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await (await db()).get("meta", key)) as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await (await db()).put("meta", value, key);
}

/** Switches the family's language: built-in words follow, progress is kept. */
export async function switchLanguage(profile: Profile, lang: Lang, alsoAccept: Lang[]): Promise<Profile> {
  const { convertWords } = await import("./starter");
  const d = await db();
  const words = await d.getAll("words");
  const tx = d.transaction(["words", "profile"], "readwrite");
  for (const w of convertWords(words, profile.lang, lang)) await tx.objectStore("words").put(w);
  const next: Profile = { ...profile, lang, alsoAccept: alsoAccept.filter((l) => l !== lang) };
  await tx.objectStore("profile").put(next);
  await tx.done;
  return next;
}

/** Removes everything on this device (used by "start over"). */
export async function wipeAll(): Promise<void> {
  const d = await db();
  const stores = ["profile", "words", "cards", "sessions", "attempts", "media", "meta", "probes"] as const;
  const tx = d.transaction([...stores], "readwrite");
  for (const s of stores) await tx.objectStore(s).clear();
  await tx.done;
  // Erasing everything also switches Testing mode off (instrumentation-client.ts listens for this).
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("shabd:testing", { detail: false }));
}

/** Object URL for a word's picture: built-in starter path or a stored photo. */
const urlCache = new Map<string, string>();
export async function mediaUrl(ref: string | undefined): Promise<string | undefined> {
  if (!ref) return undefined;
  if (ref.startsWith("/")) return ref;
  const cached = urlCache.get(ref);
  if (cached) return cached;
  const blob = await getMedia(ref);
  if (!blob) return undefined;
  const url = URL.createObjectURL(blob);
  urlCache.set(ref, url);
  return url;
}
