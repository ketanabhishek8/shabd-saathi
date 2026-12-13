// The Shabd Saathi mark: a speech bubble hanging from the Devanagari top line
// (shirorekha), with a voice wave in the middle. Drawn on a 100×100 grid.
// The bubble's body runs y 28–74 and x 18–82, so its centre is (50, 51);
// the wave (two dots, five bars, white centre bar) is symmetric around that point.
// public/icon.svg and app/icon.svg use the same shapes.

const BARS = [
  { x: 33, h: 12, fill: "#e9a100" },
  { x: 41.5, h: 24, fill: "#e9a100" },
  { x: 50, h: 34, fill: "#ffffff" },
  { x: 58.5, h: 24, fill: "#e9a100" },
  { x: 67, h: 12, fill: "#e9a100" },
];
const DOTS = [25, 75];

/** `tile` puts the mark on the app icon's cream square, so it stays clear on dark or coloured headers. */
export function Logo({ size = 36, tile = false }: { size?: number; tile?: boolean }) {
  const mark = (
    <>
      <rect x="10" y="20" width="80" height="8" rx="2" fill="#23201a" />
      <path d="M18 28H82V62Q82 74 70 74H44Q36 84 24 88Q30 81 30 74Q18 74 18 62Z" fill="#2f43a8" />
      {BARS.map((b) => (
        <rect key={b.x} x={b.x - 2.75} y={51 - b.h / 2} width="5.5" height={b.h} rx="2.75" fill={b.fill} />
      ))}
      {DOTS.map((x) => (
        <circle key={x} cx={x} cy="51" r="2.75" fill="#ffffff" />
      ))}
    </>
  );
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden className={tile ? "logo tile" : "logo"}>
      {tile ? (
        <>
          <rect width="100" height="100" rx="22" fill="#f7f1e5" />
          <g transform="translate(4 2) scale(.92)">{mark}</g>
        </>
      ) : (
        mark
      )}
    </svg>
  );
}
