/** `error`: the game breaks or can't be finished. `warning`: it plays, but something is probably not what was meant. */
export interface Problem {
  level: "error" | "warning";
  /** Path to the place, like "rooms.pier.exits". */
  where: string;
  /** What is wrong and how to fix it, in plain English. */
  message: string;
}
