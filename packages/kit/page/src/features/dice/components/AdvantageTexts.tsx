import { FieldGroup, GameText } from "@/shared/components";
import { WORDS } from "@/lang";
import { rowAt, valueAt, type Project } from "@/shared/lib";
import { chanceOf, chanceWith } from "@/features/dice/utils";

const KINDS = ["advantage", "disadvantage"] as const;

/** Two d20, and the best or the worst counts: the engine's rule. The game writes what players read of it, and sees what it does to a critical hit. */
export function AdvantageTexts({ project: { editing } }: { project: Project }) {
  const words = WORDS.diceRules.advantage;
  const crit = valueAt(editing.data.rules, ["critRoll"]);
  return (
    <FieldGroup label={words.label} info={words.info}>
      <div className="dice-rules__fields dice-rules__fields--wide">
        {KINDS.map((kind) => (
          <div key={kind}>
            <GameText row={rowAt(editing.texts, ["words", "rolls", kind])} label={words.says[kind]} />
            {typeof crit === "number" && <p className="hint">{words.crit(chanceWith(kind, chanceOf("from", crit)), chanceOf("from", crit))}</p>}
          </div>
        ))}
      </div>
    </FieldGroup>
  );
}
