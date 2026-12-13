/** A speaker with sound waves, drawn as an SVG so it looks the same on every phone (no emoji). */
export function SpeakerIcon({ size = 22 }: { size?: number }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden style={{ flex: "none" }}>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" {...p} fill="currentColor" fillOpacity={0.14} />
      <path className="spk-w1" d="M15.5 9.2a4 4 0 0 1 0 5.6" {...p} />
      <path className="spk-w2" d="M18.2 6.8a7.6 7.6 0 0 1 0 10.4" {...p} />
    </svg>
  );
}
