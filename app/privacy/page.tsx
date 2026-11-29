"use client";

import { LegalDoc } from "../components/LegalDoc";
import { PRIVACY } from "@/lib/legal";

export default function Privacy() {
  return (
    <LegalDoc
      title={{ hi: "गोपनीयता नीति", mr: "गोपनीयता धोरण", en: "Privacy Policy" }}
      sections={PRIVACY}
    />
  );
}
