import { WORDS } from "../lang";
import type { Problem } from "../lib";

/** `place`: also says where it is. */
export function ProblemNote({ problem: { level, where, message }, place = false }: { problem: Problem; place?: boolean }) {
  return (
    <p className={`note note--${level}`}>
      <strong>{WORDS.level[level]}: </strong>
      {place && <code>{where} </code>}
      {message}
    </p>
  );
}
