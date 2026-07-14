export function InstructionsPanel({
  title = "Instructions",
  items,
  info,
}: {
  title?: string;
  items: string[];
  info?: string[];
}) {
  return (
    <section className="my-8 grid gap-4 md:grid-cols-2">
      <div className="paper-panel">
        <h2 className="paper-eyebrow mb-3">{title}</h2>
        <ul className="space-y-2 paper-instruction list-disc pl-5">
          {items.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      </div>
      {info && info.length > 0 && (
        <div className="paper-panel" style={{ borderLeftColor: "var(--paper-accent-2)", background: "var(--paper-accent-2-soft)" }}>
          <h2 className="paper-eyebrow mb-3">Information</h2>
          <ul className="space-y-2 paper-instruction list-disc pl-5">
            {info.map((t, i) => <li key={i}>{t}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
