import { AutocompleteField } from "@/shared/components";
import { WORDS } from "@/lang";
import { nameIn, type GameMap, type Project } from "@/shared/lib";

interface ScenarioPickerProps {
  project: Project;
  map: GameMap;
  value: string;
  onPick: (scenario: string) => void;
}

/** The scenarios under their areas: picking one also says which area the room is in. */
export function ScenarioPicker({ project: { editing }, map, value, onPick }: ScenarioPickerProps) {
  const name = (table: string, id: string) => nameIn(editing.texts, editing.lang, table, id);
  const byArea = [...Map.groupBy(Object.keys(map.scenarios), (id) => map.scenarios[id]?.area ?? "")];
  // One the game doesn't have stays in the list, or it would look like another one.
  const own = Object.hasOwn(map.scenarios, value) ? [] : [{ value, label: value }];
  const groups = byArea.map(([area, ids]) => ({ label: name("areas", area), options: ids.map((id) => ({ value: id, label: name("scenarios", id) })) }));
  return <AutocompleteField label={WORDS.map.fields.scenario} data-key="scenario" value={value} options={[...own, ...groups]} onChange={onPick} />;
}
