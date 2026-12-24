import { FieldGroup, GameText, ProblemNote } from "@/shared/components";
import { WORDS } from "@/lang";
import { rowAt, summonedBy, TEXT_PARTS, thingAt } from "@/shared/lib";
import { FORMS } from "./forms";
import type { FormProps } from "./types";
import { problemsOfThing } from "./utils";

/** Its problems, its texts and its form: the same in the side panel and in its own page. */
export function ThingFields(props: FormProps) {
  const { id, project, actions } = props;
  const { texts } = project.editing;
  const Form = FORMS[actions.table];
  const place = ["content", actions.table, id];
  // Only potions say what they do: the game shows the numbers of a weapon.
  const isItem = actions.table === "items";
  // The others are only a name in the texts.
  const hasParts = TEXT_PARTS[actions.table] !== undefined;
  // A spell says what happens when an enemy uses it only if it calls others.
  const says = (part: string) => part !== "used" || actions.table !== "spells" || summonedBy(project.editing.data, id).length > 0;
  const parts = ["name", ...(isItem && thingAt(project.editing.data, "items", id).type === "weapon" ? [] : (TEXT_PARTS[actions.table] ?? []).filter(says))];
  return (
    <>
      {problemsOfThing(project, actions.table, id).map((problem) => (
        <ProblemNote key={problem.where + problem.message} problem={problem} />
      ))}
      {parts.map((part) => (
        <FieldGroup key={part} label={part === "used" ? WORDS.things.skill.used : WORDS.map.fields[part as "name" | "description"]}>
          <GameText row={rowAt(texts, hasParts ? [...place, part] : place)} />
        </FieldGroup>
      ))}
      <Form {...props} />
    </>
  );
}
