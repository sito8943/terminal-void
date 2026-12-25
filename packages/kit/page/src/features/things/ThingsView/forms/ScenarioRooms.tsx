import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { useState } from "react";
import { ConfirmDialog, FieldGroup } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import { exitsOf, mapOf, nameIn, removeRoom, roomsIn, type Project } from "@/shared/lib";
import { AddRoomDialog } from "./AddRoomDialog";
import { RoomDialog } from "./RoomDialog";

interface ScenarioRoomsProps {
  scenario: string;
  project: Project;
  actions: ThingActions;
}

/** The rooms of a scenario, each one open in a dialog, without going to the map. */
export function ScenarioRooms({ scenario, project, actions }: ScenarioRoomsProps) {
  const { data, texts, langs, lang } = project.editing;
  const words = WORDS.things.scenario;
  const map = mapOf(project.editing);
  const rooms = roomsIn(data, scenario);
  const [open, setOpen] = useState<string>();
  const [deleting, setDeleting] = useState<string>();
  const [isAdding, setIsAdding] = useState(false);
  const name = (table: string, id: string) => nameIn(texts, lang, table, id);

  const remove = async () => {
    if (!map || deleting === undefined) return;
    if (await actions.run(scenario, removeRoom(map, texts, langs, deleting), words.rooms)) setDeleting(undefined);
  };

  return (
    <FieldGroup label={words.rooms}>
      {rooms.length === 0 && <p className="hint">{words.noRoomsYet}</p>}
      {map && rooms.length > 0 && (
        <ul className="room-rows">
          {rooms.map((room) => {
            const { feature, boss } = map.rooms[room] ?? {};
            const paths = exitsOf(map, room).length;
            return (
              <li key={room}>
                <button type="button" className="room-row" onClick={() => setOpen(room)}>
                  <span className="room-row__name">{name("rooms", room)}</span>
                  <span className="room-row__facts">
                    {map.startRoom === room && <span className="room-row__badge room-row__badge--start">{WORDS.map.start}</span>}
                    {boss && <span className="room-row__badge room-row__badge--boss">{name("enemies", boss)}</span>}
                    {feature && <span className="room-row__badge">{name("features", feature)}</span>}
                    <span className={paths === 0 ? "room-row__paths room-row__paths--none" : "room-row__paths"}>{words.paths(paths)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {map && (
        <div>
          <Button variant="outlined" size="sm" onClick={() => setIsAdding(true)}>
            <FontAwesomeIcon icon={faPlus} />
            {words.addRoomTitle}
          </Button>
        </div>
      )}
      {map && open !== undefined && map.rooms[open] && (
        <RoomDialog
          room={open}
          scenario={scenario}
          project={project}
          map={map}
          actions={actions}
          onClose={() => setOpen(undefined)}
          onDelete={() => {
            setOpen(undefined);
            setDeleting(open);
          }}
        />
      )}
      {map && isAdding && <AddRoomDialog scenario={scenario} project={project} map={map} actions={actions} onClose={() => setIsAdding(false)} onAdded={setOpen} />}
      {deleting !== undefined && (
        <ConfirmDialog
          title={WORDS.deleteTitle(name("rooms", deleting))}
          confirmText={WORDS.map.delete}
          cancelText={WORDS.cancel}
          closeLabel={WORDS.close}
          onConfirm={() => void remove()}
          onCancel={() => setDeleting(undefined)}
        >
          {WORDS.map.deleteText}
        </ConfirmDialog>
      )}
    </FieldGroup>
  );
}
