import { faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton } from "@sito/ui";
import type { ReactNode } from "react";
import { FieldGroup, NumberField, SelectField, Switch } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { conditionsIn, dataEdit, dealtTypesIn, idsOf, listOf, percentOf, savesIn, shareOf, tableOf, textsOf } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { conditionOptions, describeBlock, saveName } from "@/features/things/ThingsView/utils";
import { CalledEnemies } from "./CalledEnemies";

type Block = Readonly<Record<string, unknown>>;

/** Every kind of block the engine knows, in the order the menu shows them. */
const KINDS = ["heal", "extraActions", "moreAttacks", "markEnemy", "conceal", "aim", "gainCondition", "shove", "critFrom", "attacks", "extraDamage", "missDamage", "healOnKill", "guardAfterHit", "secondTarget", "minimumRoll", "softenHit", "cutRoll", "packTactics", "summon"] as const;
const WHEN = ["advantage", "marked", "wounded"] as const;

/** What a new block of each kind starts with, so it works at once. */
function firstOf(kind: string, checks: readonly string[], stats: readonly string[], conditions: readonly string[]): Block {
  const first: Record<string, Block> = {
    heal: { dice: "1d8" },
    extraActions: { count: 1 },
    moreAttacks: { count: 1 },
    conceal: { check: checks[0] ?? "sneak" },
    gainCondition: { condition: conditions[0] ?? "prone" },
    shove: { condition: conditions[0] ?? "prone", stat: stats[0] ?? "str", saves: stats.slice(0, 2) },
    critFrom: { roll: 19 },
    attacks: { count: 2 },
    extraDamage: { dice: "1d6", when: "advantage" },
    missDamage: { stat: stats[0] ?? "str" },
    healOnKill: { hp: 3, perLevel: 1 },
    minimumRoll: { roll: 10 },
    softenHit: { takes: 0.5 },
    cutRoll: { dice: "1d6" },
    summon: { enemies: [] },
  };
  return { do: kind, ...first[kind] };
}

const num = (value: unknown) => (typeof value === "number" ? value : null);

/** A field left empty is taken out of the block. */
const withField = (block: Block, key: string, value: unknown): Block => {
  const { [key]: _, ...rest } = block;
  return value === null || value === undefined || value === false ? rest : { ...rest, [key]: value };
};

