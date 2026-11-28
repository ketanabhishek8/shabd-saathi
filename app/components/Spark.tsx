/** Tiny bar chart of recent outcomes: tall green = said alone, short red = not said. */
export function Spark({ values }: { values: number[] }) {
  return (
    <span className="spark" aria-label={values.join(", ")}>
      {values.map((v, i) => (
        <i
          key={i}
          style={{
            height: `${((5 - v) / 5) * 100}%`,
            background: v === 0 ? "var(--ok)" : v >= 4 ? "var(--miss)" : "var(--primary)",
          }}
        />
      ))}
    </span>
  );
}
