import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { PartProps } from "@/features/things/ThingsView/types";
import { partShown } from "@/features/things/ThingsView/utils";
import { castersOf } from "@/shared/lib";
import { LearnedBy } from "./LearnedBy";
import { MoveEffects } from "./MoveEffects";
import { SpellRules } from "./SpellRules";
import { ThingLinks } from "./UsedBy";

/** A spell: what it costs and how it is cast, what it does, who learns it and who casts it. */
export function SpellForm({ part, ...props }: PartProps) {
  const { id, project, actions } = props;
  const shows = partShown(part);
  const words = WORDS.things.spell;
  const casters = castersOf(project.editing.data, id);
  return (
    <>
      {shows("overview") && (
        <>
          <div className="numbers">
            <NumberIn {...props} path={["cost"]} label={words.cost} hint={words.costHint} min={0} max={99} />
            <NumberIn {...props} path={["hp"]} label={words.hp} hint={words.hpHint} min={1} max={999} isOptional />
          </div>
          <SpellRules {...props} />
        </>
      )}
      {shows("effects") && <MoveEffects {...props} table="spells" />}
      {shows("classes") && <LearnedBy {...props} table="spells" />}
      {shows("enemies") && (
        <FieldGroup label={words.casters}>
          {casters.length === 0 && <p className="hint">{words.noCasters}</p>}
          <ThingLinks groups={[{ label: "", table: "enemies", ids: casters }]} project={project} actions={actions} />
        </FieldGroup>
      )}
    </>
  );
}
