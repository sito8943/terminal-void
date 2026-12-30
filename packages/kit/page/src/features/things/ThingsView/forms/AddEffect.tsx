import { Button } from "@sito/ui";
import { EFFECTS, type SkillEffectKind } from "@terminal-void/engine";
import { useState } from "react";
import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import type { BlockChoices, SkillCost } from "@/shared/lib";

interface AddEffectProps {
  cost: SkillCost | undefined;
  choices: BlockChoices;
  onPick: (kind: SkillEffectKind) => void;
}

/** The effects a skill can have, by name: first the ones that go with how it is used. */
export function AddEffect({ cost, choices, onPick }: AddEffectProps) {
  const [isAll, setAll] = useState(false);
  const words = WORDS.things.skill;
  // A kind that needs something the game doesn't have would not be valid.
  const offered = (Object.keys(EFFECTS) as SkillEffectKind[]).filter((kind) => (kind !== "spellBonus" || choices.spells.length > 0) && (kind !== "shapeshift" || choices.enemies.length > 0));
  const used = offered.filter((kind) => EFFECTS[kind].when === "use");
  const byItself = offered.filter((kind) => EFFECTS[kind].when !== "use");
  // Nobody uses a passive skill or a reaction: only what works by itself would happen.
  const isUsed = cost !== "passive" && cost !== "reaction";
  const grid = (kinds: readonly SkillEffectKind[]) => (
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
      {grid(isUsed ? used : byItself)}
      {isUsed && !isAll && (
        <Button variant="text" size="sm" className="effects__all" onClick={() => setAll(true)}>
          {words.byItself}
        </Button>
      )}
      {isUsed && isAll && grid(byItself)}
    </FieldGroup>
  );
}
