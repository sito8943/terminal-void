import { useState } from "react";
import type { OptionCursor } from "./types";
import { wrapIndex } from "./utils";

/**
 * Keyboard highlight over a list of options. Resets to the first option whenever `screenKey`
 * changes (new screen or different options).
 */
export function useOptionCursor(count: number, screenKey: string): OptionCursor {
  const [state, setState] = useState({ key: screenKey, index: 0 });
  const index = count <= 0 ? -1 : state.key === screenKey ? Math.min(state.index, count - 1) : 0;

  return {
    index,
    move: (delta) => setState({ key: screenKey, index: wrapIndex(Math.max(index, 0), delta, count) }),
    select: (i) => setState({ key: screenKey, index: i }),
  };
}
