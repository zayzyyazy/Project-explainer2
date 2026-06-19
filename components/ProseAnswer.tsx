"use client";

/** Renders LLM follow-up text — strips markdown junk, readable prose. */
export function ProseAnswer({ text }: { text: string }) {
  const cleaned = text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^Go deeper on:\s*/i, "")
    .trim();

  const blocks = cleaned.split(/\n\n+/);

  return (
    <div className="prose-answer">
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const isList = lines.every((l) => /^[-•*]\s/.test(l.trim()) || /^\d+\.\s/.test(l.trim()));

        if (isList && lines.length > 0) {
          return (
            <ul key={i} className="prose-list">
              {lines.map((line, j) => (
                <li key={j}>{line.replace(/^[-•*]\s*/, "").replace(/^\d+\.\s*/, "")}</li>
              ))}
            </ul>
          );
        }

        if (lines.length === 1 && lines[0].length < 60 && !lines[0].includes(".")) {
          return <p key={i} className="prose-heading">{lines[0]}</p>;
        }

        return (
          <p key={i} className="prose-p">
            {lines.join(" ")}
          </p>
        );
      })}
    </div>
  );
}
