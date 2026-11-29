"use client";

import { LegalDoc } from "../components/LegalDoc";
import { TERMS } from "@/lib/legal";

export default function Terms() {
  return <LegalDoc title={{ hi: "उपयोग की शर्तें", mr: "वापराच्या अटी", en: "Terms of Use" }} sections={TERMS} />;
}
