import { FieldGroup, RemovableList, SelectField } from "../../../components";
import { addressOf } from "../../../hooks";
import { WORDS } from "../../../lang";
import { areasWith, callersOf, idsOf, joinArea, leaveArea, roomsWith, thingAt } from "../../../lib";
import type { FormProps } from "../types";

/** Where players meet an enemy: in some areas, as the boss of a room, or because another one calls it. */
export function EnemyPlaces({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const isBoss = thingAt(data, "enemies", id).boss === true;
  const areas = areasWith(data, id);
  const rooms = roomsWith(data, id);
  const callers = callersOf(data, id);
  const others = idsOf(data.areas).filter((area) => !areas.includes(area));
  return (
    <FieldGroup label={words.areas}>
      {areas.length + rooms.length + callers.length === 0 && <p className="hint">{isBoss ? words.bossNowhere : words.nowhere}</p>}
      <RemovableList items={areas.map((area) => ({ id: area, name: actions.nameOf(area, "areas") }))} removeLabel={words.leave} onRemove={(area) => void actions.run(id, leaveArea(data, id, area), words.areas)} />
      {rooms.map((room) => (
        <a key={room} className="link" href={addressOf("map", room)}>
          {words.waitsIn(actions.nameOf(room, "rooms"))}
        </a>
      ))}
      {callers.map((caller) => (
        <a key={caller} className="link" href={addressOf("enemies", caller)}>
          {words.calledBy(actions.nameOf(caller))}
        </a>
      ))}
      {!isBoss && others.length > 0 && (
        <SelectField
          label={words.join}
          isLabelHidden
          data-key="join"
          value=""
          options={[{ value: "", label: words.join }, ...others.map((area) => ({ value: area, label: actions.nameOf(area, "areas") }))]}
          onChange={(area) => area && void actions.run(id, joinArea(data, id, area), words.areas)}
        />
      )}
    </FieldGroup>
  );
}
