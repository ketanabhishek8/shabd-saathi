// The optional speech proxy is the only server code, so it gets attacked here:
// no key, wrong file type, oversized and size-less uploads, flooding, and
// making sure the key never leaks into a response.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/stt/route";

const KEY = "test-key-should-never-leak-0123456789";

function wav(bytes = 64): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(bytes);
  b.set([..."RIFF"].map((c) => c.charCodeAt(0)), 0);
  b.set([..."WAVE"].map((c) => c.charCodeAt(0)), 8);
  return b;
}

let ipCounter = 0;
function post(body: BodyInit | null, headers: Record<string, string> = {}, ip = `10.0.0.${++ipCounter}`) {
  return POST(
    new Request("http://localhost/api/stt", {
      method: "POST",
      body,
      headers: { "content-type": "audio/wav", "x-forwarded-for": ip, ...headers },
      // needed for streamed bodies in Node's fetch implementation
      ...(body instanceof ReadableStream ? { duplex: "half" } : {}),
    } as RequestInit),
  );
}

describe("speech proxy without a key", () => {
  it("says it's off and refuses uploads", async () => {
    delete process.env.WISPR_API_KEY;
    expect(await (await GET()).json()).toEqual({ enabled: false });
    const res = await post(wav());
    expect(res.status).toBe(503);
  });
});

describe("speech proxy with a key", () => {
  beforeEach(() => {
    process.env.WISPR_API_KEY = KEY;
  });
  afterEach(() => {
    delete process.env.WISPR_API_KEY;
    vi.unstubAllGlobals();
  });

  it("accepts only WAV audio", async () => {
    expect((await post(new TextEncoder().encode("<script>alert(1)</script>"))).status).toBe(415);
  });

  it("refuses an empty upload", async () => {
    expect((await post(new Uint8Array(0))).status).toBe(400);
  });

  it("refuses an oversized upload by its declared size, before reading it", async () => {
    expect((await post(wav(), { "content-length": "5000000" })).status).toBe(413);
  });

  it("refuses an oversized upload sent without a size (chunked), without buffering all of it", async () => {
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        // 2 MB in 64 KB chunks; the server should stop reading after ~1 MB
        if (sent >= 2_000_000) return controller.close();
        sent += 65_536;
        controller.enqueue(new Uint8Array(65_536));
      },
    });
    expect((await post(stream)).status).toBe(413);
    expect(sent).toBeLessThan(2_000_000);
  });

  it("limits each address to 30 requests a minute", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ text: "चाय" })));
    const codes: number[] = [];
    for (let i = 0; i < 31; i++) codes.push((await post(wav(), {}, "203.0.113.9")).status);
    expect(codes.slice(0, 30).every((c) => c === 200)).toBe(true);
    expect(codes[30]).toBe(429);
  });

  it("sends no word hints upstream and caps the returned text", async () => {
    const upstream = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      expect(Object.keys(body.properties)).toEqual(["language"]); // no dictionary or context
      return Response.json({ text: "x".repeat(2000) });
    });
    vi.stubGlobal("fetch", upstream);
    const res = await post(wav(), { "x-lang": "mr" });
    expect(res.status).toBe(200);
    expect((await res.json()).text).toHaveLength(500);
  });

  it("never puts the key in a response, even when the service fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(`bad key ${KEY}`, { status: 401 })));
    const failed = await post(wav());
    expect(failed.status).toBe(502);
    expect(await failed.text()).not.toContain(KEY);

    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error(`network down ${KEY}`))));
    const down = await post(wav());
    expect(down.status).toBe(502);
    expect(await down.text()).not.toContain(KEY);
  });
});
