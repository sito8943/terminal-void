import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { FieldGroup, GameText, ProblemNote, RemovableList, SelectField, SidePanel } from "@/shared/components";
import type { MapActions } from "@/features/map/hooks/useMap";
import { WORDS } from "@/lang";
import { exitsOf, nameIn, problemsAt, rowAt, type GameMap, type Project } from "@/shared/lib";
import { ScenarioPicker } from "./ScenarioPicker";
import { withOwn } from "./utils";

interface RoomPanelProps {
  id: string;
  project: Project;
  map: GameMap;
  actions: MapActions;
  onClose: () => void;
  onDelete: () => void;
}

/** Everything about one room, next to the map. */
export function RoomPanel({ id, project, map, actions, onClose, onDelete }: RoomPanelProps) {
  const { texts, lang } = project.editing;
  const words = WORDS.map;
  const room = map.rooms[id];
  if (!room) return null;
  const exits = exitsOf(map, id);
  const isStart = map.startRoom === id;
  const named = (table: string, ids: readonly string[]) => ids.map((one) => ({ value: one, label: nameIn(texts, lang, table, one) }));
  const others = Object.keys(map.rooms).filter((other) => other !== id && !exits.includes(other));

  // A boss waits in one room only: those waiting elsewhere aren't offered.
  const waiting = new Set(Object.entries(map.rooms).flatMap(([other, { boss }]) => (other !== id && boss !== undefined ? [boss] : [])));
  const freeBosses = map.bosses.filter((boss) => !waiting.has(boss));
  return (
    <SidePanel
      title={actions.nameOf(id)}
      subtitle={<code className="hint">{id}</code>}
      closeLabel={WORDS.closePanel}
      onClose={onClose}
      footer={
        // The game needs a room to start in: that one can't go.
        !isStart && (
          <>
            <Button variant="outlined" color="error" onClick={onDelete}>
              <FontAwesomeIcon icon={faTrash} />
              {words.delete}
            </Button>
            <Button variant="outlined" onClick={() => void actions.startIn(id)}>
              {words.makeStart}
            </Button>
          </>
        )
      }
    >
      {problemsAt(project.problems, `rooms.${id}`).map((problem) => (
        <ProblemNote key={problem.where + problem.message} problem={problem} />
      ))}
      {(["name", "description"] as const).map((part) => (
        <FieldGroup key={part} label={words.fields[part]}>
          <GameText row={rowAt(texts, ["content", "rooms", id, part])} />
        </FieldGroup>
      ))}
      <ScenarioPicker project={project} map={map} value={room.scenario} onPick={(scenario) => void actions.set(id, "scenario", scenario)} />
      <SelectField
        label={words.fields.feature}
        data-key="feature"
        value={room.feature ?? ""}
        options={[{ value: "", label: words.nothing }, ...named("features", withOwn(map.features, room.feature))]}
        onChange={(feature) => void actions.set(id, "feature", feature || null)}
      />
      <SelectField
        label={words.fields.boss}
        data-key="boss"
        value={room.boss ?? ""}
        options={[{ value: "", label: words.nobody }, ...named("enemies", withOwn(freeBosses, room.boss))]}
        onChange={(boss) => void actions.set(id, "boss", boss || null)}
      />
      <FieldGroup label={words.fields.paths}>
        {exits.length === 0 && <p className="hint">{words.noPaths}</p>}
        <RemovableList items={exits.map((to) => ({ id: to, name: actions.nameOf(to) }))} removeLabel={words.removePath} onRemove={(to) => void actions.disconnect(id, to)} />
        {others.length > 0 && (
          <SelectField
            label={words.connectTo}
            isLabelHidden
            data-key="connect"
            value=""
            options={[{ value: "", label: words.connectTo }, ...others.map((other) => ({ value: other, label: actions.nameOf(other) }))]}
            onChange={(to) => to && void actions.connect(id, to)}
          />
        )}
      </FieldGroup>
      {isStart && <p className="hint">{words.startsHere}</p>}
    </SidePanel>
  );
}
