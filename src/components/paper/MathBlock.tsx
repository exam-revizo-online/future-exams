import pkg from "react-katex";
const { BlockMath, InlineMath } = pkg;

export function MathBlock({ tex, inline = false }: { tex: string; inline?: boolean }) {
  return inline ? <InlineMath math={tex} /> : <BlockMath math={tex} />;
}

