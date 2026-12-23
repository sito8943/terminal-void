import { EmptyState } from "@sito/ui";
import { ProblemNote } from "../components";
import { WORDS } from "../lang";
import type { ViewProps } from "../lib";

/** What the checker says of the whole game. */
export function CheckerView({ project: { problems } }: ViewProps) {
  if (problems.length === 0) return <EmptyState title={WORDS.checker.none} text={WORDS.checker.noneText} />;
  const errors = problems.filter(({ level }) => level === "error").length;
  return (
    <>
      <h2>{WORDS.checker.counts(errors, problems.length - errors)}</h2>
      {problems.map((problem) => (
        <ProblemNote key={problem.where + problem.message} problem={problem} place />
      ))}
    </>
  );
}
