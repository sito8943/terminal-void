import { faLocationDot, faMinus, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import { MAX_GROUP } from "@terminal-void/engine";
import { useState } from "react";
import { AutocompleteField, NumberField, type Option } from "@/shared/components";
import { WORDS } from "@/lang";
import { groupIn, groupWith, type Chance, type GroupData } from "@/shared/lib";
import { GroupPlacesDialog, type GroupPlace } from "./GroupPlacesDialog";

interface AreaGroupProps {
  group: GroupData;
  /** Its place in the list, from 1. */
  number: number;
  /** Over the rooms where it shows up. `null`: it doesn't show up at the level the maker looks at. */
  chance: Chance | null;
  maxLevel: number;
  /** The enemies that can join. */
  enemies: readonly Option[];
  nameOf: (enemy: string) => string;
  /** The scenarios of its area, with their rooms. */
  places: readonly GroupPlace[];
  placeName: (id: string, from: "scenarios" | "rooms") => string;
  onChange: (group: GroupData) => Promise<boolean>;
  onRemove: () => void;
}

/** One group in a line, with everything about it in sight: who, at which levels, how often, how likely. */
export function AreaGroup({ group, number, chance, maxLevel, enemies, nameOf, places, placeName, onChange, onRemove }: AreaGroupProps) {
  const [isPlacing, setIsPlacing] = useState(false);
  const words = WORDS.things.area;
  const { enemies: members = [], minLevel, maxLevel: lastLevel, weight } = group;
  const top = lastLevel ?? maxLevel;
  const bottom = minLevel ?? 1;
  const counted = [...Map.groupBy(members, (enemy) => enemy)].map(([enemy, all]) => ({ enemy, count: all.length }));
  const isFull = members.length >= MAX_GROUP;
  const withMembers = (next: readonly string[]) => (next.length > 0 ? void onChange({ ...group, enemies: next }) : onRemove());
  // One more goes next to the others like it, so the file reads the same.
  const more = (enemy: string) => {
    const at = members.lastIndexOf(enemy);
    withMembers(at < 0 ? [...members, enemy] : [...members.slice(0, at + 1), enemy, ...members.slice(at + 1)]);
  };
  const fewer = (enemy: string) => {
    const at = members.lastIndexOf(enemy);
    withMembers(members.filter((_, i) => i !== at));
  };
  const low = chance === null ? 0 : Math.round(chance.low * 100);
  const percent = chance === null ? 0 : Math.round(chance.high * 100);
  const where = [...(group.scenarios ?? []).map((one) => placeName(one, "scenarios")), ...(group.rooms ?? []).map((one) => placeName(one, "rooms"))].join(", ");

  return (
    <div className={chance === null ? "group group--absent" : "group"} role="group" aria-label={words.group(number)}>
      <div className="group__enemies">
        {counted.map(({ enemy, count }) => (
          <span key={enemy} className="group__enemy">
            <span className="group__enemy-name">{nameOf(enemy)}</span>
            <IconButton size="sm" aria-label={words.fewer(nameOf(enemy))} icon={<FontAwesomeIcon icon={faMinus} />} onClick={() => fewer(enemy)} />
            <span className="group__count" aria-label={words.howMany(count)}>
              {count}
            </span>
            <IconButton size="sm" aria-label={words.more(nameOf(enemy))} title={isFull ? words.full(MAX_GROUP) : undefined} disabled={isFull} icon={<FontAwesomeIcon icon={faPlus} />} onClick={() => more(enemy)} />
          </span>
        ))}
        {isFull ? (
          <span className="group__full">{words.full(MAX_GROUP)}</span>
        ) : (
          <span className="group__join">
            <AutocompleteField label={words.join} isLabelHidden data-key="join" value="" options={[{ value: "", label: words.join }, ...enemies]} onChange={(enemy) => enemy && more(enemy)} />
          </span>
        )}
      </div>
      <button type="button" className={where ? "group__where" : "group__where group__where--whole"} title={where || words.wholeArea} aria-label={`${words.where}: ${where || words.wholeArea}`} onClick={() => setIsPlacing(true)}>
        <FontAwesomeIcon icon={faLocationDot} />
        <span>{where || words.wholeArea}</span>
      </button>
      <div className="group__levels">
        <NumberField label={words.from} isLabelHidden placeholder="1" data-key="min" value={minLevel ?? null} min={1} max={top} invalidText={WORDS.number(1, top)} onCommit={(next) => onChange(groupWith(group, "minLevel", next))} />
        <span aria-hidden="true">–</span>
        <NumberField label={words.to} isLabelHidden placeholder={String(maxLevel)} data-key="max" value={lastLevel ?? null} min={bottom} max={maxLevel} invalidText={WORDS.number(bottom, maxLevel)} onCommit={(next) => onChange(groupWith(group, "maxLevel", next))} />
      </div>
      <div className="group__weight">
        <NumberField label={words.weight} isLabelHidden placeholder="1" data-key="weight" value={weight ?? null} min={1} max={99} invalidText={WORDS.number(1, 99)} onCommit={(next) => onChange(groupWith(group, "weight", next))} />
      </div>
      <div className="group__chance">
        <span className="group__bar" aria-hidden="true">
          <span style={{ width: `${percent}%` }} />
        </span>
        <span className="group__percent">{chance === null ? words.absent : low === percent ? `${percent}%` : words.between(low, percent)}</span>
      </div>
      {isPlacing && <GroupPlacesDialog group={group} places={places} nameOf={placeName} onSave={(scenarios, rooms) => void onChange(groupIn(group, scenarios, rooms))} onClose={() => setIsPlacing(false)} />}
      <IconButton size="sm" color="error" aria-label={words.removeGroup} title={words.removeGroup} icon={<FontAwesomeIcon icon={faTrash} />} onClick={onRemove} />
    </div>
  );
}
