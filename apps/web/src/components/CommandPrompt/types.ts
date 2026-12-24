import type { RefObject } from "react";

export interface CommandPromptProps {
  /** True when the prompt asks for a name instead of a command. */
  askName: boolean;
  onSubmit: (text: string) => void;
  /** ↑ (-1) / ↓ (+1) pressed in the prompt. */
  onArrow?: (delta: -1 | 1) => void;
  /** ← (-1) / → (+1) pressed with nothing written: with a text they move along it. */
  onSideArrow?: (delta: -1 | 1) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
}
