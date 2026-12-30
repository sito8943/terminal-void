import { Button } from "@sito/ui";
import { EFFECTS, type EffectKind } from "@terminal-void/engine";
import { useState } from "react";
import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import type { BlockChoices, MoveTable } from "@/shared/lib";

const ONE_OF = { skills: "skill", spells: "spell" } as const;

interface AddEffectProps {
  table: MoveTable;
  /** The player uses it; without this, it works by itself. */
  isUsed: boolean;
  /** The kinds it has now. */
  has: readonly string[];
  choices: BlockChoices;
  onPick: (kind: EffectKind) => void;
}

/** The effects a skill or a spell can have, by name: first the ones that go with how it is used. */
export function AddEffect({ table, isUsed, has, choices, onPick }: AddEffectProps) {
  const [isAll, setAll] = useState(false);
  const words = WORDS.things.skill;
  // A kind that needs something the game doesn't have would not be valid.
  const offered = (Object.keys(EFFECTS) as EffectKind[]).filter((kind) => (EFFECTS[kind].only ?? ONE_OF[table]) === ONE_OF[table] && (kind !== "spellBonus" || choices.spells.length > 0) && (kind !== "shapeshift" || choices.enemies.length > 0));
  const used = offered.filter((kind) => EFFECTS[kind].when[0] === "use");
  const byItself = offered.filter((kind) => EFFECTS[kind].when[0] !== "use");
  // A reaction spell raises armor against a hit, or answers who hurt the hero: never both, and it has no time to be kept up.
  const answers = used.filter((kind) => EFFECTS[kind].to.includes("enemy") && kind !== "mark");
  const reactions = has.includes("armor") ? [] : has.length > 0 ? answers : [...byItself, ...answers];
  const grid = (kinds: readonly EffectKind[]) => (
    <div className="effects__kinds">
      {kinds.map((kind) => (
        <button key={kind} type="button" className="choices__one" title={words.kinds[kind].info} onClick={() => onPick(kind)}>
          {words.kinds[kind].label}
        </button>
      ))}
    </div>
  );
  return (
    <FieldGroup label={words.pickBlock}>
      {grid(isUsed ? used : table === "spells" ? reactions : byItself)}
      {!isUsed && table === "spells" && reactions.length === 0 && <p className="hint">{words.onlyArmor}</p>}
      {isUsed && byItself.length > 0 && !isAll && (
        <Button variant="text" size="sm" className="effects__all" onClick={() => setAll(true)}>
          {words.byItself}
        </Button>
      )}
      {isUsed && isAll && grid(byItself)}
    </FieldGroup>
  );
}
