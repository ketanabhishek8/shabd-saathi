// Optional Wispr Flow speech-to-text proxy. The key stays on the server.
// Without WISPR_API_KEY the app still works: it uses the browser's recognizer,
// and this route just reports that the key is not set.
//
// We deliberately send no dictionary or context hints: hinting the expected word
// would push the recognizer toward "correct" and hide the patient's real errors.

export const runtime = "nodejs";

const DEFAULT_URL = "https://api.flowvoice.ai/api/v1/dash/api";
const MAX_BYTES = 1_000_000; // a 6-second 16 kHz mono WAV is ~190 KB
const LIMIT_PER_MINUTE = 30; // per client address, so a public link can't drain the key's credits

const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string, now = Date.now()): boolean {
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + 60_000 });
    if (hits.size > 5_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    return false;
  }
  entry.count++;
  return entry.count > LIMIT_PER_MINUTE;
}

/** Reads the body, stopping (null) as soon as it passes `max` bytes. */
async function readCapped(req: Request, max: number): Promise<ArrayBuffer | null> {
  if (!req.body) return new ArrayBuffer(0);
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out.buffer;
}

export async function GET() {
  return Response.json({ enabled: Boolean(process.env.WISPR_API_KEY) });
}

export async function POST(req: Request) {
  const key = process.env.WISPR_API_KEY;
  if (!key) return Response.json({ error: "key not set" }, { status: 503 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (rateLimited(ip)) return Response.json({ error: "too many requests" }, { status: 429 });

  // Refuse oversized uploads before reading them into memory.
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BYTES) return Response.json({ error: "clip too long" }, { status: 413 });

  // Read with a cap: a request without content-length (chunked) must not be able
  // to fill the server's memory before the size check.
  const audio = await readCapped(req, MAX_BYTES);
  if (audio === null) return Response.json({ error: "clip too long" }, { status: 413 });
  if (!audio.byteLength) return Response.json({ error: "no audio" }, { status: 400 });

  // Only accept WAV (RIFF....WAVE), which is what the app sends.
  const head = new Uint8Array(audio, 0, Math.min(12, audio.byteLength));
  const tag = (from: number) => String.fromCharCode(...head.slice(from, from + 4));
  if (tag(0) !== "RIFF" || tag(8) !== "WAVE") return Response.json({ error: "expected WAV audio" }, { status: 415 });

  const header = req.headers.get("x-lang");
  const lang = header === "mr" || header === "en" ? header : "hi";
  try {
    const res = await fetch(process.env.WISPR_API_URL || DEFAULT_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        audio: Buffer.from(audio).toString("base64"),
        properties: { language: [lang] },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return Response.json({ error: "speech service error" }, { status: 502 });
    const data = (await res.json()) as { text?: unknown };
    return Response.json({ text: typeof data.text === "string" ? data.text.slice(0, 500) : "" });
  } catch {
    return Response.json({ error: "speech service unavailable" }, { status: 502 });
  }
}
