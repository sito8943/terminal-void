import { Dialog } from "@sito/ui";
import { useState } from "react";
import { CLOSE_ICON, FieldGroup, FormActions, GameText, SelectField, TextField } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import { addRoom, COLUMN, idFrom, mapOf, placesOf, ROW, roomsIn, rowAt, setInRoom, type GameMap, type Point, type Project } from "@/shared/lib";

interface ScenarioDialogProps {
  scenario: string;
  /** The area whose page it opened from. */
  area: string;
  project: Project;
  actions: ThingActions;
  onClose: () => void;
}

/** Where a new room of the scenario goes in the map: right of its last room, or under all of them when it has none. */
function spotFor(map: GameMap, last: string | undefined): Point {
  const places = placesOf(map);
  const from = last === undefined ? undefined : places[last];
  if (from) return [from[0] + COLUMN, from[1]];
  const bottom = Math.max(0, ...Object.values(places).map(([, y]) => y));
  return [0, bottom + ROW];
}

/** One scenario of an area, without leaving the area: its name, which changes at once, and its rooms, a new one or one of another scenario. */
export function ScenarioDialog({ scenario, area, project, actions, onClose }: ScenarioDialogProps) {
  const { data, texts, lang } = project.editing;
  const words = WORDS.things.scenario;
  const map = mapOf(project.editing);
  const rooms = roomsIn(data, scenario);
  const others = map ? Object.keys(map.rooms).filter((room) => !rooms.includes(room)) : [];
  const roomName = (room: string) => actions.nameOf(room, "rooms");
  const [written, setWritten] = useState("");
  const [saving, setSaving] = useState(false);
  const name = written.trim();

  const bring = (room: string) => map && void actions.run(area, setInRoom(map, room, "scenario", scenario), words.rooms);

  const create = async () => {
    if (saving || !map || lang === null || !name) return;
    setSaving(true);
    // The new room goes on from its last one, so players can reach it.
    const last = rooms.at(-1);
    const id = idFrom(name, Object.keys(map.rooms), "room");
    const isAdded = await actions.run(area, addRoom(map, { id, scenario, names: { [lang]: name }, from: last, at: spotFor(map, last) }), words.rooms);
    setSaving(false);
    if (isAdded) setWritten("");
  };

  return (
    <Dialog
      open
      title={actions.nameOf(scenario, "scenarios")}
      closeLabel={WORDS.close}
      closeIcon={CLOSE_ICON}
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        return create();
      }}
    >
      <div className="form">
        <GameText row={rowAt(texts, ["content", "scenarios", scenario])} label={WORDS.map.fields.name} />
        <FieldGroup label={words.rooms}>
          {rooms.length === 0 ? <p className="hint">{words.noRoomsYet}</p> : <p>{rooms.map(roomName).join(", ")}</p>}
          {others.length > 0 && (
            <SelectField
              label={words.bringRoom}
              isLabelHidden
              hint={words.bringRoomHint}
              data-key="bring-room"
              value=""
              options={[
                { value: "", label: words.bringRoom },
                ...others.map((room) => {
                  const from = map?.rooms[room]?.scenario;
                  return { value: room, label: from ? words.roomFrom(roomName(room), actions.nameOf(from, "scenarios")) : roomName(room) };
                }),
              ]}
              onChange={(room) => room && bring(room)}
            />
          )}
          <TextField label={words.newRoom} hint={rooms.length > 0 ? words.newRoomHint(roomName(rooms.at(-1) ?? "")) : words.newRoomAlone} data-key="new-room" value={written} onChange={(event) => setWritten(event.target.value)} />
        </FieldGroup>
      </div>
      <FormActions submitText={words.addRoom} cancelText={words.done} onCancel={onClose} isLoading={saving} canSubmit={name !== "" && map !== undefined} />
    </Dialog>
  );
}
