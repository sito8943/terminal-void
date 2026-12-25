import { Dialog } from "@sito/ui";
import { useState } from "react";
import { CLOSE_ICON, FormActions, SelectField, TextField } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import { addRoom, idFrom, nameIn, roomsIn, setInRoom, spotFor, type GameMap, type Project } from "@/shared/lib";

interface AddRoomDialogProps {
  scenario: string;
  /** The thing whose page it is on, which the change is said to be of: the scenario unless said. */
  owner?: string;
  project: Project;
  map: GameMap;
  actions: ThingActions;
  onClose: () => void;
  /** With the new room, so it can open next. */
  onAdded: (room: string) => void;
}

/** A room for a scenario: a new one, with a path from a room players can already reach, or one of another scenario. */
export function AddRoomDialog({ scenario, owner = scenario, project, map, actions, onClose, onAdded }: AddRoomDialogProps) {
  const { data, texts, lang } = project.editing;
  const words = WORDS.things.scenario;
  const own = roomsIn(data, scenario);
  const others = Object.keys(map.rooms).filter((room) => !own.includes(room));
  const roomName = (room: string) => nameIn(texts, lang, "rooms", room);
  const labelOf = (room: string) => {
    const from = map.rooms[room]?.scenario;
    return from ? words.roomFrom(roomName(room), nameIn(texts, lang, "scenarios", from)) : roomName(room);
  };
  // "": a new one.
  const [picked, setPicked] = useState("");
  const [written, setWritten] = useState("");
  // The last room of the scenario, or "" for none: the new one goes on from it.
  const [from, setFrom] = useState(own.at(-1) ?? "");
  const [saving, setSaving] = useState(false);
  const name = written.trim();
  const isNew = picked === "";
  const isReady = isNew ? name !== "" && lang !== null : true;

  const add = async () => {
    if (saving || !isReady) return;
    setSaving(true);
    const id = isNew ? idFrom(name, Object.keys(map.rooms), "room") : picked;
    const edits = isNew && lang !== null ? addRoom(map, { id, scenario, names: { [lang]: name }, from: from || undefined, at: spotFor(map, from || undefined) }) : setInRoom(map, picked, "scenario", scenario);
    const isAdded = await actions.run(owner, edits, words.rooms);
    setSaving(false);
    if (!isAdded) return;
    onClose();
    if (isNew) onAdded(id);
  };

  // This scenario's rooms first: a path from them keeps it in one piece.
  const fromOptions = [
    { value: "", label: words.noPath },
    ...(own.length > 0 ? [{ label: nameIn(texts, lang, "scenarios", scenario), options: own.map((room) => ({ value: room, label: roomName(room) })) }] : []),
    ...(others.length > 0 ? [{ label: words.otherRooms, options: others.map((room) => ({ value: room, label: labelOf(room) })) }] : []),
  ];

  return (
    <Dialog
      open
      title={words.addRoomTitle}
      closeLabel={WORDS.close}
      closeIcon={CLOSE_ICON}
      initialFocus="first-input"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        return add();
      }}
    >
      <div className="form">
        {others.length > 0 && (
          <SelectField
            label={words.whichRoom}
            hint={isNew ? undefined : words.bringRoomHint}
            data-key="room"
            value={picked}
            options={[{ value: "", label: words.newOne }, ...others.map((room) => ({ value: room, label: labelOf(room) }))]}
            onChange={setPicked}
          />
        )}
        {isNew && (
          <>
            <TextField label={WORDS.map.fields.name} data-key="name" required value={written} onChange={(event) => setWritten(event.target.value)} />
            <SelectField label={words.pathFrom} hint={words.pathFromHint} data-key="from" value={from} options={fromOptions} onChange={setFrom} />
          </>
        )}
      </div>
      <FormActions submitText={isNew ? words.addRoom : WORDS.things.area.bringIt} cancelText={WORDS.cancel} onCancel={onClose} isLoading={saving} canSubmit={isReady} />
    </Dialog>
  );
}
