import { Fragment, useMemo } from "react";
import ReactKatex from "react-katex";
import "katex/dist/katex.min.css";

const { InlineMath, BlockMath } = ReactKatex;

type Part =
  | { type: "text"; value: string }
  | { type: "inline"; value: string }
  | { type: "block"; value: string };

// Tokenises a string into plain text + $...$ inline math + $$...$$ block math.
// Handles backslash-escaped dollars (\$) as literal.
function tokenise(input: string): Part[] {
  const parts: Part[] = [];
  let buf = "";
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === "\\" && input[i + 1] === "$") {
      buf += "$";
      i += 2;
      continue;
    }
    // Block math $$...$$
    if (ch === "$" && input[i + 1] === "$") {
      const end = input.indexOf("$$", i + 2);
      if (end !== -1) {
        if (buf) { parts.push({ type: "text", value: buf }); buf = ""; }
        parts.push({ type: "block", value: input.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }
    // Inline math $...$
    if (ch === "$") {
      // Find the next unescaped $
      let j = i + 1;
      while (j < input.length) {
        if (input[j] === "\\" && input[j + 1] === "$") { j += 2; continue; }
        if (input[j] === "$") break;
        j++;
      }
      if (j < input.length && j > i + 1) {
        const inner = input.slice(i + 1, j).replace(/\\\$/g, "$");
        // Only treat as math if inner contains a math-ish character
        if (/[\\^_{}=+\-*\/<>]|\\[a-zA-Z]+/.test(inner)) {
          if (buf) { parts.push({ type: "text", value: buf }); buf = ""; }
          parts.push({ type: "inline", value: inner });
          i = j + 1;
          continue;
        }
      }
    }
    buf += ch;
    i++;
  }
  if (buf) parts.push({ type: "text", value: buf });
  return parts;
}

export function MathText({ children, className }: { children: string; className?: string }) {
  const parts = useMemo(() => tokenise(children ?? ""), [children]);
  return (
    <span className={className}>
      {parts.map((p, idx) => {
        if (p.type === "text") return <Fragment key={idx}>{p.value}</Fragment>;
        try {
          if (p.type === "inline") return <InlineMath key={idx} math={p.value} />;
          return <BlockMath key={idx} math={p.value} />;
        } catch {
          return <Fragment key={idx}>{p.value}</Fragment>;
        }
      })}
    </span>
  );
}
