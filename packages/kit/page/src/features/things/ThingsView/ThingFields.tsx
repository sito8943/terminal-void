import { useEffect, useState } from "react";
import { FieldGroup, GameText, ProblemNote, Tabs } from "@/shared/components";
import { WORDS } from "@/lang";
import { calledBy, nameRowAt, rowAt, setTabInAddress, tabInAddress, TEXT_PARTS, thingAt, type ThingTable } from "@/shared/lib";
import { FORMS, PARTS } from "./forms";
import type { FormProps } from "./types";
import { problemsOfThing } from "./utils";

/** The tab last open in each table's pages, so the next enemy opens where the last one was. */
const lastPart = new Map<ThingTable, string>();

/** Its texts and its form: the same in the side panel and in its own page, where a long form is in tabs. In the panel its problems go first; in its page, they are on the count by its name. */
export function ThingFields({ isTabbed = false, ...props }: FormProps & { isTabbed?: boolean }) {
  const { id, project, actions } = props;
  const { texts } = project.editing;
  const Form = FORMS[actions.table];
  const parts = isTabbed ? PARTS[actions.table] : undefined;
  // The one in the address first, so a reload stays on it; then the last one open in this table.
  const [part, setPart] = useState(() => [tabInAddress(), lastPart.get(actions.table)].find((one) => one !== undefined && parts?.includes(one)) ?? parts?.[0] ?? "");
  useEffect(() => {
    if (parts !== undefined && part) setTabInAddress(part);
  }, [parts, part]);
  const place = ["content", actions.table, id];
  // Only potions say what they do: the game shows the numbers of a weapon.
  const isItem = actions.table === "items";
  // The others are only a name in the texts.
  const hasParts = TEXT_PARTS[actions.table] !== undefined;
  // A spell says what happens when an enemy uses it only if it calls others.
  const says = (one: string) => one !== "used" || actions.table !== "spells" || calledBy(project.editing.data, id, "spells").length > 0;
  const textParts = ["name", ...(isItem && thingAt(project.editing.data, "items", id).type === "weapon" ? [] : (TEXT_PARTS[actions.table] ?? []).filter(says))];
  // A check has no name in the texts: it is its id.
  const textGroups = (actions.table === "checks" ? [] : textParts).map((one) => (
    <FieldGroup key={one} label={one === "used" ? WORDS.things.skill.used : WORDS.map.fields[one as "name" | "short" | "description"]}>
      <GameText row={!hasParts ? rowAt(texts, place) : one === "name" ? nameRowAt(texts, place) : rowAt(texts, [...place, one])} />
    </FieldGroup>
  ));
  const problems = isTabbed ? [] : problemsOfThing(project, actions.table, id).map((problem) => <ProblemNote key={problem.where + problem.message} problem={problem} />);
  if (!parts) {
    return (
      <>
        {problems}
        {textGroups}
        <Form {...props} />
      </>
    );
  }
  const pick = (next: string) => {
    lastPart.set(actions.table, next);
    setPart(next);
  };
  const labels: Readonly<Record<string, string>> = (WORDS.things.parts as Partial<Record<ThingTable, Record<string, string>>>)[actions.table] ?? {};
  const tabs = parts.map((one, at) => ({
    key: one,
    label: labels[one] ?? one,
    content: (
      <>
        {at === 0 && textGroups}
        <Form {...props} part={one} />
      </>
    ),
  }));
  return (
    <>
      {problems}
      <Tabs label={WORDS.things.partsOf(WORDS.things.one[actions.table])} tabs={tabs} current={part} onPick={pick} />
    </>
  );
}
