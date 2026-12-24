import { Tooltip } from "@sito/ui";
import { WORDS } from "@/lang";
import type { Problem } from "@/shared/lib";

/** How many problems it has; what they say in a tooltip, on hover or focus. Nothing when there are none. */
export function ProblemsCount({ problems }: { problems: readonly Problem[] }) {
  if (problems.length === 0) return null;
  const said = problems.map(({ level, message }) => `${WORDS.level[level]}: ${message}`).join("\n");
  return (
    <Tooltip label={said} side="bottom">
      <button type="button" className="count count--button" aria-label={said}>
        {problems.length}
      </button>
    </Tooltip>
  );
}
