import { FIND_THERAPIST } from "@/lib/guide";
import type { Lang } from "@/lib/types";

/** Links to find a qualified speech-language pathologist in India. */
export function TherapistLinks({ lang }: { lang: Lang }) {
  return (
    <ul className="links-list">
      {FIND_THERAPIST.map((l) => (
        <li key={l.url}>
          <a href={l.url} target="_blank" rel="noopener noreferrer">
            {l.name[lang]}
          </a>
        </li>
      ))}
    </ul>
  );
}
