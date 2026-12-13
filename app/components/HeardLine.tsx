import { pick } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

/**
 * What the recognizer is hearing, live, in the carer zone. While Chrome is still forming the
 * text it shows lighter with "…"; once the speaker has finished it settles into plain text.
 */
export function HeardLine({ text, settled, lang }: { text: string; settled: boolean; lang: Lang }) {
  return (
    <p className={`heard-carer${text && !settled ? " forming" : ""}`} aria-live="polite">
      {text ? (
        <>
          {pick(lang, "सुना", "ऐकलं", "Heard")}: <b>“{text}{settled ? "" : "…"}”</b>
        </>
      ) : (
        " "
      )}
    </p>
  );
}
