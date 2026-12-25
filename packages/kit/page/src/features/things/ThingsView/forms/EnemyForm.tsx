import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { NumberIn, SwitchIn } from "@/features/things/ThingsView/fields";
import type { PartProps } from "@/features/things/ThingsView/types";
import { partShown } from "@/features/things/ThingsView/utils";
import { EnemyAttacks } from "./EnemyAttacks";
import { EnemyDefenses } from "./EnemyDefenses";
import { EnemyDrops } from "./EnemyDrops";
import { EnemyMechanics } from "./EnemyMechanics";
import { EnemyPlaces } from "./EnemyPlaces";
import { EnemySkills } from "./EnemySkills";
import { EnemySpells } from "./EnemySpells";

/** All of its form, or only one part of it (its tabs: WORDS.things.parts.enemies). */
export function EnemyForm({ part, ...props }: PartProps) {
  const shows = partShown(part);
  const words = WORDS.things.enemy;
  return (
    <>
      {shows("overview") && (
        <>
          <div className="numbers">
            <NumberIn {...props} path={["hp"]} label={words.hp} min={1} />
            <NumberIn {...props} path={["ac"]} label={words.ac} hint={words.acHint} min={0} />
            <NumberIn {...props} path={["initiative"]} label={words.initiative} hint={words.initiativeHint} />
          </div>
          <FieldGroup label={words.rewards}>
            <div className="numbers">
              <NumberIn {...props} path={["xpReward"]} label={words.xp} hint={words.xpHint} min={0} />
              <NumberIn {...props} path={["goldReward"]} label={words.gold} min={0} />
            </div>
          </FieldGroup>
        </>
      )}
      {shows("combat") && (
        <>
          <EnemyAttacks {...props} />
          <FieldGroup label={words.saves}>
            <p className="hint">{words.savesHint}</p>
            <div className="numbers">
              {(["dex", "con", "wis"] as const).map((save) => (
                <NumberIn key={save} {...props} path={["saves", save]} label={words.saveNames[save]} />
              ))}
            </div>
          </FieldGroup>
          <FieldGroup label={words.special}>
            <div className="numbers">
              <SwitchIn {...props} path={["boss"]} label={words.boss} hint={words.bossHint} />
              <SwitchIn {...props} path={["sleepless"]} label={words.sleepless} hint={words.sleeplessHint} />
            </div>
          </FieldGroup>
        </>
      )}
      {shows("defenses") && <EnemyDefenses {...props} />}
      {shows("powers") && (
        <>
              <EnemySkills {...props} />
              <EnemySpells {...props} />
        </>
      )}
      {shows("mechanics") && <EnemyMechanics {...props} />}
      {shows("loot") && <EnemyDrops {...props} />}
      {shows("places") && <EnemyPlaces {...props} />}
    </>
  );
}
