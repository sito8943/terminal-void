import { nameIn, type GameMap, type Project } from "../../lib";

interface ScenarioPickerProps {
  project: Project;
  map: GameMap;
  value: string;
  onPick: (scenario: string) => void;
}

/** The scenarios under their areas: picking one also says which area the room is in. */
export function ScenarioPicker({ project: { editing }, map, value, onPick }: ScenarioPickerProps) {
  const name = (table: string, id: string) => nameIn(editing.texts, editing.mainLang, table, id);
  const byArea = Map.groupBy(Object.keys(map.scenarios), (id) => map.scenarios[id]?.area ?? "");
  return (
    <select className="control" data-key="scenario" value={value} onChange={(event) => onPick(event.target.value)}>
      {!Object.hasOwn(map.scenarios, value) && <option value={value}>{value}</option>}
      {[...byArea].map(([area, scenarios]) => (
        <optgroup key={area} label={name("areas", area)}>
          {scenarios.map((id) => (
            <option key={id} value={id}>
              {name("scenarios", id)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
