export function Marks({ value }: { value: number }) {
  return (
    <span
      className="paper-mark inline-flex items-center rounded-md bg-[var(--paper-accent-soft)] px-2.5 py-1 text-sm"
      aria-label={`${value} marks`}
    >
      [{value}]
    </span>
  );
}
