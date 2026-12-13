import { describe, expect, it } from "vitest";
import { buildReport, packReport, unpackReport } from "@/lib/reportSnapshot";
import type { Attempt, Profile, SessionRecord, Word } from "@/lib/types";

const now = Date.UTC(2026, 10, 30, 6);
const profile: Profile = { id: "me", patientName: "आजोबा", carerName: "Meera", lang: "mr", level: 2, createdAt: now - 9e8 };
const word = (id: string, text: string): Word => ({
  id, text, variants: [], sentence: "___", level: 1, kind: "noun", category: "drink", personal: true,
  photo: "data:image/jpeg;base64,AAAA", audio: "data:audio/mp4;base64,BBBB", createdAt: now - 9e8,
} as Word);
const attempt = (id: string, wordId: string, cueLevel: number, at: number, heard?: string): Attempt => ({
  id, sessionId: "s1", wordId, level: 1, category: "drink", probe: false, cueLevel, source: "speech", at,
  ...(heard ? { firstHeard: heard, firstError: "phonemic" as const } : {}),
});
const session = { id: "s1", startedAt: now - 3600_000, endedAt: now - 3000_000, level: 2, mode: "carer", report: {} } as SessionRecord;

describe("the therapist report carried to Safari for printing", () => {
  const data = buildReport(
    profile,
    [session],
    [attempt("a1", "w1", 0, now - 3500_000), attempt("a2", "w2", 2, now - 3400_000, "चाक"), attempt("old", "w1", 0, now - 30 * 86_400_000)],
    [word("w1", "पाणी"), word("w2", "चहा")],
    [],
    now,
  );

  it("keeps the last 7 days and leaves out photos and recordings", () => {
    expect(data.pooled.n).toBe(2);
    expect(data.misses).toEqual([{ id: "a2", item: "चहा", heard: "चाक", type: "phonemic", closeness: 60 }]);
    expect(JSON.stringify(data)).not.toMatch(/base64/);
    expect(data.profile).toEqual({ patientName: "आजोबा", carerName: "Meera", lang: "mr", level: 2 });
  });

  it("packs into the link's # part and comes back the same", async () => {
    const hash = await packReport(data);
    expect(hash).toMatch(/^#report=g\.[A-Za-z0-9_-]+$/);
    expect(await unpackReport(hash)).toEqual(JSON.parse(JSON.stringify(data)));
  });

  it("ignores links without a report, or with a broken one", async () => {
    expect(await unpackReport("")).toBeNull();
    expect(await unpackReport("#levels")).toBeNull();
    expect(await unpackReport("#report=g.not-really")).toBeNull();
  });
});
