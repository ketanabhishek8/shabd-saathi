import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import vm from "vm";

/** Loads public/sw.js with a fake browser: a cache, a network that can be switched off. */
function worker() {
  const store = new Map<string, Response>();
  const listeners: Record<string, (e: unknown) => void> = {};
  const net = { online: true };
  const origin = "http://localhost:3000";
  const self = { addEventListener: (t: string, f: (e: unknown) => void) => (listeners[t] = f), skipWaiting() {}, clients: { claim() {} }, location: new URL(`${origin}/sw.js`) };
  const ctx = {
    self,
    location: self.location,
    caches: {
      match: async (r: string | { url: string }) => store.get(typeof r === "string" ? new URL(r, origin).href : r.url)?.clone(),
      open: async () => ({ put: async (r: { url: string }, res: Response) => void store.set(r.url, res) }),
      keys: async () => [],
    },
    fetch: async (r: { url: string }) => {
      if (!net.online) throw new TypeError("network down");
      return new Response(`page ${new URL(r.url).pathname}`, { status: 200 });
    },
    Response, URL, Promise,
  };
  vm.createContext(ctx);
  vm.runInContext(readFileSync("public/sw.js", "utf8"), ctx);
  const get = async (path: string, mode = "navigate") => {
    let p: Promise<Response> | undefined;
    listeners.fetch({ request: { url: origin + path, method: "GET", mode, headers: new Headers() }, respondWith: (x: Promise<Response>) => (p = x) });
    return p!;
  };
  return { net, store, get };
}

describe("offline: the service worker never shows one page under another page's address", () => {
  it("serves a cached page, redirects an uncached page to Home, and never loops", async () => {
    const w = worker();
    expect((await w.get("/")).status).toBe(200); // online: Home is cached
    await new Promise((r) => setTimeout(r, 0));
    w.net.online = false;
    expect(await (await w.get("/")).text()).toBe("page /");

    const report = await w.get("/report");
    expect(report.status).toBe(302);
    expect(report.headers.get("location")).toBe("http://localhost:3000/");

    // A background data request is answered "offline", not redirected.
    expect((await w.get("/report?_rsc=1", "cors")).status).toBe(503);

    // With nothing cached at all, an offline message instead of a redirect loop.
    w.store.clear();
    expect((await w.get("/report")).status).toBe(503);
  });
});
