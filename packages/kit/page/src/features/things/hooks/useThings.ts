import { WORDS } from "@/lang";
import { addThing, dataEdit, nameIn, removeThing, type Edit, type NewThing, type Path, type Project, type ThingTable } from "@/shared/lib";
import { useChange } from "@/shared/hooks/useChange";

/** What a maker can do to the things of a table. Each one is saved at once, and undone at once. */
export function useThings({ editing: { data, texts, langs, lang } }: Project, table: ThingTable) {
  const change = useChange();
  const nameOf = (id: string, from: string = table) => nameIn(texts, lang, from, id);
  return {
    table,
    nameOf,
    /** `what`: the label of the field. */
    run: (id: string, edits: readonly Edit[], what: string) => change(edits, WORDS.changed(what, nameOf(id))),
    set: (id: string, path: Path, value: unknown, what: string) => change([dataEdit(data, table, [id, ...path], value)], WORDS.changed(what, nameOf(id))),
    add: (thing: Omit<NewThing, "table">) => change(addThing(data, texts, { ...thing, table }), WORDS.added(thing.names[lang ?? ""] || thing.id), { tell: true }),
    remove: (id: string) => change(removeThing(data, texts, langs, table, id), WORDS.deleted(nameOf(id)), { tell: true }),
  };
}

export type ThingActions = ReturnType<typeof useThings>;
