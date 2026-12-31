import { placeOf } from "@/lang";
import { FieldGroup, GameText } from "@/shared/components";
import type { TextRow } from "@/shared/lib";
import { labelOf } from "./views";

/** Some of a screen's texts, each to be written. */
export const Texts = ({ title, rows }: { title: string; rows: readonly TextRow[] }) =>
  rows.length > 0 && (
    <FieldGroup label={title}>
      {rows.map((row) => (
        <GameText key={row.path.join("\n")} row={row} label={labelOf(placeOf(row.path))} />
      ))}
    </FieldGroup>
  );
