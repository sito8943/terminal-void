import { WORDS } from "@/lang";
import { givesOf, setGives } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { RewardRows } from "./RewardRows";

/** What a person gives the first time heroes talk to them. */
export function NpcGives({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.npc;
  return (
    <RewardRows
      project={project}
      actions={actions}
      rewards={givesOf(data, id)}
      label={words.gives}
      info={words.givesInfo}
      empty={words.noGives}
      addLabel={words.addGive}
      removeLabel={words.removeGive}
      onChange={(next) => void actions.run(id, setGives(data, id, next), words.gives)}
    />
  );
}
