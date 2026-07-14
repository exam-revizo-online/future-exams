import type { ReactNode } from "react";

export function SourceBox({
  label = "Source",
  attribution,
  children,
}: {
  label?: string;
  attribution?: string;
  children: ReactNode;
}) {
  return (
    <figure className="paper-source my-5">
      <figcaption className="paper-eyebrow mb-2" style={{ color: "var(--paper-accent-2)" }}>{label}</figcaption>
      <blockquote>{children}</blockquote>
      {attribution && (
        <p className="mt-3 text-sm text-[var(--paper-muted)] italic">, {attribution}</p>
      )}
    </figure>
  );
}
