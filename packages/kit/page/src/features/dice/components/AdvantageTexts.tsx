import { FieldGroup, GameText } from "@/shared/components";
import { WORDS } from "@/lang";
import { rowAt, valueAt, type Project } from "@/shared/lib";
import { advantageOf, chanceOf, chanceWith } from "@/features/dice/utils";

const KINDS = ["advantage", "disadvantage"] as const;

/** What players read of advantage and disadvantage, and what each one does to a critical hit. */
export function AdvantageTexts({ project: { editing } }: { project: Project }) {
  const words = WORDS.diceRules.advantage;
  const crit = valueAt(editing.data.rules, ["critRoll"]);
  const { way, amount } = advantageOf(valueAt(editing.data.rules, ["advantage"]));
  const critIn = (kind: (typeof KINDS)[number], usual: number) => (way === "bonus" ? words.sameCrit(usual) : words.crit(chanceWith(kind, usual, amount), usual));
  return (
    <FieldGroup label={words.label} info={words.info}>
      <div className="dice-rules__fields dice-rules__fields--wide">
        {KINDS.map((kind) => (
          <div key={kind}>
            <GameText row={rowAt(editing.texts, ["words", "rolls", kind])} label={words.says[kind]} />
            {typeof crit === "number" && <p className="hint">{critIn(kind, chanceOf("from", crit))}</p>}
          </div>
        ))}
      </div>
    </FieldGroup>
  );
}
