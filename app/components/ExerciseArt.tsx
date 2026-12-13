/**
 * Tile pictures for the exercises, built from the app's own photos and colours,
 * so a tile looks like the screen it opens: white-edged photo cards on indigo.
 */
function Photo({ name, className }: { name: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/photos/${name}.webp`} alt="" className={`ex-ph ${className ?? ""}`} draggable={false} loading="lazy" />;
}

/** "Name the picture": a photo with a microphone, ready to be named. */
export function NameArt() {
  return (
    <div className="ex-art ex-name" aria-hidden>
      <Photo name="egg" className="ex-b2" />
      <Photo name="water" className="ex-b1" />
      <Photo name="tea" className="ex-front" />
      <span className="ex-badge ex-mic">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
        </svg>
      </span>
    </div>
  );
}

/** "Listen and point": three photos, the right one chosen. */
export function ListenArt() {
  return (
    <div className="ex-art ex-listen" aria-hidden>
      <Photo name="key" className="ex-l1" />
      <span className="ex-pick">
        <Photo name="rice" className="ex-l2" />
        <span className="ex-badge ex-tick">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </span>
      </span>
      <Photo name="fan" className="ex-l3" />
      <span className="ex-badge ex-ear">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fillOpacity="0.18" />
          <path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.8a7.6 7.6 0 0 1 0 10.4" />
        </svg>
      </span>
    </div>
  );
}
