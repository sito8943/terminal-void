import { FieldGroup, Link, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, areasWith, callersOf, idsOf, joinArea, leaveArea, roomsWith, scenariosIn, scenariosOfEnemy, setScenariosOf, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** Where players meet an enemy: in some areas (in all their scenarios, or only some), as the boss of a room, or because a skill calls it. */
export function EnemyPlaces({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const isBoss = thingAt(data, "enemies", id).boss === true;
  const areas = areasWith(data, id);
  const rooms = roomsWith(data, id);
  const callers = callersOf(data, id);
  const others = idsOf(data.areas).filter((area) => !areas.includes(area));
  const scenarios = scenariosOfEnemy(data, id);
  // Those of its areas, and any it lists from elsewhere (the checker says so), so none hides.
  const offered = areas.flatMap((area) => scenariosIn(data, area)).filter((scenario) => !scenarios.includes(scenario));
  const setScenarios = (next: readonly string[]) => void actions.run(id, setScenariosOf(data, id, next), words.scenarios);
  return (
    <>
      <FieldGroup label={words.areas}>
        {areas.length + rooms.length + callers.length === 0 && <p className="hint">{isBoss ? words.bossNowhere : words.nowhere}</p>}
        <RemovableList items={areas.map((area) => ({ id: area, name: actions.nameOf(area, "areas") }))} removeLabel={words.leave} onRemove={(area) => void actions.run(id, leaveArea(data, id, area), words.areas)} />
        {rooms.map((room) => (
          <Link key={room} className="link" href={addressOf("map", room)}>
            {words.waitsIn(actions.nameOf(room, "rooms"))}
          </Link>
        ))}
        {callers.map((caller) => (
          <Link key={caller} className="link" href={addressOf("skills", caller)}>
            {words.calledBy(actions.nameOf(caller, "skills"))}
          </Link>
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
      {!isBoss && (
        <FieldGroup label={words.scenarios}>
          <p className="hint">{areas.length === 0 && scenarios.length === 0 ? words.noAreaScenarios : words.scenariosHint}</p>
          <RemovableList items={scenarios.map((scenario) => ({ id: scenario, name: actions.nameOf(scenario, "scenarios") }))} removeLabel={words.unscenario} onRemove={(scenario) => setScenarios(scenarios.filter((one) => one !== scenario))} />
          {offered.length > 0 && (
            <SelectField
              label={words.addScenario}
              isLabelHidden
              data-key="scenario"
              value=""
              options={[{ value: "", label: words.addScenario }, ...offered.map((scenario) => ({ value: scenario, label: actions.nameOf(scenario, "scenarios") }))]}
              onChange={(scenario) => scenario && setScenarios([...scenarios, scenario])}
            />
          )}
        </FieldGroup>
      )}
    </>
  );
}
