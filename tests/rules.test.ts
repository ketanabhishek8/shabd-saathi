// House rules as checks, not notes: each rule here came from a real mistake or a
// promise the app makes (patient data never leaves the phone). Every failure
// message says how to fix it the right way.

import { describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(__dirname, "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sourceFiles(p);
    return /\.(ts|tsx)$/.test(name) ? [p] : [];
  });
}

const files = [...sourceFiles(join(ROOT, "app")), ...sourceFiles(join(ROOT, "lib"))].map((p) => ({
  path: relative(ROOT, p),
  text: readFileSync(p, "utf8"),
}));

/** Lines matching `pattern` in files other than `allowed`, as "file:line  code". */
function offenders(pattern: RegExp, allowed: string[] = []): string[] {
  return files
    .filter((f) => !allowed.includes(f.path))
    .flatMap((f) =>
      f.text.split("\n").flatMap((line, i) => (pattern.test(line) && !/^\s*(\/\/|\*)/.test(line) ? [`${f.path}:${i + 1}  ${line.trim()}`] : [])),
    );
}

function rule(found: string[], fix: string) {
  expect(found, `\n${fix}\nFound:\n  ${found.join("\n  ")}\n`).toEqual([]);
}

describe("house rules", () => {
  it("only lib/media.ts plays sound (one sound at a time, and the mic waits for it)", () => {
    rule(
      offenders(/new Audio\(|speechSynthesis/, ["lib/media.ts"]),
      "Play clips with playUrl() or speak() from lib/media.ts. They stop the previous sound and tell untilQuiet() when the app is talking.",
    );
  });

  it("pages never open the mic directly: askThenListen() makes them wait until the app stops talking", () => {
    rule(
      offenders(/\.listen\(/, ["lib/turns.ts", "lib/stt.ts"]),
      "Use askThenListen() from lib/turns.ts instead of engine.listen(). Otherwise the mic can hear the app's own question and count it as a wrong answer.",
    );
  });

  it("patient data stays on the phone: the browser only fetches this app's own files and /api/stt", () => {
    rule(
      offenders(/fetch\((?!\s*["'`]\/)/, ["app/api/stt/route.ts"]),
      "Client code may only fetch same-origin paths (\"/voice/…\", \"/api/stt\"). Sending data elsewhere breaks the privacy promise; talk to other services only from a server route.",
    );
  });

  it("data lives in IndexedDB only (lib/db.ts), so 'Erase all data' really erases everything", () => {
    rule(
      offenders(/\b(localStorage|sessionStorage|document\.cookie)\b/),
      "Store data with lib/db.ts (IndexedDB). wipeAll() only clears IndexedDB, so anything stored elsewhere would survive an erase.",
    );
  });

  it("no debugging leftovers or unsafe HTML", () => {
    rule(
      offenders(/console\.(log|debug)\(|dangerouslySetInnerHTML|\beval\(/),
      "Remove console.log/debug before committing, and render text as React children, never as raw HTML.",
    );
  });

  it("no keys or tokens anywhere in the repo", () => {
    if (!existsSync(join(ROOT, ".git"))) return; // e.g. inside the Docker build
    const tracked = execSync("git ls-files", { cwd: ROOT }).toString().split("\n").filter((f) => /\.(ts|tsx|js|cjs|mjs|json|md|py|yml|yaml|env.*)$/.test(f));
    const secret = /(sk-[A-Za-z0-9_-]{20,}|hf_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|WISPR_API_KEY\s*=\s*\S{8,})/;
    const leaks = tracked.filter((f) => existsSync(join(ROOT, f)) && secret.test(readFileSync(join(ROOT, f), "utf8")));
    rule(leaks, "Keys belong in an .env file that is never committed. Remove the key, then rotate it, since git history keeps it.");
  });

  it("commit history carries no AI-assistant attribution", () => {
    if (!existsSync(join(ROOT, ".git"))) return;
    const log = execSync("git log --format=%H%n%B", { cwd: ROOT }).toString();
    const hits = log.split("\n").filter((l) => /co-authored-by:\s*claude|generated with \[?claude/i.test(l));
    rule(hits, "Commits must not credit an AI assistant. Reword the commit message (the commit-msg hook in .githooks blocks new ones).");
  });
});
