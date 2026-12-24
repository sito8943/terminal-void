import { NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { inGame, setInGame } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

interface ItemPriceProps extends FormProps {
  /** Of data/game.json, by item. */
  table: "shopItems" | "sellValues";
  label: string;
  hint: string;
}

export function ItemPrice({ id, project, actions, table, label, hint }: ItemPriceProps) {
  const { data } = project.editing;
  const price = inGame(data, table, id);
  return (
    <NumberField
      label={label}
      hint={hint}
      data-key={table}
      value={typeof price === "number" ? price : null}
      min={0}
      invalidText={WORDS.number(0, undefined)}
      onCommit={(next) => actions.run(id, setInGame(data, [table, id], next), label)}
    />
  );
}
