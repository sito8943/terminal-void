import { faTrash, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton } from "@sito/ui";
import { FieldGroup, GameText, ProblemNote, SelectField, SidePanel } from "../../components";
import type { MapActions } from "../../hooks";
import { langName, WORDS } from "../../lang";
import { exitsOf, nameIn, problemsAt, rowAt, type GameMap, type Project } from "../../lib";
import { ScenarioPicker } from "./ScenarioPicker";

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
  const { texts, langs, mainLang } = project.editing;
  const words = WORDS.map;
  const room = map.rooms[id];
  if (!room) return null;
  const exits = exitsOf(map, id);
  const isStart = map.startRoom === id;
  const named = (table: string, ids: readonly string[]) => ids.map((one) => ({ value: one, label: nameIn(texts, mainLang, table, one) }));
  // Something the file says and the game doesn't have stays in the list, or it would look like another one.
  const withOwn = (ids: readonly string[], own: string | undefined) => (own === undefined || ids.includes(own) ? ids : [own, ...ids]);
  const others = Object.keys(map.rooms).filter((other) => other !== id && !exits.includes(other));

  return (
    <SidePanel
      title={actions.nameOf(id)}
      subtitle={<code className="hint">{id}</code>}
      closeLabel={words.closePanel}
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
          {langs.map((lang) => (
            <GameText key={lang} row={rowAt(texts, ["content", "rooms", id, part])} lang={lang} problems={project.problems} hasLabel={langs.length > 1} />
          ))}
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
        options={[{ value: "", label: words.nobody }, ...named("enemies", withOwn(map.bosses, room.boss))]}
        onChange={(boss) => void actions.set(id, "boss", boss || null)}
      />
      <FieldGroup label={words.fields.paths}>
        {exits.length === 0 && <p className="hint">{words.noPaths}</p>}
        <ul className="paths">
          {exits.map((to) => (
            <li key={to} className="paths__path">
              {actions.nameOf(to)}
              <IconButton size="sm" aria-label={words.removePath(actions.nameOf(to))} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => void actions.disconnect(id, to)} />
            </li>
          ))}
        </ul>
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
