import { EmptyState } from "@sito/ui";
import { Link, ProblemNote } from "@/shared/components";
import { useStudio } from "@/shared/hooks";
import { langName, placeOf, WORDS } from "@/lang";
import { addressOf, type Problem, type ViewProps } from "@/shared/lib";

/** What the checker says of the whole game: first the game itself, then the texts of each language. */
export function CheckerView({ project: { problems, editing } }: ViewProps) {
  const { pickLang } = useStudio();
  const words = WORDS.checker;
  if (problems.length === 0) return <EmptyState title={words.none} text={words.noneText} />;
  const errors = problems.filter(({ level }) => level === "error").length;
  const byLang = Map.groupBy(problems, ({ where }) => editing.langs.find((lang) => where.startsWith(`texts.${lang}.`)));
  const ofGame = byLang.get(undefined) ?? [];
  const groupOf = ({ where }: Problem) => placeOf(where.split(".").slice(2)).group;
  return (
    <>
      <h2>{words.counts(errors, problems.length - errors)}</h2>
      {ofGame.length > 0 && (
        <section>
          <h3>{words.game}</h3>
          {ofGame.map((problem) => (
            <ProblemNote key={problem.where + problem.message} problem={problem} place />
          ))}
        </section>
      )}
      {editing.langs
        .map((lang) => ({ lang, own: byLang.get(lang) ?? [] }))
        .filter(({ own }) => own.length > 0)
        .map(({ lang, own }) => (
          <section key={lang}>
            <h3>{words.textsIn(langName(lang), own.length)}</h3>
            {own.map((problem) => (
              <ProblemNote key={problem.where + problem.message} problem={problem} place>
                <Link href={addressOf("texts", groupOf(problem))} aria-label={words.writeAt(problem.where)} onClick={() => pickLang(lang)}>
                  {words.write}
                </Link>
              </ProblemNote>
            ))}
          </section>
        ))}
    </>
  );
}
