import type { Obj } from "../data";

export interface Subject {
  game: Obj;
  look: Obj;
}

/** A plain text, or a line built by a function. */
export type Field = "text" | "line";
