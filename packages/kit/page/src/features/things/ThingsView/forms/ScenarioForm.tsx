import { FieldGroup, Link, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, idsOf, roomsIn, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";

/** A part of an area, with its own name and rooms. */
export function ScenarioForm({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.scenario;
  const { area = "" } = thingAt(data, "scenarios", id);
  const rooms = roomsIn(data, id);
  return (
    <>
      <SelectField
        label={words.area}
        hint={words.areaHint}
        data-key="area"
        value={area}
        options={optionsOf(idsOf(data.areas), area, (one) => actions.nameOf(one, "areas"))}
        onChange={(next) => void actions.set(id, ["area"], next, words.area)}
      />
      <FieldGroup label={words.rooms}>
        {rooms.length === 0 && <p className="hint">{words.noRooms}</p>}
        {rooms.map((room) => (
          <Link key={room} className="link" href={addressOf("map", room)}>
            {actions.nameOf(room, "rooms")}
          </Link>
        ))}
      </FieldGroup>
    </>
  );
}
