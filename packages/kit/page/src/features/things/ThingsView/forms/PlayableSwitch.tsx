import { Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { isPlayable, raceAbove, subracesIn } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** Whether heroes can be of this race. Missing is yes, so only `false` is written. A subrace's is its own. */
export function PlayableSwitch({ id, project, actions }: FormProps) {
  const words = WORDS.things.race;
  const { data } = project.editing;
  const parent = raceAbove(data, id);
  const hint = parent !== undefined ? words.playableSubrace(actions.nameOf(parent)) : subracesIn(data, id).length > 0 ? words.playableParent : words.playableHint;
  return (
    <div className="field">
      <Switch label={words.playable} data-key="playable" isOn={isPlayable(data, id)} onChange={(next) => void actions.set(id, ["playable"], next ? null : false, words.playable)} />
      <p className="hint">{hint}</p>
    </div>
  );
}
