// Every piece of app text exists in Hindi, Marathi and English, in the right script.

import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { t, type StringKey } from "@/lib/i18n";
import { STARTER } from "@/lib/starter";

const DEV = /[ऀ-ॿ]/;
const KEYS: StringKey[] = (() => {
  const src = readFileSync(join(__dirname, "..", "lib", "i18n.ts"), "utf8");
  const block = src.slice(src.indexOf("const STRINGS"), src.indexOf("export type StringKey"));
  return [...block.matchAll(/^  (\w+): \{/gm)].map((m) => m[1] as StringKey);
})();

describe("app text in three languages", () => {
  it("has every string in Hindi and Marathi (Devanagari) and English (Latin)", () => {
    expect(KEYS.length).toBeGreaterThan(20);
    const bad = KEYS.filter((k) => !DEV.test(t(k, "hi")) || !DEV.test(t(k, "mr")) || !t(k, "en") || DEV.test(t(k, "en")));
    expect(bad).toEqual([]);
  });

  it("has no inline pick() with a missing or empty language", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : /\.tsx?$/.test(n) ? [join(dir, n)] : []));
    const root = join(__dirname, "..");
    const empty = [...files(join(root, "app")), ...files(join(root, "lib"))].flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/pick\(\s*[\w.?]+,\s*("[^"]*"|`[^`]*`),\s*("[^"]*"|`[^`]*`),\s*("[^"]*"|`[^`]*`)\s*\)/g)]
        .filter((m) => [m[1], m[2], m[3]].some((s) => s.length <= 2))
        .map((m) => `${relative(root, f)}: ${m[0].slice(0, 60)}`),
    );
    expect(empty).toEqual([]);
  });

  it("has every starter word and sentence in all three languages", () => {
    const bad = STARTER.flatMap((s) =>
      (["hi", "mr", "en"] as const).filter((l) => !s[l].text || !s[l].sentence || (l === "en") === DEV.test(s[l].text)).map((l) => `${s.key}.${l}`),
    );
    expect(bad).toEqual([]);
  });
});
