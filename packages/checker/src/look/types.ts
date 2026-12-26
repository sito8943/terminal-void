import type { Obj } from "../data";

export interface Subject {
  game: Obj;
  look: Obj;
}

/** A plain text, a line built by a function, or a name that may come with more (`"Goblin"`, `{ name, description }`, `{ name, used }`). */
export type Field = "text" | "line" | "named";