/** What a skill does: its blocks, as cards whose kind and numbers can be changed, and one more to add. */
export function SkillEffects({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.skill;
  const kinds = words.kinds;
  const blocks: Block[] = listOf(tableOf(tableOf(data.skills)[id]).effects).map((one) => tableOf(one));
  const checks = idsOf(data.checks);
  const stats = savesIn(data);
  const enemyName = (enemy: string) => actions.nameOf(enemy, "enemies");
  const save = (next: readonly Block[]) => actions.run(id, [dataEdit(data, "skills", [id, "effects"], next.length > 0 ? next : null)], words.blocks);
  const change = (index: number, next: Block) => save(blocks.map((one, i) => (i === index ? next : one)));

  const fieldsOf = (block: Block, index: number) => {
    const key = (name: string) => `effects.${index}.${name}`;
    const set = (name: string) => (value: unknown) => void change(index, withField(block, name, value));
    const count = (name: string, label: string, min: number, max: number, isRequired = true, info?: string) => (
      <NumberField key={name} label={label} info={info} data-key={key(name)} value={num(block[name])} min={min} max={max} isRequired={isRequired} invalidText={WORDS.number(min, max)} onCommit={set(name)} />
    );
    const dice = (name: string, label: string) => <DiceField key={name} label={label} data-key={key(name)} isRequired value={typeof block[name] === "string" ? block[name] : ""} onCommit={(next) => next !== null && set(name)(next)} />;
    const select = (name: string, label: string, options: readonly { value: string; label: string }[]) => (
      <SelectField key={name} label={label} data-key={key(name)} value={typeof block[name] === "string" ? block[name] : ""} options={options} onChange={set(name)} />
    );
    const statOptions = stats.map((stat) => ({ value: stat, label: saveName(data, stat, actions.nameOf) }));
    const fields: Record<string, () => ReactNode> = {
      heal: () => [dice("dice", words.fields.dice), count("perLevel", words.fields.perLevel, 0, 10, false, words.fields.perLevelInfo)],
      extraActions: () => count("count", words.fields.actions, 1, 5),
      moreAttacks: () => count("count", words.fields.attacks, 1, 5),
      conceal: () => [
        select("check", words.fields.check, checks.map((check) => ({ value: check, label: actions.nameOf(check, "checks") }))),
        count("target", words.fields.hideTarget, 1, 30, false, words.fields.hideTargetInfo),
      ],
      critFrom: () => count("roll", words.fields.critFrom, 2, 20),
      attacks: () => count("count", words.fields.attacks, 2, 5),
      minimumRoll: () => count("roll", words.fields.minimumRoll, 2, 20),
      softenHit: () => (
        <NumberField
          key="takes"
          label={words.fields.takes}
          data-key={key("takes")}
          value={typeof block.takes === "number" ? percentOf(block.takes) : null}
          min={0}
          max={100}
          isRequired
          invalidText={WORDS.number(0, 100)}
          onCommit={(percent) => percent !== null && set("takes")(shareOf(percent))}
        />
      ),
      missDamage: () => select("stat", words.fields.stat, statOptions),
      healOnKill: () => [count("hp", words.fields.hp, 0, 99), count("perLevel", words.fields.perLevel, 0, 10, false, words.fields.perLevelHp)],
      cutRoll: () => dice("dice", words.fields.dice),
      extraDamage: () => [
        dice("dice", words.fields.dice),
        select("when", words.fields.when, WHEN.map((one) => ({ value: one, label: words.when[one] }))),
        <SelectField
          key="while"
          label={words.fields.while}
          info={words.fields.whileInfo}
          data-key={key("while")}
          value={typeof block.while === "string" ? block.while : ""}
          options={[{ value: "", label: words.fields.whileAny }, ...conditionOptions(data, actions.nameOf)]}
          onChange={(next) => set("while")(next || null)}
        />,
        <SelectField
          key="damageType"
          label={WORDS.things.damageType.label}
          info={words.fields.damageTypeInfo}
          data-key={key("damageType")}
          value={typeof block.damageType === "string" ? block.damageType : ""}
          options={[{ value: "", label: words.fields.hitType }, ...dealtTypesIn(data).map((type) => ({ value: type, label: actions.nameOf(type, "damageTypes") }))]}
          onChange={(next) => set("damageType")(next || null)}
        />,
        count("moreDieEvery", words.fields.moreDieEvery, 1, 20, false, words.fields.moreDieEveryInfo),
        <div key="oncePerTurn" className="field effect__switch">
          <span className="field__head">
            <span className="field__label">{words.fields.limit}</span>
          </span>
          <Switch label={words.fields.oncePerTurn} data-key={key("oncePerTurn")} isOn={block.oncePerTurn === true} onChange={set("oncePerTurn")} />
        </div>,
        <div key="spells" className="field effect__switch">
          <span className="field__head">
            <span className="field__label">{words.fields.alsoOn}</span>
          </span>
          <Switch label={words.fields.spells} data-key={key("spells")} isOn={block.spells === true} onChange={set("spells")} />
        </div>,
      ],
      gainCondition: () => select("condition", words.fields.gains, conditionOptions(data, actions.nameOf)),
      shove: () => [
        select("condition", words.fields.condition, conditionOptions(data, actions.nameOf)),
        select("stat", words.fields.stat, statOptions),
        <div key="saves" className="effect__saves">
          <span className="field__label">{words.fields.saves}</span>
          <div className="switches">
            {stats.map((stat) => {
              const saves = textsOf(block.saves);
              return (
                <Switch
                  key={stat}
                  label={saveName(data, stat, actions.nameOf)}
                  data-key={key(`saves.${stat}`)}
                  isOn={saves.includes(stat)}
                  onChange={(next) => set("saves")(next ? [...saves, stat] : saves.filter((one) => one !== stat))}
                />
              );
            })}
          </div>
        </div>,
      ],
      summon: () => (
        <div key="enemies" className="effect__saves">
          <CalledEnemies called={textsOf(block.enemies)} dataKey={key("enemies")} project={project} actions={actions} onChange={set("enemies")} />
        </div>
      ),
    };
    return fields[String(block.do)]?.() ?? null;
  };

  return (
    <FieldGroup label={words.blocks} info={words.blocksInfo}>
      {blocks.length === 0 && <p className="hint">{words.noBlocks}</p>}
      <ol className="attacks">
        {blocks.map((block, index) => {
          const kind = String(block.do ?? "");
          const summary = describeBlock(block, enemyName);
          return (
            <li key={index} className="attack">
              <div className="attack__head">
                <strong>{summary}</strong>
                <IconButton size="sm" color="error" aria-label={words.removeBlock(summary)} title={words.removeBlock(summary)} icon={<FontAwesomeIcon icon={faTrash} />} onClick={() => void save(blocks.filter((_, i) => i !== index))} />
              </div>
              <div className="attack__fields effect__fields">
                <SelectField
                  label={words.kind}
                  info={kinds[kind as keyof typeof kinds]?.info}
                  data-key={`effects.${index}.do`}
                  value={kind}
                  options={[...(KINDS as readonly string[]).includes(kind) ? [] : [{ value: kind, label: kind }], ...KINDS.map((one) => ({ value: one, label: kinds[one].label }))]}
                  onChange={(next) => void change(index, firstOf(next, checks, stats, conditionsIn(data)))}
                />
                {fieldsOf(block, index)}
              </div>
            </li>
          );
        })}
      </ol>
      <div>
        <Button variant="outlined" size="sm" onClick={() => void save([...blocks, firstOf("heal", checks, stats, conditionsIn(data))])}>
          <FontAwesomeIcon icon={faPlus} />
          {words.addBlock}
        </Button>
      </div>
    </FieldGroup>
  );
}
