import { Button } from "@sito/ui";
import type { EffectKind, EffectMoment } from "@terminal-void/engine";
import { useState } from "react";
import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { kindOf, passiveKinds, usedKinds, type BlockChoices, type BlockData, type MoveTable } from "@/shared/lib";

/** What a reaction spell can do to who hurt the hero. */
const ANSWERS: readonly EffectKind[] = ["damage", "condition"];

interface AddEffectProps {
  table: MoveTable;
  /** The player uses it; without this, it works by itself. */
  isUsed: boolean;
  /** It answers a hit. */
  isReaction: boolean;
  /** The effects it has now. */
  has: readonly BlockData[];
  choices: BlockChoices;
  onPick: (kind: EffectKind, moment: EffectMoment) => void;
}

/** The effects a skill or a spell can have, by name: first the ones that go with how it is used. When each one happens is chosen in its fields. */
export function AddEffect({ table, isUsed, isReaction, has, choices, onPick }: AddEffectProps) {
  const [isAll, setAll] = useState(false);
  const words = WORDS.things.skill;
  // A kind that needs something the game doesn't have would not be valid.
  const used = usedKinds(table)
    .filter((kind) => kind !== "shapeshift" || choices.enemies.length > 0)
    .map((kind): [EffectKind, EffectMoment] => [kind, "use"]);
  const byItself = passiveKinds(table, isReaction);
  // A reaction spell raises armor against a hit, or answers who hurt the hero: never both, and it has no time to be kept up.
  const answers = used.filter(([kind]) => ANSWERS.includes(kind));
  const reactions = has.some((block) => kindOf(block) === "armor.hurt") ? [] : has.length > 0 ? answers : [...byItself, ...answers];
  const grid = (kinds: readonly [EffectKind, EffectMoment][]) => (
    <div className="effects__kinds">
      {kinds.map(([kind, moment]) => (
        <button key={kind} type="button" className="choices__one" title={words.kinds[kind].info} onClick={() => onPick(kind, moment)}>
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
