import { faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton } from "@sito/ui";
import { EFFECTS, type EffectTarget, type SkillEffectKind } from "@terminal-void/engine";
import type { ReactNode } from "react";
import { FieldGroup, InfoTip, NumberField, SelectField, Switch } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { conditionsIn, dataEdit, dealtTypesIn, firstBlock, idsOf, listOf, maxLevelOf, percentOf, savesIn, setPool, shareOf, tableOf, textsOf, withField, withOwnDamage, type BlockChoices, type BlockData } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { conditionOptions, describeBlock, optionsOf, saveName } from "@/features/things/ThingsView/utils";
import { CalledEnemies } from "./CalledEnemies";
import { LevelRows } from "./LevelRows";
import { PickSwitches } from "./PickSwitches";
import { SendsBackFields } from "./SendsBackFields";

/** Every kind of block the engine knows, in the order the menu shows them. */
const KINDS = Object.keys(EFFECTS) as SkillEffectKind[];
const WHEN = ["advantage", "marked", "wounded"] as const;
/** The level other dice come at first (Bardic Inspiration: 5). */
const FIRST_LEVEL_UP = 5;

const num = (value: unknown) => (typeof value === "number" ? value : null);
const text = (value: unknown) => (typeof value === "string" ? value : "");

/** What a skill does: its blocks, as cards whose kind and numbers can be changed, and one more to add. */
export function SkillEffects({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.skill;
  const kinds = words.kinds;
  const blocks: readonly BlockData[] = listOf(tableOf(tableOf(data.skills)[id]).effects).map((one) => tableOf(one) as BlockData);
  const checks = idsOf(data.checks);
  const stats = savesIn(data);
  const choices: BlockChoices = { checks, stats, conditions: conditionsIn(data), spells: idsOf(data.spells), enemies: idsOf(data.enemies) };
  // A kind that needs something the game doesn't have would not be valid.
  const offered = KINDS.filter((kind) => (kind !== "spellBonus" || choices.spells.length > 0) && (kind !== "shapeshift" || choices.enemies.length > 0));
  const save = (next: readonly BlockData[]) => actions.run(id, [dataEdit(data, "skills", [id, "effects"], next.length > 0 ? next : null)], words.blocks);
  const change = (index: number, next: BlockData) => save(blocks.map((one, i) => (i === index ? next : one)));

  const fieldsOf = (block: BlockData, index: number) => {
    const key = (name: string) => `effects.${index}.${name}`;
    const values = block as Readonly<Record<string, unknown>>;
    const set = (name: string) => (value: unknown) => void change(index, withField(block, name, value));
    const count = (name: string, label: string, min: number, max: number, isRequired = true, info?: string) => (
      <NumberField key={name} label={label} info={info} data-key={key(name)} value={num(values[name])} min={min} max={max} isRequired={isRequired} invalidText={WORDS.number(min, max)} onCommit={set(name)} />
    );
    const dice = (name: string, label: string) => <DiceField key={name} label={label} data-key={key(name)} isRequired value={text(values[name])} onCommit={(next) => next !== null && set(name)(next)} />;
    const select = (name: string, label: string, options: readonly { value: string; label: string }[]) => (
      <SelectField key={name} label={label} data-key={key(name)} value={text(values[name])} options={optionsOf(options.map(({ value }) => value), values[name], (value) => options.find((one) => one.value === value)?.label ?? value)} onChange={set(name)} />
    );
    const statOptions = stats.map((stat) => ({ value: stat, label: saveName(data, stat, actions.nameOf) }));
    const optionalStat = (label: string) => select("stat", label, [{ value: "", label: words.fields.noStat }, ...statOptions]);
    const percent = (name: string, label: string, isRequired: boolean, info?: string) => (
      <NumberField
        key={name}
        label={label}
        info={info}
        data-key={key(name)}
        value={typeof values[name] === "number" ? percentOf(values[name]) : null}
        min={isRequired ? 0 : 1}
        max={100}
        isRequired={isRequired}
        invalidText={WORDS.number(isRequired ? 0 : 1, 100)}
        onCommit={(next) => (next !== null || !isRequired) && set(name)(next === null ? null : shareOf(next))}
      />
    );
    const toggle = (name: string, head: string, label: string, info?: string, onChange: (isOn: boolean) => void = set(name)) => (
      <div key={name} className="field effect__switch">
        <span className="field__head">
          <span className="field__label">{head}</span>
          {info && <InfoTip text={info} />}
        </span>
        <Switch label={label} data-key={key(name)} isOn={values[name] === true || values[name] === "none"} onChange={onChange} />
      </div>
    );
    const byLevel = (first: string) => (
      <LevelRows
        key="byLevel"
        label={words.fields.byLevel}
        info={words.fields.byLevelInfo}
        head={words.fields.dice}
        table={block.byLevel}
        maxLevel={maxLevelOf(data)}
        first={{ level: Math.min(FIRST_LEVEL_UP, maxLevelOf(data)), value: first }}
        dataKey={key("byLevel")}
        field={(value, level, onChange) => <DiceField label={words.fields.dice} isLabelHidden isRequired data-key={key(`byLevel.${level}`)} value={value} onCommit={(next) => next !== null && onChange(next)} />}
        onChange={set("byLevel")}
      />
    );
    const damageType = (info?: string, none = words.fields.hitType) => (
      <SelectField
        key="damageType"
        label={WORDS.things.damageType.label}
        info={info}
        data-key={key("damageType")}
        value={block.damageType ?? ""}
        options={[{ value: "", label: none }, ...dealtTypesIn(data).map((type) => ({ value: type, label: actions.nameOf(type, "damageTypes") }))]}
        onChange={set("damageType")}
      />
    );
    const fields: Record<string, () => ReactNode> = {
      heal: () => [
        ...(block.points === true
          ? []
          : [
              <DiceField key="dice" label={words.fields.dice} data-key={key("dice")} value={block.dice ?? ""} onCommit={set("dice")} />,
              count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelInfo),
              optionalStat(words.fields.healStat),
            ]),
        percent("upTo", words.fields.upTo, false, words.fields.upToInfo),
        toggle("points", words.fields.pool, words.fields.points, words.fields.pointsInfo, (isOn) => void actions.run(id, setPool(data, id, index, isOn), words.blocks)),
      ],
      extraActions: () => count("count", words.fields.actions, 1, 5),
      moreAttacks: () => [
        count("count", words.fields.attacks, 1, 5),
        <DiceField key="damage" label={words.fields.ownDamage} info={words.fields.ownDamageInfo} data-key={key("damage")} value={block.damage ?? ""} onCommit={(next) => void change(index, withOwnDamage(block, next))} />,
        ...(block.damage === undefined ? [] : [damageType(undefined, WORDS.things.damageType.none), byLevel(block.damage)]),
      ],
      conceal: () => [
        select("check", words.fields.check, checks.map((check) => ({ value: check, label: actions.nameOf(check, "checks") }))),
        count("target", words.fields.hideTarget, 1, 30, false, words.fields.hideTargetInfo),
      ],
      critFrom: () => count("roll", words.fields.critFrom, 2, 20),
      attacks: () => count("count", words.fields.attacks, 2, 5),
      minimumRoll: () => count("roll", words.fields.minimumRoll, 2, 20),
      softenHit: () => percent("takes", words.fields.takes, true),
      missDamage: () => select("stat", words.fields.stat, statOptions),
      healOnKill: () => [
        count("hp", words.fields.hp, 0, 99, false),
        count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelHp),
        optionalStat(words.fields.healStat),
        toggle("temporary", words.fields.temporaryLabel, words.fields.temporary),
      ],
      cutRoll: () => [dice("dice", words.fields.dice), byLevel(block.dice ?? "1d6")],
      inspire: () => [dice("dice", words.fields.dice), byLevel(block.dice ?? "1d6")],
      shapeshift: () => [
        count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelTemporary),
        <LevelRows
          key="forms"
          label={words.fields.forms}
          info={words.fields.formsInfo}
          head={words.fields.form}
          table={block.forms}
          maxLevel={maxLevelOf(data)}
          first={{ level: 1, value: choices.enemies[0] ?? "" }}
          isRequired
          dataKey={key("forms")}
          field={(value, level, onChange) => (
            <SelectField label={words.fields.form} isLabelHidden data-key={key(`forms.${level}`)} value={value} options={optionsOf(choices.enemies, value, (enemy) => actions.nameOf(enemy, "enemies"))} onChange={onChange} />
          )}
          onChange={set("forms")}
        />,
      ],
      spellBonus: () => [
        select("spell", words.fields.spell, choices.spells.map((spell) => ({ value: spell, label: actions.nameOf(spell, "spells") }))),
        select("stat", words.fields.stat, statOptions),
      ],
      unarmored: () => [
        count("base", words.fields.baseArmor, 1, 30),
        <PickSwitches key="stats" label={words.fields.armorStats} options={statOptions} picked={textsOf(block.stats)} dataKey={key("stats")} onChange={set("stats")} />,
      ],
      reduceHit: () => [
        dice("dice", words.fields.dice),
        count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelOff),
        optionalStat(words.fields.healStat),
        idsOf(data.damageTypes).length > 0 && (
          <PickSwitches
            key="types"
            label={words.fields.types}
            info={words.fields.typesInfo}
            options={idsOf(data.damageTypes).map((type) => ({ value: type, label: actions.nameOf(type, "damageTypes") }))}
            picked={textsOf(block.types)}
            dataKey={key("types")}
            onChange={(next) => set("types")(next.length > 0 ? next : null)}
          />
        ),
        <SendsBackFields key="sendsBack" id={id} block={block} dataKey={key("sendsBack")} project={project} actions={actions} stats={stats} onChange={set("sendsBack")} />,
      ],
      extraDamage: () => [
        dice("dice", words.fields.dice),
        select("when", words.fields.when, WHEN.map((one) => ({ value: one, label: words.when[one] }))),
        <SelectField
          key="while"
          label={words.fields.while}
          info={words.fields.whileInfo}
          data-key={key("while")}
          value={block.while ?? ""}
          options={[{ value: "", label: words.fields.whileAny }, ...conditionOptions(data, actions.nameOf)]}
          onChange={set("while")}
        />,
        damageType(words.fields.damageTypeInfo),
        count("moreDieEvery", words.fields.moreDieEvery, 1, 20, false, words.fields.moreDieEveryInfo),
        toggle("oncePerTurn", words.fields.limit, words.fields.oncePerTurn),
        toggle("spells", words.fields.alsoOn, words.fields.spells),
      ],
      gainCondition: () => select("condition", words.fields.gains, conditionOptions(data, actions.nameOf)),
      damage: () => [
        dice("dice", words.fields.dice),
        damageType(undefined, WORDS.things.damageType.none),
        count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelDamage),
        optionalStat(words.fields.healStat),
        select("save", words.fields.backSave, statOptions),
        select("dcStat", words.fields.backDc, statOptions),
        toggle("onSave", words.fields.whenSaved, words.fields.savedNone, words.fields.savedNoneInfo, (isOn) => set("onSave")(isOn ? "none" : null)),
        byLevel(block.dice ?? "1d8"),
      ],
      shove: () => [
        select("condition", words.fields.condition, conditionOptions(data, actions.nameOf)),
        select("stat", words.fields.stat, statOptions),
        <PickSwitches key="saves" label={words.fields.saves} options={statOptions} picked={textsOf(block.saves)} dataKey={key("saves")} onChange={set("saves")} />,
      ],
      summon: () => (
        <div key="enemies" className="effect__saves">
          <CalledEnemies called={textsOf(block.enemies)} dataKey={key("enemies")} project={project} actions={actions} onChange={set("enemies")} />
        </div>
      ),
    };
    const who = EFFECTS[block.do as SkillEffectKind]?.to ?? [];
    return (
      <>
        {who.length > 1 && (
          <SelectField label={words.target} data-key={key("to")} value={block.to ?? who[0] ?? ""} options={optionsOf(who, block.to, (one) => words.targets[one as EffectTarget] ?? one)} onChange={set("to")} />
        )}
        {fields[String(block.do)]?.()}
      </>
    );
  };

  return (
    <FieldGroup label={words.blocks} info={words.blocksInfo}>
      {blocks.length === 0 && <p className="hint">{words.noBlocks}</p>}
      <ol className="attacks">
        {blocks.map((block, index) => {
          const kind = String(block.do ?? "");
          const summary = describeBlock(block, actions.nameOf);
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
                  options={[...(offered as readonly string[]).includes(kind) ? [] : [{ value: kind, label: kinds[kind as keyof typeof kinds]?.label ?? kind }], ...offered.map((one) => ({ value: one, label: kinds[one].label }))]}
                  onChange={(next) => void change(index, firstBlock(next, choices))}
                />
                {fieldsOf(block, index)}
              </div>
            </li>
          );
        })}
      </ol>
      <div>
        <Button variant="outlined" size="sm" onClick={() => void save([...blocks, firstBlock("heal", choices)])}>
          <FontAwesomeIcon icon={faPlus} />
          {words.addBlock}
        </Button>
      </div>
    </FieldGroup>
  );
}
