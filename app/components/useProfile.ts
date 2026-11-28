"use client";

import { useEffect, useState } from "react";
import { getProfile } from "@/lib/db";
import type { Profile } from "@/lib/types";

/** Loads the patient profile from this device; `ready` is false until IndexedDB answers. */
/** `reloadKey` re-reads the profile when it changes (the nav passes the current path). */
export function useProfile(reloadKey?: string) {
  const [profile, setProfile] = useState<Profile | undefined>();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    getProfile()
      .then((p) => live && setProfile(p))
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [reloadKey]);
  return { profile, ready, setProfile };
}
