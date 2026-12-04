/** Remove presentation-only Markdown that otherwise hides numbered allocations. */
export function normalizePaperFormatting(text: string): string {
  return text.split(/\r?\n/).map((line) => {
    if (/^\s*```/.test(line)) return "";
    return line.replace(/\*\*/g, "").replace(/^\s*#{1,6}\s+(?=(?:Question\s+)?\d)/i, "").replace(/^\s*[-*]\s+(?=(?:Question\s+)?\d)/i, "");
  }).join("\n");
}