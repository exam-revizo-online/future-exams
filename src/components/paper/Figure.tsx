import type { ReactNode } from "react";

export function Figure({
  caption,
  children,
  maxWidth = 480,
}: {
  caption?: string;
  children: ReactNode;
  maxWidth?: number;
}) {
  return (
    <figure className="paper-figure">
      <div style={{ maxWidth, margin: "0 auto" }}>{children}</div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
