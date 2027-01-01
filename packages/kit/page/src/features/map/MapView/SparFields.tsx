import { FieldGroup, PickedList, SelectField } from "@/shared/components";
import { NumberField } from "@/shared/components/core";
import { WORDS } from "@/lang";
import { SPAR_DEFAULTS, sparWith, type SparData } from "@/shared/lib";

/** How far the opponent's level may be from the hero's, up or down. */
const MOST = 30;

export interface SparFieldsProps {
  spar: SparData;
  /** All the enemies of the game. */
  enemies: readonly string[];
  nameOf: (enemy: string) => string;
  onChange: (spar: SparData) => void;
}

/** What a room with sparring says: the opponents or their levels, what losing costs, and what winning gives. */
export function SparFields({ spar, enemies, nameOf, onChange }: SparFieldsProps) {
  const words = WORDS.map.spar;
  const [low, high] = spar.levels ?? SPAR_DEFAULTS.levels;
  const setLevels = (from: number, to: number) => onChange(sparWith(spar, "levels", [from, to]));
  const opponents = spar.enemies ?? [];
  const share = Math.round((spar.xpShare ?? SPAR_DEFAULTS.xpShare) * 100);
  return (
    <>
      <PickedList
        label={words.opponents}
        info={words.opponentsInfo}
        empty={words.madeUpHero}
        add={words.addOpponent}
        removeLabel={words.removeOpponent}
        dataKey="spar.enemies.add"
        picked={opponents}
        all={enemies}
        nameOf={nameOf}
        onChange={(next) => onChange(sparWith(spar, "enemies", next))}
      />
      {opponents.length > 0 ? (
        <p className="hint">{words.levelsUnused}</p>
      ) : (
        <FieldGroup label={words.levels} info={words.levelsInfo}>
          <div className="spar__levels">
            <NumberField label={words.from} isLabelHidden data-key="sparFrom" value={low} min={-MOST} max={high} isRequired invalidText={WORDS.number(-MOST, high)} onCommit={(next) => next !== null && setLevels(next, high)} />
            <span aria-hidden="true">–</span>
            <NumberField label={words.to} isLabelHidden data-key="sparTo" value={high} min={low} max={MOST} isRequired invalidText={WORDS.number(low, MOST)} onCommit={(next) => next !== null && setLevels(low, next)} />
          </div>
        </FieldGroup>
      )}
      <SelectField
        label={words.onLoss}
        info={words.onLossInfo}
        data-key="sparOnLoss"
        value={spar.onLoss ?? SPAR_DEFAULTS.onLoss}
        options={[
          { value: "keep", label: words.keep },
          { value: "respawn", label: words.respawn },
        ]}
        onChange={(onLoss) => onChange(sparWith(spar, "onLoss", onLoss === "respawn" ? "respawn" : "keep"))}
      />
      <NumberField
        label={words.xpShare}
        info={words.xpShareInfo}
        data-key="sparXp"
        value={share}
        min={0}
        max={100}
        isRequired
        invalidText={WORDS.number(0, 100)}
        onCommit={(next) => next !== null && onChange(sparWith(spar, "xpShare", next / 100))}
      />
    </>
  );
}
