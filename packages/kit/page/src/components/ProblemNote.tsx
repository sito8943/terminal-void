import { WORDS } from "../lang";
import type { Problem } from "../lib";
import { Note } from "./core";

/** `place`: also says where it is. */
export function ProblemNote({ problem: { level, where, message }, place = false }: { problem: Problem; place?: boolean }) {
  return (
    <Note tone={level}>
      <strong>{WORDS.level[level]}: </strong>
      {place && <code>{where} </code>}
      {message}
    </Note>
  );
}
