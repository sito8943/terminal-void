import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Dialog } from "@sito/ui";
import { useState } from "react";
import { CLOSE_ICON, ConfirmDialog, FieldGroup, GameText } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import { beforeAt, mapOf, moveRoom, nameIn, removeRoom, roomsIn, rowAt, type Project } from "@/shared/lib";
import { PictureWell } from "@/features/things/ThingsView/PictureWell";
import { AddRoomDialog } from "./AddRoomDialog";
import { RoomDialog } from "./RoomDialog";
import { RoomRows } from "./RoomRows";

interface ScenarioDialogProps {
  scenario: string;
  /** The area whose page it opened from. */
  area: string;
  project: Project;
  actions: ThingActions;
  onClose: () => void;
}

/** What shows in place of the scenario: one dialog at a time, and back to the scenario after. */
type View = { kind: "scenario" } | { kind: "room"; room: string } | { kind: "add" } | { kind: "delete"; room: string };

/** One scenario of an area, without leaving the area: its background, its name, which changes at once, and its rooms, each one open in turn. */
export function ScenarioDialog({ scenario, area, project, actions, onClose }: ScenarioDialogProps) {
  const { data, texts, langs, lang } = project.editing;
  const words = WORDS.things.scenario;
  const map = mapOf(project.editing);
  const rooms = roomsIn(data, scenario);
  const [view, setView] = useState<View>({ kind: "scenario" });
  const back = () => setView({ kind: "scenario" });
  const roomName = (room: string) => nameIn(texts, lang, "rooms", room);

  if (map && view.kind === "room" && map.rooms[view.room]) {
    return <RoomDialog room={view.room} scenario={scenario} owner={area} project={project} map={map} actions={actions} onClose={back} />;
  }
  if (map && view.kind === "add") {
    return <AddRoomDialog scenario={scenario} owner={area} project={project} map={map} actions={actions} onClose={back} onAdded={(room) => setView({ kind: "room", room })} />;
  }
  if (map && view.kind === "delete") {
    const remove = async () => {
      if (await actions.run(area, removeRoom(map, texts, langs, view.room), words.rooms)) back();
    };
    return (
      <ConfirmDialog
        title={WORDS.deleteTitle(roomName(view.room))}
        confirmText={WORDS.map.delete}
        cancelText={WORDS.cancel}
        closeLabel={WORDS.close}
        onConfirm={() => void remove()}
        onCancel={back}
      >
        {WORDS.map.deleteText}
      </ConfirmDialog>
    );
  }

  return (
    <Dialog open title={actions.nameOf(scenario, "scenarios")} closeLabel={WORDS.close} closeIcon={CLOSE_ICON} onClose={onClose}>
      <div className="form">
        {/* Its background in the game, over the area's: wide, as on its own page. */}
        <div className="detail--banner">
          <PictureWell table="scenarios" pictureId={scenario} name={actions.nameOf(scenario, "scenarios")} picture={project.editing.pictures.scenarios?.[scenario]} />
        </div>
        <GameText row={rowAt(texts, ["content", "scenarios", scenario])} label={WORDS.map.fields.name} />
        <FieldGroup label={words.rooms}>
          {rooms.length === 0 && <p className="hint">{words.noRoomsYet}</p>}
          {map && rooms.length > 0 && (
            <RoomRows
              rooms={rooms}
              project={project}
              map={map}
              onOpen={(room) => setView({ kind: "room", room })}
              onMove={(room, index) => void actions.run(area, moveRoom(map, room, beforeAt(map, rooms, room, index)), words.rooms)}
              onDelete={(room) => setView({ kind: "delete", room })}
            />
          )}
          {map && (
            <div>
              <Button variant="outlined" size="sm" onClick={() => setView({ kind: "add" })}>
                <FontAwesomeIcon icon={faPlus} />
                {words.addRoomTitle}
              </Button>
            </div>
          )}
        </FieldGroup>
      </div>
      <div className="sito-ui-dialog-actions sito-ui-dialog-actions--end">
        <Button color="primary" variant="submit" onClick={onClose}>
          {words.done}
        </Button>
      </div>
    </Dialog>
  );
}
