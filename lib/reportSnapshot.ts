// The therapist report as plain data, and a way to carry it to Safari for printing.
//
// An iPhone app added to the home screen can't print (window.print() does nothing there),
// and it doesn't share storage with Safari, so Safari can't rebuild the report itself.
// So the installed app packs the finished report into the link's "#" part and opens it in
// Safari. The part after "#" is never sent to any server; the page reads it, removes it from
// the address bar and prints. No photos or recordings are included, only the report's text.

import { interpretListen, summariseListen, type ListenEntry, type ListenSummary } from "./listen";
import type { Attempt, ErrorType, ProbeResult, Profile, SessionRecord, Word } from "./types";
import { maintenance, summariseProbes, type ProbeSummary } from "./probes";
import { pool, wordStats, type Pooled, type WordStat } from "./stats";
import { summariseDose, type DoseSummary } from "./dose";
import { firstTryCloseness, gettingCloser, probeCloseness, type CloserRow } from "./closeness";

export const REPORT_DAYS = 7;

export interface ReportData {
  profile: Pick<Profile, "patientName" | "carerName" | "lang" | "level">;
  sessions: SessionRecord[];
  pooled: Pooled;
  stats: WordStat[];
  misses: { id: string; item: string; heard: string; type: ErrorType; closeness: number | null }[];
  /** Per practised word, how close first tries were heard, week by week. Report only. */
  closer: CloserRow[];
  /** Naming check round → average closeness on treated items (null if nothing to score). */
  checkCloseness: Record<number, number | null>;
  dose: DoseSummary;
  probe: ProbeSummary;
  kept: { kept: number; total: number };
  /** Listening (picture pointing), last 7 days; absent if it was not used. */
  functional?: { listen: ListenSummary; reading: string[] };
}

/** The plain-language reading of the week's listening, in English for the therapist. */
function readingLines(entries: ListenEntry[], since: number): string[] {
  const r = interpretListen(entries.filter((e) => e.at >= since), entries.filter((e) => e.at < since).slice(-18), "en");
  return [r.headline, ...r.lines];
}

export function buildReport(
  profile: Profile,
  allSessions: SessionRecord[],
  attempts: Attempt[],
  words: Word[],
  probes: ProbeResult[],
  now = Date.now(),
  extra?: { listen: ListenEntry[] },
): ReportData {
  const since = now - REPORT_DAYS * 86_400_000;
  const recent = attempts.filter((x) => x.at >= since);
  const byId = new Map(words.map((x) => [x.id, x.text]));
  const wordById = new Map(words.map((x) => [x.id, x]));
  const checkCloseness: Record<number, number | null> = {};
  const perRound = new Map<number, number[]>();
  for (const p of probes) {
    if (p.control) continue;
    const c = probeCloseness(p, wordById.get(p.wordId), words);
    const xs = perRound.get(p.round) ?? [];
    if (c !== null) xs.push(c);
    perRound.set(p.round, xs);
  }
  for (const [round, xs] of perRound) checkCloseness[round] = xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
  const functional = extra
    ? { listen: summariseListen(extra.listen, since), reading: readingLines(extra.listen, since) }
    : undefined;
  return {
    ...(functional && functional.listen.tried ? { functional } : {}),
    profile: { patientName: profile.patientName, carerName: profile.carerName, lang: profile.lang, level: profile.level },
    sessions: allSessions.filter((x) => x.startedAt >= since),
    pooled: pool(recent),
    // Only what the report shows: no photos or recordings.
    stats: wordStats(words, recent).map((s) => ({ ...s, word: { ...s.word, photo: undefined, audio: undefined } })),
    misses: recent
      .filter((x) => x.cueLevel > 0 && x.firstHeard && x.firstError && x.firstError !== "none")
      .sort((x, y) => y.at - x.at)
      .slice(0, 10)
      .map((x) => ({
        id: x.id,
        item: byId.get(x.wordId) ?? "?",
        heard: x.firstHeard!,
        type: x.firstError!,
        closeness: firstTryCloseness(x, wordById.get(x.wordId), words),
      })),
    closer: gettingCloser(attempts, words, now),
    checkCloseness,
    dose: summariseDose(allSessions, now),
    probe: summariseProbes(probes, allSessions.length ? Math.min(...allSessions.map((x) => x.startedAt)) : null),
    kept: maintenance(attempts),
  };
}

/** True when running as an app added to the home screen. */
export function isInstalledApp(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

const PREFIX = "#report=";

function toBase64Url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const s = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function squeeze(bytes: Uint8Array<ArrayBuffer>, how: "compress" | "decompress"): Promise<Uint8Array> {
  const stream = new Blob([bytes]).stream().pipeThrough(how === "compress" ? new CompressionStream("gzip") : new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** "#report=g.<gzip>" where the browser can compress, else "#report=j.<plain JSON>". Both base64url. */
export async function packReport(data: ReportData): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(data));
  if (typeof CompressionStream === "function") return `${PREFIX}g.${toBase64Url(await squeeze(json, "compress"))}`;
  return `${PREFIX}j.${toBase64Url(json)}`;
}

/** Reads a packed report from a URL hash; null if there isn't one or it can't be read. */
export async function unpackReport(hash: string): Promise<ReportData | null> {
  if (!hash.startsWith(PREFIX)) return null;
  const body = hash.slice(PREFIX.length);
  try {
    const bytes = fromBase64Url(body.slice(2));
    const json = body.startsWith("g.") ? await squeeze(bytes, "decompress") : bytes;
    const data = JSON.parse(new TextDecoder().decode(json)) as ReportData;
    return data && data.profile && data.pooled && Array.isArray(data.sessions) ? data : null;
  } catch {
    return null;
  }
}
