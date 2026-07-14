import type { ReactNode } from "react";

export function DataTable({
  headers,
  rows,
  caption,
}: {
  headers: string[];
  rows: ReactNode[][];
  caption?: string;
}) {
  return (
    <div className="my-5 -mx-4 md:mx-0 overflow-x-auto">
      <table className="paper-table">
        {caption && <caption className="text-left text-sm text-[var(--paper-muted)] mb-2">{caption}</caption>}
        <thead>
          <tr>{headers.map((h, i) => <th key={i}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
