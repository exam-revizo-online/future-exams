import { BlockMath, InlineMath } from "react-katex";

export function MathBlock({ tex, inline = false }: { tex: string; inline?: boolean }) {
  return inline ? <InlineMath math={tex} /> : <BlockMath math={tex} />;
}
