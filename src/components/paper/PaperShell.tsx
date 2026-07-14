import type { ReactNode } from "react";

export function PaperShell({
  children,
  aside,
  className = "",
}: {
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`paper-scope min-h-screen py-8 ${className}`}>
      <div className={`mx-auto max-w-6xl px-4 ${aside ? "lg:grid lg:grid-cols-[1fr_260px] lg:gap-8" : ""}`}>
        <main className="paper-page">{children}</main>
        {aside ? <aside className="mt-6 lg:mt-0 paper-no-print">{aside}</aside> : null}
      </div>
    </div>
  );
}
