import { AutocompleteField, FieldGroup, GameText, Note } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, rowAt, thingAt, type NpcData } from "@/shared/lib";
import type { PartProps } from "@/features/things/ThingsView/types";
import { optionsOf, partShown, roomOptions } from "@/features/things/ThingsView/utils";
import { NpcGives } from "./NpcGives";
import { NpcQuests } from "./NpcQuests";
import { NpcShop } from "./NpcShop";

/** A person: where they stand and who they are (race, gender and class are optional), what they say, what they give and what they sell. */
export function NpcForm({ part, ...props }: PartProps) {
  const shows = partShown(part);
  return (
    <>
      {shows("overview") && <NpcWho {...props} />}
      {shows("lines") && <NpcLines {...props} />}
      {shows("quests") && <NpcQuests {...props} />}
      {shows("gives") && <NpcGives {...props} />}
      {shows("shop") && <NpcShop {...props} />}
    </>
  );
}

const WHO = [
  { key: "race", table: "races" },
  { key: "gender", table: "genders" },
  { key: "class", table: "classes" },
] as const satisfies readonly { key: keyof NpcData; table: "races" | "genders" | "classes" }[];

function NpcWho({ id, project, actions }: Omit<PartProps, "part">) {
  const { data } = project.editing;
  const words = WORDS.things.npc;
  const npc = thingAt(data, "npcs", id);
  const rooms = idsOf(data.rooms);
  const room = npc.room ?? "";
  // A room that is not there any more stays in the list, so the select doesn't lie.
  const roomChoices = roomOptions(data, room === "" || rooms.includes(room) ? rooms : [room, ...rooms], actions.nameOf);
  const set = (path: readonly string[], value: string, label: string) => void actions.set(id, path, value === "" ? null : value, label);
  return (
    <>
      {rooms.length === 0 && <Note tone="error">{words.noRooms}</Note>}
      <AutocompleteField label={words.room} hint={words.roomHint} data-key="room" value={room} options={roomChoices} onChange={(next) => set(["room"], next, words.room)} />
      <div className="numbers">
        {WHO.map(({ key, table }) => (
          <AutocompleteField
            key={key}
            label={words[key]}
            data-key={key}
            value={npc[key] ?? ""}
            options={[{ value: "", label: words.unset }, ...optionsOf(idsOf(data[table]), npc[key], (one) => actions.nameOf(one, table))]}
            onChange={(next) => set([key], next, words[key])}
          />
        ))}
      </div>
    </>
  );
}

function NpcLines({ id, project }: Omit<PartProps, "part">) {
  const words = WORDS.things.npc;
  const said = (key: "lines" | "after") => rowAt(project.editing.texts, ["content", "npcs", id, key]);
  return (
    <>
      <FieldGroup label={words.lines}>
        <p className="hint">{words.linesAbout}</p>
        <GameText row={said("lines")} placeholder={words.linesPlaceholder} isList />
      </FieldGroup>
      <FieldGroup label={words.after} info={words.afterInfo}>
        <GameText row={said("after")} placeholder={words.afterPlaceholder} isList />
      </FieldGroup>
    </>
  );
}
