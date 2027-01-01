import { AutocompleteField, FieldGroup, Link, RemovableList } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, areasWith, callersOf, idsOf, joinArea, leaveArea, roomsSparring, roomsWith, roomsWithoutBoss, scenariosIn, scenariosOfEnemy, setBossOf, setScenariosOf, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** Where players meet an enemy: a boss in the one room it waits in; the others in some areas (in all their scenarios, or only some). Either may also come because a skill calls it. */
export function EnemyPlaces({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const isBoss = thingAt(data, "enemies", id).boss === true;
  const areas = areasWith(data, id);
  const rooms = roomsWith(data, id);
  const callers = callersOf(data, id);
  const sparring = roomsSparring(data, id);
  const others = idsOf(data.areas).filter((area) => !areas.includes(area));
  const scenarios = scenariosOfEnemy(data, id);
  // Those of its areas, and any it lists from elsewhere (the checker says so), so none hides.
  const offered = areas.flatMap((area) => scenariosIn(data, area)).filter((scenario) => !scenarios.includes(scenario));
  const setScenarios = (next: readonly string[]) => void actions.run(id, setScenariosOf(data, id, next), words.scenarios);
  const free = roomsWithoutBoss(data);
  const callerLinks = callers.length > 0 && (
    <FieldGroup label={words.calledByLabel}>
      {callers.map((caller) => (
        <Link key={caller} className="link" href={addressOf("skills", caller)}>
          {words.calledBy(actions.nameOf(caller, "skills"))}
        </Link>
      ))}
    </FieldGroup>
  );
  const sparLinks = sparring.length > 0 && (
    <FieldGroup label={words.sparsIn}>
      {sparring.map((room) => (
        <Link key={room} className="link" href={addressOf("map", room)}>
          {actions.nameOf(room, "rooms")}
        </Link>
      ))}
    </FieldGroup>
  );
  if (isBoss)
    return (
      <>
        <FieldGroup label={words.rooms}>
          <p className="hint">{rooms.length + callers.length === 0 ? words.bossNowhere : words.roomHint}</p>
          <RemovableList items={rooms.map((room) => ({ id: room, name: actions.nameOf(room, "rooms") }))} removeLabel={words.unwait} onRemove={(room) => void actions.run(id, setBossOf(data, room, null), words.rooms)} />
          {free.length > 0 && (
            <AutocompleteField
              label={rooms.length > 0 ? words.moveTo : words.waitIn}
              isLabelHidden
              data-key="room"
              value=""
              options={[{ value: "", label: rooms.length > 0 ? words.moveTo : words.waitIn }, ...free.map((room) => ({ value: room, label: actions.nameOf(room, "rooms") }))]}
              // One room only: the ones it waited in are left empty.
              onChange={(room) => room && void actions.run(id, [...rooms.flatMap((old) => setBossOf(data, old, null)), ...setBossOf(data, room, id)], words.rooms)}
            />
          )}
        </FieldGroup>
        {callerLinks}
        {sparLinks}
      </>
    );
  return (
    <>
      <FieldGroup label={words.areas}>
        {areas.length + callers.length === 0 && <p className="hint">{words.nowhere}</p>}
        <RemovableList items={areas.map((area) => ({ id: area, name: actions.nameOf(area, "areas") }))} removeLabel={words.leave} onRemove={(area) => void actions.run(id, leaveArea(data, id, area), words.areas)} />
        {others.length > 0 && (
          <AutocompleteField
            label={words.join}
            isLabelHidden
            data-key="join"
            value=""
            options={[{ value: "", label: words.join }, ...others.map((area) => ({ value: area, label: actions.nameOf(area, "areas") }))]}
            onChange={(area) => area && void actions.run(id, joinArea(data, id, area), words.areas)}
          />
        )}
      </FieldGroup>
      <FieldGroup label={words.scenarios}>
        <p className="hint">{areas.length === 0 && scenarios.length === 0 ? words.noAreaScenarios : words.scenariosHint}</p>
        <RemovableList items={scenarios.map((scenario) => ({ id: scenario, name: actions.nameOf(scenario, "scenarios") }))} removeLabel={words.unscenario} onRemove={(scenario) => setScenarios(scenarios.filter((one) => one !== scenario))} />
        {offered.length > 0 && (
          <AutocompleteField
            label={words.addScenario}
            isLabelHidden
            data-key="scenario"
            value=""
            options={[{ value: "", label: words.addScenario }, ...offered.map((scenario) => ({ value: scenario, label: actions.nameOf(scenario, "scenarios") }))]}
            onChange={(scenario) => scenario && setScenarios([...scenarios, scenario])}
          />
        )}
      </FieldGroup>
      {callerLinks}
      {sparLinks}
    </>
  );
}
