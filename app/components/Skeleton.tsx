// Placeholders shaped like each page, shown while its data loads from this phone's storage.
// They shimmer, appear only after a short pause (so a fast load never flickers), and are
// hidden from screen readers apart from one "loading" status.

type Kind = "home" | "list" | "doc" | "practice" | "form";

const Line = ({ w, h = 14 }: { w: string; h?: number }) => <span className="sk" style={{ width: w, height: h }} />;

export function Skeleton({ kind }: { kind: Kind }) {
  return (
    <main className={kind === "practice" ? "practice sk-page" : "wrap stack sk-page"} role="status" aria-busy="true" aria-label="Loading">
      {kind === "home" && (
        <>
          <div className="sk-col">
            <Line w="38%" h={12} />
            <Line w="62%" h={44} />
          </div>
          <div className="bento">
            <span className="sk sk-tile sk-hero" />
            <span className="sk sk-tile sk-tall" />
            <span className="sk sk-tile" />
            <span className="sk sk-tile" />
            <span className="sk sk-tile" />
            <span className="sk sk-tile sk-wide" />
            <span className="sk sk-tile" />
            <span className="sk sk-tile" />
          </div>
        </>
      )}

      {kind === "list" && (
        <>
          <div className="row" style={{ justifyContent: "space-between", paddingTop: 10 }}>
            <Line w="34%" h={40} />
            <span className="sk" style={{ width: 132, height: 48, borderRadius: 999 }} />
          </div>
          <div className="sk-col">
            <Line w="48%" h={22} />
            <Line w="70%" h={12} />
          </div>
          <div className="word-list">
            {Array.from({ length: 6 }, (_, i) => (
              <div className="sk-col" key={i}>
                <span className="sk sk-photo" />
                <Line w="60%" />
              </div>
            ))}
          </div>
        </>
      )}

      {kind === "doc" && (
        <>
          <Line w="58%" h={40} />
          <div className="stats">
            {Array.from({ length: 3 }, (_, i) => <span className="sk sk-tile" style={{ minHeight: 104 }} key={i} />)}
          </div>
          {Array.from({ length: 3 }, (_, i) => (
            <div className="card sk-col" key={i}>
              <Line w="44%" h={22} />
              <Line w="100%" />
              <Line w="92%" />
              <Line w="66%" />
            </div>
          ))}
        </>
      )}

      {kind === "form" && (
        <div className="card sk-col">
          <Line w="50%" h={40} />
          <span className="sk sk-photo" style={{ width: "min(100%, 240px)" }} />
          <span className="sk" style={{ height: 120, borderRadius: 18 }} />
          {Array.from({ length: 3 }, (_, i) => (
            <div className="sk-col" key={i}>
              <Line w="24%" h={12} />
              <span className="sk" style={{ height: 52, borderRadius: 14 }} />
            </div>
          ))}
        </div>
      )}

      {kind === "practice" && (
        <>
          <div className="practice-top"><span className="sk" style={{ height: 8, flex: 1 }} /></div>
          <div className="stage">
            <span className="sk sk-photo sk-print" />
            <Line w="46%" h={30} />
          </div>
          <footer className="carer-zone">
            <span className="sk sk-dark" style={{ width: "40%", height: 12 }} />
            <div className="carer-buttons">
              <span className="sk sk-dark" style={{ height: 52 }} />
              <span className="sk sk-dark" style={{ height: 52 }} />
              <span className="sk sk-dark" style={{ width: 56, height: 52 }} />
            </div>
          </footer>
        </>
      )}
    </main>
  );
}
