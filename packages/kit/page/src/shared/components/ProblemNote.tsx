import type { ReactNode } from "react";
import { WORDS } from "@/lang";
import type { Problem } from "@/shared/lib";
import { Note } from "./core";

/** `place`: also says where it is. `children`: what can be done about it. */
export function ProblemNote({ problem: { level, where, message }, place = false, children }: { problem: Problem; place?: boolean; children?: ReactNode }) {
  return (
    <Note tone={level}>
      <strong>{WORDS.level[level]}: </strong>
      {place && <code>{where} </code>}
      {message} {children}
    </Note>
  );
}
