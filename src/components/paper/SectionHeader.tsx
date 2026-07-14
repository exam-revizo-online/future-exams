export function SectionHeader({
  label,
  title,
  totalMarks,
}: {
  label: string;
  title?: string;
  totalMarks?: number;
}) {
  return (
    <div className="mt-10 mb-6 pb-3 border-b-2 border-[var(--paper-accent)]">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="paper-eyebrow">{label}</p>
          {title && <h2 className="paper-section-heading mt-1">{title}</h2>}
        </div>
        {typeof totalMarks === "number" && (
          <span className="paper-mark text-sm">Total: {totalMarks} marks</span>
        )}
      </div>
    </div>
  );
}
