import { faTrash, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton } from "@sito/ui";
import { Picker, ProblemNote, TextField } from "../../components";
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
  const named = (table: string, ids: readonly string[]) => ids.map((one) => [one, nameIn(texts, mainLang, table, one)] as const);
  // Something the file says and the game doesn't have stays in the list, or it would look like another one.
  const withOwn = (ids: readonly string[], own: string | undefined) => (own === undefined || ids.includes(own) ? ids : [own, ...ids]);
  const others = Object.keys(map.rooms).filter((other) => other !== id && !exits.includes(other));

  return (
    <aside className="panel" aria-label={actions.nameOf(id)}>
      <div className="panel__head">
        <div className="panel__heading">
          <h2 className="panel__title">{actions.nameOf(id)}</h2>
          <code className="hint">{id}</code>
        </div>
        <IconButton aria-label={words.closePanel} icon={<FontAwesomeIcon icon={faXmark} />} onClick={onClose} />
      </div>
      <div className="panel__body">
        {problemsAt(project.problems, `rooms.${id}`).map((problem) => (
          <ProblemNote key={problem.where + problem.message} problem={problem} />
        ))}
        {(["name", "description"] as const).map((part) => (
          <section key={part} className="panel__part">
            <h3 className="panel__label">{words.fields[part]}</h3>
            {langs.map((lang) => (
              <div key={lang}>
                {langs.length > 1 && <span className="hint">{langName(lang)}</span>}
                <TextField row={rowAt(texts, ["content", "rooms", id, part])} lang={lang} problems={project.problems} />
              </div>
            ))}
          </section>
        ))}
        <label className="panel__part">
          <span className="panel__label">{words.fields.scenario}</span>
          <ScenarioPicker project={project} map={map} value={room.scenario} onPick={(scenario) => void actions.set(id, "scenario", scenario)} />
        </label>
        <label className="panel__part">
          <span className="panel__label">{words.fields.feature}</span>
          <Picker
            data-key="feature"
            value={room.feature ?? ""}
            choices={[["", words.nothing], ...named("features", withOwn(map.features, room.feature))]}
            onPick={(feature) => void actions.set(id, "feature", feature || null)}
          />
        </label>
        <label className="panel__part">
          <span className="panel__label">{words.fields.boss}</span>
          <Picker
            data-key="boss"
            value={room.boss ?? ""}
            choices={[["", words.nobody], ...named("enemies", withOwn(map.bosses, room.boss))]}
            onPick={(boss) => void actions.set(id, "boss", boss || null)}
          />
        </label>
        <section className="panel__part">
          <h3 className="panel__label">{words.fields.paths}</h3>
          {exits.length === 0 && <p className="hint">{words.noPaths}</p>}
          <ul className="panel__paths">
            {exits.map((to) => (
              <li key={to} className="panel__path">
                {actions.nameOf(to)}
                <IconButton size="sm" aria-label={words.removePath(actions.nameOf(to))} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => void actions.disconnect(id, to)} />
              </li>
            ))}
          </ul>
          {others.length > 0 && (
            <Picker
              data-key="connect"
              aria-label={words.connectTo}
              value=""
              choices={[["", words.connectTo], ...others.map((other) => [other, actions.nameOf(other)] as const)]}
              onPick={(to) => to && void actions.connect(id, to)}
            />
          )}
        </section>
        {isStart && <p className="hint">{words.startsHere}</p>}
      </div>
      {/* The game needs a room to start in: that one can't go. */}
      {!isStart && (
        <div className="panel__foot">
          <Button variant="outlined" color="error" onClick={onDelete}>
            <FontAwesomeIcon icon={faTrash} />
            {words.delete}
          </Button>
          <Button variant="outlined" onClick={() => void actions.startIn(id)}>
            {words.makeStart}
          </Button>
        </div>
      )}
    </aside>
  );
}
