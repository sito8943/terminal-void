import { FieldGroup, SelectField } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { idsOf, thingAt } from "@/shared/lib";
import { NumberIn, SwitchIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";
import { EnemyDefenses } from "./EnemyDefenses";
import { EnemyDrops } from "./EnemyDrops";
import { EnemyMechanics } from "./EnemyMechanics";
import { EnemyPlaces } from "./EnemyPlaces";
import { EnemySkills } from "./EnemySkills";
import { EnemySpells } from "./EnemySpells";

/** The tabs of an enemy's own page, in order: what it is, how it fights, what hurts it, what it can do, and where it is. */
export const ENEMY_PARTS = ["overview", "combat", "defenses", "powers", "world"] as const;
export type EnemyPart = (typeof ENEMY_PARTS)[number];

/** All of its form, or only one part of it. */
export function EnemyForm({ part, ...props }: FormProps & { part?: string }) {
  const { id, project, actions } = props;
  const shows = (one: EnemyPart) => part === undefined || part === one;
  const words = WORDS.things.enemy;
  const { attack } = thingAt(project.editing.data, "enemies", id);
  const types = idsOf(project.editing.data.damageTypes);
  return (
    <>
      {shows("overview") && (
        <>
      <div className="numbers">
        <NumberIn {...props} path={["hp"]} label={words.hp} min={1} />
        <NumberIn {...props} path={["ac"]} label={words.ac} hint={words.acHint} min={0} />
        <NumberIn {...props} path={["initiative"]} label={words.initiative} hint={words.initiativeHint} />
        <NumberIn {...props} path={["level"]} label={words.level} hint={words.levelHint} min={1} max={99} isOptional />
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
      <FieldGroup label={words.attack}>
        <div className="numbers">
          <DiceField label={words.damage} data-key="attack.damage" isRequired value={attack?.damage ?? ""} onCommit={(dice) => actions.set(id, ["attack", "damage"], dice, words.damage)} />
          <NumberIn {...props} path={["attack", "bonus"]} label={words.toHit} hint={words.toHitHint} />
          <NumberIn {...props} path={["attack", "count"]} label={words.attacks} min={1} max={10} />
        </div>
        {(types.length > 0 || attack?.damageType !== undefined) && (
          <SelectField
            label={words.attackType}
            data-key="attack.damageType"
            value={attack?.damageType ?? ""}
            options={[{ value: "", label: words.noAttackType }, ...optionsOf(types, attack?.damageType, (one) => actions.nameOf(one, "damageTypes"))]}
            onChange={(next) => void actions.set(id, ["attack", "damageType"], next || null, words.attackType)}
          />
        )}
      </FieldGroup>
      <FieldGroup label={words.saves}>
        <p className="hint">{words.savesHint}</p>
        <div className="numbers">
          {(["dex", "con", "wis"] as const).map((save) => (
            <NumberIn key={save} {...props} path={["saves", save]} label={words.saveNames[save]} />
          ))}
        </div>
      </FieldGroup>
      <FieldGroup label={words.special}>
        <SwitchIn {...props} path={["boss"]} label={words.boss} hint={words.bossHint} />
        <SwitchIn {...props} path={["sleepless"]} label={words.sleepless} hint={words.sleeplessHint} />
        <NumberIn {...props} path={["regenerates"]} label={words.regenerates} hint={words.regeneratesHint} min={0} isOptional />
      </FieldGroup>
        </>
      )}
      {shows("defenses") && <EnemyDefenses {...props} />}
      {shows("powers") && (
        <>
          <EnemySkills {...props} />
          <EnemySpells {...props} />
          <EnemyMechanics {...props} />
        </>
      )}
      {shows("world") && (
        <>
          <EnemyDrops {...props} />
          <EnemyPlaces {...props} />
        </>
      )}
    </>
  );
}
