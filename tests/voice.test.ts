// Checks the pre-made voice clips the way a listener would notice problems:
// every line the app speaks has a clip, the file exists, and no clip runs long
// (a long clip means the voice model kept talking after the word).

import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { MAX_SECONDS, voiceLines } from "@/lib/voiceLines";

const PUBLIC = join(__dirname, "..", "public");
const manifest = JSON.parse(readFileSync(join(PUBLIC, "voice", "manifest.json"), "utf8")) as Record<string, Record<string, string>>;

/** Duration of an .m4a file in seconds, read from its MP4 "mvhd" header (no decoding needed). */
export function m4aSeconds(buf: Buffer): number {
  const find = (start: number, end: number, type: string): [number, number] | null => {
    let at = start;
    while (at + 8 <= end) {
      let size = buf.readUInt32BE(at);
      const name = buf.toString("latin1", at + 4, at + 8);
      if (size === 1) size = Number(buf.readBigUInt64BE(at + 8));
      if (size < 8) return null;
      if (name === type) return [at + 8, at + size];
      at += size;
    }
    return null;
  };
  const moov = find(0, buf.length, "moov");
  const mvhd = moov && find(moov[0], moov[1], "mvhd");
  if (!mvhd) throw new Error("no mvhd box");
  const v1 = buf[mvhd[0]] === 1;
  const timescale = buf.readUInt32BE(mvhd[0] + (v1 ? 20 : 12));
  const duration = v1 ? Number(buf.readBigUInt64BE(mvhd[0] + 24)) : buf.readUInt32BE(mvhd[0] + 16);
  return duration / timescale;
}

describe("voice clips", () => {
  const lines = voiceLines();

  it("every line the app speaks has a clip, and the clip file exists", () => {
    const missing = lines.filter((l) => {
      const url = manifest[l.lang]?.[l.key];
      return !url || !existsSync(join(PUBLIC, url));
    });
    expect(missing.map((l) => `${l.lang} ${l.kind} "${l.key}"`)).toEqual([]);
  });

  it("no clip runs long (the model kept talking after the word)", () => {
    const tooLong = lines
      .filter((l) => manifest[l.lang]?.[l.key])
      .map((l) => ({ l, secs: m4aSeconds(readFileSync(join(PUBLIC, manifest[l.lang][l.key]))) }))
      .filter(({ l, secs }) => secs > MAX_SECONDS[l.kind])
      .map(({ l, secs }) => `${l.lang} ${l.kind} "${l.key}" is ${secs.toFixed(1)}s (max ${MAX_SECONDS[l.kind]}s)`);
    expect(tooLong).toEqual([]);
  });

  it("the manifest lists no clips the app never plays, and all clips together stay small", () => {
    const wanted = new Set(lines.map((l) => `${l.lang}|${l.key}`));
    const extra = Object.entries(manifest).flatMap(([lang, m]) => Object.keys(m).filter((k) => !wanted.has(`${lang}|${k}`)));
    expect(extra).toEqual([]);
    const bytes = ["hi", "mr", "en"].flatMap((lang) =>
      readdirSync(join(PUBLIC, "voice", lang)).map((f) => statSync(join(PUBLIC, "voice", lang, f)).size),
    );
    expect(bytes.reduce((a, b) => a + b, 0)).toBeLessThan(10 * 1024 * 1024);
  });
});
