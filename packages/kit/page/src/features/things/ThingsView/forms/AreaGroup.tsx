import { faChevronDown, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { useId } from "react";
import { NumberField, RemovableList, SelectField, type Option } from "@/shared/components";
import { WORDS } from "@/lang";
import { groupWith, type GroupData } from "@/shared/lib";
import { countedNames } from "@/features/things/ThingsView/utils";

interface AreaGroupProps {
  group: GroupData;
  /** Its place in the list, from 1. */
  number: number;
  /** From 0 to 1. `null`: it doesn't show up at the level the maker looks at. */
  chance: number | null;
  maxLevel: number;
  /** The enemies that can join. */
  enemies: readonly Option[];
  nameOf: (enemy: string) => string;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (group: GroupData) => Promise<boolean>;
  onRemove: () => void;
}

/** One group in a line: who and how likely. Open, everything about it can be changed. */
export function AreaGroup({ group, number, chance, maxLevel, enemies, nameOf, isOpen, onToggle, onChange, onRemove }: AreaGroupProps) {
  const words = WORDS.things.area;
  const bodyId = useId();
  const { enemies: members = [], minLevel, maxLevel: lastLevel, weight } = group;
  const top = lastLevel ?? maxLevel;
  const bottom = minLevel ?? 1;
  // Without anybody it is no group.
  const leave = (index: number) => (members.length > 1 ? void onChange({ ...group, enemies: members.filter((_, i) => i !== index) }) : onRemove());

  return (
    <div className="group" role="group" aria-label={words.group(number)}>
      <button type="button" className="group__summary" aria-expanded={isOpen} aria-controls={bodyId} onClick={onToggle}>
        <span className="group__names">{countedNames(members, nameOf) || words.emptyGroup}</span>
        <span className="group__chance">{chance === null ? words.absent : `${Math.round(chance * 100)}%`}</span>
        <FontAwesomeIcon className="group__chevron" icon={faChevronDown} />
      </button>
      {isOpen && (
        <div id={bodyId} className="group__body">
          <RemovableList items={members.map((enemy) => ({ id: enemy, name: nameOf(enemy) }))} removeLabel={words.leave} onRemove={(_, index) => leave(index)} />
          <SelectField label={words.join} isLabelHidden data-key="join" value="" options={[{ value: "", label: words.join }, ...enemies]} onChange={(enemy) => enemy && void onChange({ ...group, enemies: [...members, enemy] })} />
          <div className="numbers">
            <NumberField label={words.from} hint={words.fromHint} data-key="min" value={minLevel ?? null} min={1} max={top} invalidText={WORDS.number(1, top)} onCommit={(next) => onChange(groupWith(group, "minLevel", next))} />
            <NumberField label={words.to} hint={words.toHint} data-key="max" value={lastLevel ?? null} min={bottom} max={maxLevel} invalidText={WORDS.number(bottom, maxLevel)} onCommit={(next) => onChange(groupWith(group, "maxLevel", next))} />
            <NumberField label={words.weight} hint={words.weightHint} data-key="weight" value={weight ?? null} min={1} max={99} invalidText={WORDS.number(1, 99)} onCommit={(next) => onChange(groupWith(group, "weight", next))} />
          </div>
          <div>
            <Button variant="outlined" color="error" size="sm" onClick={onRemove}>
              <FontAwesomeIcon icon={faTrash} />
              {words.removeGroup}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
