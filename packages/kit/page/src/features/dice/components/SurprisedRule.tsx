import { AutocompleteField, ProblemNote } from "@/shared/components";
import { useChange } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { dataEdit, nameIn, problemsAt, valueAt, type Project } from "@/shared/lib";
import { conditionOptions } from "@/features/things";

const RULE = "surprised";

/** The condition the surprised side starts a battle with. */
export function SurprisedRule({ project: { editing, problems } }: { project: Project }) {
  const change = useChange();
  const words = WORDS.diceRules.surprised;
  const value = valueAt(editing.data.rules, [RULE]);
  const now = typeof value === "string" ? value : "";
  const options = conditionOptions(editing.data, (id, table = "conditions") => nameIn(editing.texts, editing.lang, table, id));
  return (
    <>
      <AutocompleteField
        label={words.condition}
        info={words.info}
        data-key={RULE}
        value={now}
        options={[{ value: "", label: words.none }, ...(now && !options.some((one) => one.value === now) ? [{ value: now, label: now }] : []), ...options]}
        onChange={(next) => void change([dataEdit(editing.data, "rules", [RULE], next || null)], words.condition)}
      />
      {problemsAt(problems, `rules.${RULE}`).map((problem) => (
        <ProblemNote key={problem.message} problem={problem} />
      ))}
    </>
  );
}
