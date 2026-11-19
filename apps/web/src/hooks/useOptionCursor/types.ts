export interface OptionCursor {
  /** Highlighted option index (-1 when there are no options). */
  index: number;
  /** Moves the highlight by `delta`, wrapping around. */
  move: (delta: number) => void;
  /** Highlights a given option (e.g. on mouse hover). */
  select: (index: number) => void;
}
