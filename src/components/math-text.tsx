import katex from "katex";
import "katex/dist/katex.min.css";
import { cn } from "@/lib/utils";

/** Renders book text; anything between $…$ is typeset as mathematics. */
export function MathText({ text, className }: { text: string; className?: string }) {
  const parts = text.split("$");
  return (
    <span className={cn("whitespace-pre-line leading-loose", className)}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span
            key={i}
            dir="ltr"
            className="mx-1 inline-block align-middle text-[1.08em]"
            dangerouslySetInnerHTML={{ __html: katex.renderToString(part, { throwOnError: false }) }}
          />
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </span>
  );
}
