import type { Direction } from "@terminal-void/engine";
import { AutocompleteField, FieldGroup, GameText, ProblemNote, RemovableList } from "@/shared/components";
import { Switch } from "@/shared/components/core";
import { WORDS } from "@/lang";
import { directionsOf, exitsOf, idsOf, nameIn, problemsAt, rowAt, type GameMap, type Project, type SparData } from "@/shared/lib";
import { DirectionField } from "./DirectionField";
import { ScenarioPicker } from "./ScenarioPicker";
import { SparFields } from "./SparFields";
import { withOwn } from "./utils";

export interface RoomFieldsProps {
  id: string;
  project: Project;
  map: GameMap;
  onSet: (key: "scenario" | "feature" | "boss" | "canCamp" | "quiet" | "spar", value: string | boolean | SparData | null) => void;
  onConnect: (to: string) => void;
  onDisconnect: (to: string) => void;
  onDirection: (to: string, direction: Direction | null) => void;
}

/** Everything about one room that can be written: in the map's panel, and in a scenario's dialog. */
export function RoomFields({ id, project, map, onSet, onConnect, onDisconnect, onDirection }: RoomFieldsProps) {
  const { texts, lang } = project.editing;
  const words = WORDS.map;
  const room = map.rooms[id];
  if (!room) return null;
  const exits = exitsOf(map, id);
  const named = (table: string, ids: readonly string[]) => ids.map((one) => ({ value: one, label: nameIn(texts, lang, table, one) }));
  const roomName = (one: string) => nameIn(texts, lang, "rooms", one);
  const directions = directionsOf(map, id);
  const others = Object.keys(map.rooms).filter((other) => other !== id && !exits.includes(other));

  // A boss waits in one room only: those waiting elsewhere aren't offered.
  const waiting = new Set(Object.entries(map.rooms).flatMap(([other, { boss }]) => (other !== id && boss !== undefined ? [boss] : [])));
  const freeBosses = map.bosses.filter((boss) => !waiting.has(boss));
  return (
    <>
      {problemsAt(project.problems, `rooms.${id}`).map((problem) => (
        <ProblemNote key={problem.where + problem.message} problem={problem} />
      ))}
      {(["name", "description"] as const).map((part) => (
        <FieldGroup key={part} label={words.fields[part]}>
          <GameText row={rowAt(texts, ["content", "rooms", id, part])} />
        </FieldGroup>
      ))}
      <ScenarioPicker project={project} map={map} value={room.scenario} onPick={(scenario) => onSet("scenario", scenario)} />
      <AutocompleteField
        label={words.fields.feature}
        data-key="feature"
        value={room.feature ?? ""}
        options={[{ value: "", label: words.nothing }, ...named("features", withOwn(map.features, room.feature))]}
        onChange={(feature) => onSet("feature", feature || null)}
      />
      <AutocompleteField
        label={words.fields.boss}
        data-key="boss"
        value={room.boss ?? ""}
        options={[{ value: "", label: words.nobody }, ...named("enemies", withOwn(freeBosses, room.boss))]}
        onChange={(boss) => onSet("boss", boss || null)}
      />
      <Switch label={words.canCamp} data-key="canCamp" isOn={room.canCamp !== false} onChange={(can) => onSet("canCamp", can ? null : false)} />
      <Switch label={words.quiet} info={words.quietInfo} data-key="quiet" isOn={room.quiet === true} onChange={(on) => onSet("quiet", on ? true : null)} />
      <Switch label={words.spar.on} data-key="spar" isOn={room.spar !== undefined} onChange={(on) => onSet("spar", on ? {} : null)} />
      {room.spar !== undefined && <SparFields spar={room.spar} enemies={idsOf(project.editing.data.enemies)} nameOf={(enemy) => nameIn(texts, lang, "enemies", enemy)} onChange={(spar) => onSet("spar", spar)} />}
      <FieldGroup label={words.fields.paths} info={words.pathsInfo}>
        {exits.length === 0 && <p className="hint">{words.noPaths}</p>}
        <RemovableList items={exits.map((to) => ({ id: to, name: roomName(to), field: <DirectionField name={roomName(to)} to={to} directions={directions} roomName={roomName} onChange={(direction) => onDirection(to, direction)} /> }))} removeLabel={words.removePath} onRemove={(to) => onDisconnect(to)} />
        {others.length > 0 && (
          <AutocompleteField
            label={words.connectTo}
            isLabelHidden
            data-key="connect"
            value=""
            options={[{ value: "", label: words.connectTo }, ...others.map((other) => ({ value: other, label: roomName(other) }))]}
            onChange={(to) => to && onConnect(to)}
          />
        )}
      </FieldGroup>
      {map.startRoom === id && <p className="hint">{words.startsHere}</p>}
    </>
  );
}
