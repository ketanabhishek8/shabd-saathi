// Optional Wispr Flow speech-to-text proxy. The key stays on the server.
// Without WISPR_API_KEY the app still works: it uses the browser's recognizer,
// and this route just reports that the key is not set.
//
// We deliberately send no dictionary or context hints: hinting the expected word
// would push the recognizer toward "correct" and hide the patient's real errors.

export const runtime = "nodejs";

const DEFAULT_URL = "https://api.flowvoice.ai/api/v1/dash/api";
const MAX_BYTES = 2_000_000; // a few seconds of 16 kHz WAV is ~100 KB

export async function GET() {
  return Response.json({ enabled: Boolean(process.env.WISPR_API_KEY) });
}

export async function POST(req: Request) {
  const key = process.env.WISPR_API_KEY;
  if (!key) return Response.json({ error: "key not set" }, { status: 503 });

  const audio = await req.arrayBuffer();
  if (!audio.byteLength) return Response.json({ error: "no audio" }, { status: 400 });
  if (audio.byteLength > MAX_BYTES) return Response.json({ error: "clip too long" }, { status: 413 });

  const header = req.headers.get("x-lang");
  const lang = header === "mr" || header === "en" ? header : "hi";
  const res = await fetch(process.env.WISPR_API_URL || DEFAULT_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      audio: Buffer.from(audio).toString("base64"),
      properties: { language: [lang] },
    }),
  });
  if (!res.ok) return Response.json({ error: `wispr ${res.status}` }, { status: 502 });
  const data = (await res.json()) as { text?: string };
  return Response.json({ text: data.text ?? "" });
}
