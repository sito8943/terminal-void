import type { RefObject } from "react";

export interface CommandPromptProps {
  /** True when the prompt asks for a name instead of a command. */
  askName: boolean;
  onSubmit: (text: string) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
}
