import { Button } from "@sito/ui";
import { EFFECTS, MAIN_STAT, type EffectKind, type EffectMoment, type EffectTarget } from "@terminal-void/engine";
import { useState, type ReactNode } from "react";
import { ChoiceField, InfoTip, NumberField, SelectField, Switch } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { dealtTypesIn, idsOf, landingOf, maxLevelOf, percentOf, setPool, shareOf, textsOf, withField, withLanding, withMoment, withOwnDamage, type BlockChoices, type BlockData, type Landing, type MoveTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { conditionOptions, optionsOf, saveName } from "@/features/things/ThingsView/utils";
import { CalledEnemies } from "./CalledEnemies";
import { ExtraDamage } from "./ExtraDamage";
import { LevelRows } from "./LevelRows";
import { PickSwitches } from "./PickSwitches";
import { SendsBackFields } from "./SendsBackFields";

const WHEN = ["advantage", "marked", "wounded"] as const;
const LANDINGS: readonly Landing[] = ["attack", "save", "always"];
/** The level other dice come at first (Bardic Inspiration: 5). */
const FIRST_LEVEL_UP = 5;

const num = (value: unknown) => (typeof value === "number" ? value : null);
const text = (value: unknown) => (typeof value === "string" ? value : "");

interface EffectFieldsProps extends FormProps {
  table: MoveTable;
  block: BlockData;
  index: number;
  choices: BlockChoices;
  /** When it can happen, here. */
  moments: readonly EffectMoment[];
  onChange: (next: BlockData) => void;
  onRemove: () => void;
}

/** The fields of the open effect: who it is for and how much, and the rest only when asked for. */
export function EffectFields({ table, id, block, index, choices, moments, project, actions, onChange, onRemove }: EffectFieldsProps) {
  const [isMore, setMore] = useState(false);
  const { data } = project.editing;
  const words = WORDS.things.skill;
  const { checks, stats } = choices;
  const key = (name: string) => `effects.${index}.${name}`;
  const values = block as Readonly<Record<string, unknown>>;
  const set = (name: string) => (value: unknown) => onChange(withField(block, name, value));
  const count = (name: string, label: string, min: number, max: number, isRequired = true, info?: string) => (
    <NumberField key={name} label={label} info={info} data-key={key(name)} value={num(values[name])} min={min} max={max} isRequired={isRequired} invalidText={WORDS.number(min, max)} onCommit={set(name)} />
  );
  const dice = (name: string, label: string) => <DiceField key={name} label={label} data-key={key(name)} isRequired value={text(values[name])} onCommit={(next) => next !== null && set(name)(next)} />;
  const select = (name: string, label: string, options: readonly { value: string; label: string }[]) => (
    <SelectField key={name} label={label} data-key={key(name)} value={text(values[name])} options={optionsOf(options.map(({ value }) => value), values[name], (value) => options.find((one) => one.value === value)?.label ?? value)} onChange={set(name)} />
  );
  const statOptions = stats.map((stat) => ({ value: stat, label: saveName(data, stat, actions.nameOf) }));
  const withMain = [...statOptions, { value: MAIN_STAT, label: words.fields.mainStat }];
  const optionalStat = (label: string) => select("stat", label, [{ value: "", label: words.fields.noStat }, ...withMain]);
  /** What the save is against; empty: the save DC of the spells. */
  const dcStat = () => select("dcStat", words.fields.backDc, [{ value: "", label: words.fields.spellDc }, ...withMain]);
  const maxTargets = () => block.to === "enemies" && count("maxTargets", words.fields.maxTargets, 1, 20, false, words.fields.maxTargetsInfo);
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
  const toggle = (name: string, head: string, label: string, info?: string, turn: (isOn: boolean) => void = set(name)) => (
    <div key={name} className="field effect__switch">
      <span className="field__head">
        <span className="field__label">{head}</span>
        {info && <InfoTip text={info} />}
      </span>
      <Switch label={label} data-key={key(name)} isOn={values[name] === true || values[name] === "none"} onChange={turn} />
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
      field={(value, level, pick) => <DiceField label={words.fields.dice} isLabelHidden isRequired data-key={key(`byLevel.${level}`)} value={value} onCommit={(next) => next !== null && pick(next)} />}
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
  /** By kind: what always shows, and what waits under "More options". */
  const fields: Partial<Record<string, () => readonly [ReactNode[], ReactNode[]?]>> = {
    heal: () => {
      if (block.when === "hit") return [[percent("share", words.fields.share, true, words.fields.shareInfo)]];
      const pool = toggle("points", words.fields.pool, words.fields.points, words.fields.pointsInfo, (isOn) => void actions.run(id, setPool(data, id, index, isOn), words.blocks));
      const upTo = percent("upTo", words.fields.upTo, false, words.fields.upToInfo);
      if (block.points === true) return [[pool], [upTo]];
      const amount = <DiceField key="dice" label={words.fields.dice} data-key={key("dice")} value={block.dice ?? ""} onCommit={set("dice")} />;
      return [[amount, optionalStat(words.fields.healStat)], [count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelInfo), upTo, table === "skills" && pool]];
    },
    damage: () => {
      const landing = landingOf(block);
      return [
        [
          dice("dice", words.fields.dice),
          optionalStat(words.fields.healStat),
          damageType(undefined, WORDS.things.damageType.none),
          <div key="landing" className="effect__wide">
            <ChoiceField label={words.fields.landing} data-key={key("roll")} value={landing} options={LANDINGS.map((one) => ({ value: one, label: words.fields.landings[one] }))} onChange={(next) => onChange(withLanding(block, next as Landing, stats))} />
          </div>,
          landing === "save" && select("save", words.fields.backSave, statOptions),
        ],
        [
          ...(landing === "save"
            ? [dcStat(), toggle("onSave", words.fields.whenSaved, words.fields.savedNone, words.fields.savedNoneInfo, (isOn) => set("onSave")(isOn ? "none" : null))]
            : [count("hits", words.fields.hits, 1, 20, false, words.fields.hitsInfo)]),
          maxTargets(),
          count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelDamage),
          byLevel(block.dice ?? "1d8"),
          <div key="extraDamage" className="effect__wide">
            <ExtraDamage data={data} parts={block.extraDamage} nameOf={(type) => actions.nameOf(type, "damageTypes")} foeName={(type) => actions.nameOf(type, "enemyTypes")} dataKey={key("extraDamage")} onChange={set("extraDamage")} />
          </div>,
        ],
      ];
    },
    condition: () => [
      [select("condition", words.fields.condition, conditionOptions(data, actions.nameOf)), select("save", words.fields.backSave, [{ value: "", label: words.fields.noSave }, ...statOptions])],
      [block.save !== undefined && dcStat(), maxTargets()],
    ],
    mark: () => [[dice("dice", words.fields.dice), damageType(words.fields.damageTypeInfo)], [toggle("spells", words.fields.alsoOn, words.fields.spells)]],
    armor: () => [[count("ac", words.fields.armor, 1, 20)]],
    extraActions: () => [[count("count", words.fields.actions, 1, 5)]],
    moreAttacks: () => [
      [count("count", words.fields.attacks, 1, 5)],
      [
        <DiceField key="damage" label={words.fields.ownDamage} info={words.fields.ownDamageInfo} data-key={key("damage")} value={block.damage ?? ""} onCommit={(next) => onChange(withOwnDamage(block, next))} />,
        ...(block.damage === undefined ? [] : [damageType(undefined, WORDS.things.damageType.none), byLevel(block.damage)]),
      ],
    ],
    conceal: () => [
      [select("check", words.fields.check, checks.map((check) => ({ value: check, label: actions.nameOf(check, "checks") })))],
      [count("target", words.fields.hideTarget, 1, 30, false, words.fields.hideTargetInfo)],
    ],
    gainCondition: () => [[select("condition", words.fields.gains, conditionOptions(data, actions.nameOf))]],
    shove: () => [
      [select("condition", words.fields.condition, conditionOptions(data, actions.nameOf))],
      [
        select("stat", words.fields.stat, statOptions),
        <PickSwitches key="saves" label={words.fields.saves} options={statOptions} picked={textsOf(block.saves)} dataKey={key("saves")} onChange={set("saves")} />,
      ],
    ],
    inspire: () => [[dice("dice", words.fields.dice)], [byLevel(block.dice ?? "1d6")]],
    shapeshift: () => [
      [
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
          field={(value, level, pick) => (
            <SelectField label={words.fields.form} isLabelHidden data-key={key(`forms.${level}`)} value={value} options={optionsOf(choices.enemies, value, (enemy) => actions.nameOf(enemy, "enemies"))} onChange={pick} />
          )}
          onChange={set("forms")}
        />,
      ],
      [count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelTemporary)],
    ],
    critFrom: () => [[count("roll", words.fields.critFrom, 2, 20)]],
    attacks: () => [[count("count", words.fields.attacks, 2, 5)]],
    extraDamage: () => [
      [dice("dice", words.fields.dice), select("when", words.fields.when, WHEN.map((one) => ({ value: one, label: words.when[one] }))), damageType(words.fields.damageTypeInfo)],
      [
        <SelectField
          key="while"
          label={words.fields.while}
          info={words.fields.whileInfo}
          data-key={key("while")}
          value={block.while ?? ""}
          options={[{ value: "", label: words.fields.whileAny }, ...conditionOptions(data, actions.nameOf)]}
          onChange={set("while")}
        />,
        count("moreDieEvery", words.fields.moreDieEvery, 1, 20, false, words.fields.moreDieEveryInfo),
        toggle("oncePerTurn", words.fields.limit, words.fields.oncePerTurn),
        toggle("spells", words.fields.alsoOn, words.fields.spells),
      ],
    ],
    missDamage: () => [[select("stat", words.fields.stat, statOptions)]],
    spellBonus: () => [[select("spell", words.fields.spell, choices.spells.map((spell) => ({ value: spell, label: actions.nameOf(spell, "spells") }))), select("stat", words.fields.stat, statOptions)]],
    unarmored: () => [
      [
        count("base", words.fields.baseArmor, 1, 30),
        <PickSwitches key="stats" label={words.fields.armorStats} options={statOptions} picked={textsOf(block.stats)} dataKey={key("stats")} onChange={set("stats")} />,
      ],
    ],
    healOnKill: () => [
      [count("hp", words.fields.hp, 0, 99, false), optionalStat(words.fields.healStat)],
      [count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelHp), toggle("temporary", words.fields.temporaryLabel, words.fields.temporary)],
    ],
    minimumRoll: () => [[count("roll", words.fields.minimumRoll, 2, 20)]],
    softenHit: () => [[percent("takes", words.fields.takes, true)]],
    reduceHit: () => [
      [dice("dice", words.fields.dice), optionalStat(words.fields.healStat)],
      [
        count("perLevel", words.fields.perLevel, 0, 99, false, words.fields.perLevelOff),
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
    ],
    cutRoll: () => [[dice("dice", words.fields.dice)], [byLevel(block.dice ?? "1d6")]],
    summon: () => [
      [
        <div key="enemies" className="effect__saves">
          <CalledEnemies called={textsOf(block.enemies)} dataKey={key("enemies")} project={project} actions={actions} onChange={set("enemies")} />
        </div>,
      ],
    ],
  };
  const [main, rest = []] = fields[String(block.do)]?.() ?? [[]];
  const more = rest.filter(Boolean);
  const kind = words.kinds[block.do as EffectKind];
  // HP back on a hit are for who hits.
  const who = block.do === "heal" && block.when === "hit" ? [] : (EFFECTS[block.do as EffectKind]?.to ?? []);

  return (
    <div className="effect__edit">
      {who.length > 1 && (
        <ChoiceField label={words.target} data-key={key("to")} value={block.to ?? who[0] ?? ""} options={who.map((one) => ({ value: one, label: words.targets[one as EffectTarget] }))} onChange={set("to")} />
      )}
      {moments.length > 1 && (
        <ChoiceField
          label={words.fields.when}
          data-key={key("when")}
          value={moments.find((one) => one === block.when) ?? moments[0] ?? ""}
          options={moments.map((one) => ({ value: one, label: words.moments[one] }))}
          // The first one is the usual: nothing to write.
          onChange={(next) => onChange(withMoment(block, next === moments[0] ? null : next))}
        />
      )}
      {main.length > 0 && <div className="attack__fields effect__fields">{main}</div>}
      {main.length === 0 && kind && <p className="hint">{kind.info}</p>}
      {isMore && <div className="attack__fields effect__fields">{more}</div>}
      <div className="effect__end">
        {more.length > 0 && (
          <Button variant="text" size="sm" aria-expanded={isMore} onClick={() => setMore(!isMore)}>
            {isMore ? words.fewer : words.more}
          </Button>
        )}
        {main.length > 0 && kind && <InfoTip text={kind.info} />}
        <Button variant="text" size="sm" color="error" className="effect__remove" onClick={onRemove}>
          {words.removeBlock}
        </Button>
      </div>
    </div>
  );
}
