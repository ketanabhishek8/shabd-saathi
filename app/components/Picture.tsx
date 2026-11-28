"use client";

import { useEffect, useState } from "react";
import { mediaUrl } from "@/lib/db";

/** Shows a word's picture: a stored family photo or a built-in starter picture. */
export function Picture({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | undefined>(src?.startsWith("/") ? src : undefined);
  useEffect(() => {
    let live = true;
    mediaUrl(src).then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, [src]);
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} className={className ?? (url.endsWith(".svg") ? "svg" : undefined)} decoding="async" />;
}
