"use client";

import { usePathname } from "next/navigation";
import { useProfile } from "./useProfile";
import { pick } from "@/lib/i18n";

export function Footer() {
  const path = usePathname();
  const { profile } = useProfile(path);
  if ((path.startsWith("/practice") && !path.startsWith("/practice/summary")) || path === "/check") return null;
  const lang = profile?.lang ?? "hi";
  return (
    <p className="footer">
      {pick(
        lang,
        "यह अभ्यास का साधन है, इलाज या जाँच नहीं। स्पीच थेरेपिस्ट के साथ इस्तेमाल करें।",
        "हे सरावाचं साधन आहे, उपचार किंवा तपासणी नाही. स्पीच थेरपिस्टसोबत वापरा.",
        "A practice tool to use alongside a speech therapist, not a diagnosis or treatment.",
      )}{" "}
      <a href="/about">{pick(lang, "जानकारी और श्रेय", "माहिती आणि श्रेय", "About, research and credits")}</a>
      {" · "}
      <a href="/privacy">{pick(lang, "गोपनीयता नीति", "गोपनीयता धोरण", "Privacy Policy")}</a>
      {" · "}
      <a href="/terms">{pick(lang, "उपयोग की शर्तें", "वापराच्या अटी", "Terms of Use")}</a>

    </p>
  );
}
