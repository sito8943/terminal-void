import { Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { isDefault, isPlayable, playableSubracesIn, setDefault } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** Whether heroes that pick none have this race or gender. Only turned on: another one takes its place. */
export function DefaultSwitch({ id, project, actions, isCompact = false }: FormProps & { isCompact?: boolean }) {
  const words = WORDS.things.byDefault;
  const { data } = project.editing;
  const isOn = isDefault(data, actions.table, id);
  // A race with playable subraces is never picked as it is: one of them is. Nor is one no hero can be.
  const isRace = actions.table === "races";
  if (isRace && !isOn && playableSubracesIn(data, id).length > 0) return <p className="hint">{WORDS.things.subrace.noDefault}</p>;
  if (isRace && !isOn && !isPlayable(data, id)) return <p className="hint">{WORDS.things.race.notPlayableDefault}</p>;
  return (
    <div className="field">
      <Switch label={words.label} isOn={isOn} disabled={isOn} onChange={() => actions.run(id, setDefault(data, actions.table, id), words.label)} />
      {!isCompact && <p className="hint">{isOn ? words.isIt : words.hint}</p>}
    </div>
  );
}
