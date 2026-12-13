"use client";

import { useEffect } from "react";
import { getProfile, keepData } from "@/lib/db";

/** Caches the app shell so it opens offline after the first visit. */
export function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    // Someone who set up before this was added gets the same request, once they have a profile.
    getProfile().then((p) => p && keepData()).catch(() => {});
  }, []);
  return null;
}
