import { segments } from "@/shared/lib/utils";
import type { RichTextProps } from "./types";

/** Text with dice details colored apart from the story text. */
export function RichText({ line, length }: RichTextProps) {
  return (
    <>
      {segments(line, length).map((s, i) =>
        s.dice ? (
          <span key={i} className="text-dice not-italic">
            {s.text}
          </span>
        ) : (
          s.text
        ),
      )}
    </>
  );
}
