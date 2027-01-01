import { AutocompleteField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";
import { ScenarioRooms } from "./ScenarioRooms";

/** A part of an area, with its own name and rooms. */
export function ScenarioForm({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.scenario;
  const { area = "" } = thingAt(data, "scenarios", id);
  return (
    <>
      <AutocompleteField
        label={words.area}
        hint={words.areaHint}
        data-key="area"
        value={area}
        options={optionsOf(idsOf(data.areas), area, (one) => actions.nameOf(one, "areas"))}
        onChange={(next) => void actions.set(id, ["area"], next, words.area)}
      />
      <ScenarioRooms scenario={id} project={project} actions={actions} />
    </>
  );
}
