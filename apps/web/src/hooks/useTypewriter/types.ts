export interface TypewriterLine {
  id: number;
  text: string;
  /** Shown at once (e.g. what the player typed). */
  instant?: boolean;
}

/** Lines before `id` are fully shown; line `id` shows `char` characters; later lines are hidden. */
export interface Cursor {
  id: number;
  char: number;
}

export interface Typewriter {
  /** Visible part of a line, or null if not reached yet. */
  reveal: (line: TypewriterLine) => string | null;
  /** True when every line is fully shown. */
  done: boolean;
  /** Shows everything at once. */
  skip: () => void;
  /** Changes on every typed character (for auto-scroll). */
  progress: number;
}
