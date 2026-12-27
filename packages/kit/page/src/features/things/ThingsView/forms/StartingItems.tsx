import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, setStartingItem, startingItemsOf } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { NumberedLinks } from "./NumberedLinks";

type StartingProps = FormProps & { table: "classes" | "races" };

/** Most of one item a hero can start with. */
const MOST = 99;

/** What new heroes of a class or a race carry: one row per item, with how many and a ✕, and a menu to add one. */
export function StartingItems({ id, table, project, actions }: StartingProps) {
  const { data } = project.editing;
  const words = WORDS.things.starting;
  const rows = startingItemsOf(data, table, id);
  const set = (item: string, count: number) => void actions.run(id, [setStartingItem(data, table, id, item, count)], words.label);
  return (
    <FieldGroup label={words.label} info={table === "classes" ? words.classInfo : words.raceInfo}>
      {rows.length === 0 && <p className="hint">{words.none}</p>}
      <NumberedLinks
        table="items"
        rows={rows}
        addable={idsOf(data.items).filter((item) => !rows.some(([one]) => one === item))}
        min={1}
        max={MOST}
        dataKey="startingItems"
        words={{ add: words.add, head: words.head, numberOf: words.howMany, remove: words.remove }}
        project={project}
        actions={actions}
        onSet={set}
      />
    </FieldGroup>
  );
}
