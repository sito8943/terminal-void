import { AutocompleteField, ProblemNote } from "@/shared/components";
import { useChange } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { dataEdit, idsOf, nameIn, problemsAt, savesIn, valueAt, type Project } from "@/shared/lib";

const RULE = "concentration";

/** The save that keeps a spell with concentration up when the hero is hurt. */
export function ConcentrationRule({ project: { editing, problems } }: { project: Project }) {
  const change = useChange();
  const words = WORDS.diceRules.concentration;
  const save = valueAt(editing.data.rules, [RULE, "save"]);
  const now = typeof save === "string" ? save : "";
  const saves = savesIn(editing.data);
  // Without a table of stats, the saves are the plain three.
  const plain: Readonly<Record<string, string>> = WORDS.things.class.saveNames;
  const nameOf = (id: string) => (idsOf(editing.data.stats).length > 0 ? nameIn(editing.texts, editing.lang, "stats", id) : (plain[id] ?? id));
  return (
    <>
      <AutocompleteField
        label={words.save}
        info={words.info}
        data-key="concentration.save"
        value={now}
        options={[{ value: "", label: words.never }, ...(now && !saves.includes(now) ? [now, ...saves] : saves).map((value) => ({ value, label: nameOf(value) }))]}
        onChange={(next) => void change([dataEdit(editing.data, "rules", [RULE], next ? { save: next } : null)], words.save)}
      />
      {problemsAt(problems, `rules.${RULE}`).map((problem) => (
        <ProblemNote key={problem.message} problem={problem} />
      ))}
    </>
  );
}
