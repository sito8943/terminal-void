import { Button } from "@sito/ui";
import { MAIN_STAT, type EffectKind, type EffectMoment, type EffectTarget } from "@terminal-void/engine";
import { useState, type ReactNode } from "react";
import { AutocompleteField, ChoiceField, InfoTip, NumberField, Switch, SelectField } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { dealtTypesIn, DOES, doesOf, idsOf, kindOf, landingOf, maxLevelOf, momentOf, percentOf, ruleOf, setPool, shareOf, textsOf, withDice, withDoes, withField, withHitSpell, withLanding, withMoment, withOwnDamage, withSaves, withTarget, type BlockChoices, type BlockData, type Landing, type MoveTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { conditionOptions, optionsOf, saveName } from "@/features/things/ThingsView/utils";
import { CalledEnemies } from "./CalledEnemies";
import { ExtraDamage } from "./ExtraDamage";
import { LevelRows } from "./LevelRows";
import { PickSwitches } from "./PickSwitches";
import { SendsBackFields } from "./SendsBackFields";
import { SpellLinks } from "./SpellLinks";

const IF = ["advantage", "marked", "wounded"] as const;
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
  /** Dice that are all of the effect; or, with `isOptional`, that a stat or the level can do without. */
  const dice = (isOptional = false) => <DiceField key="dice" label={words.fields.dice} data-key={key("dice")} isRequired={!isOptional} value={block.dice ?? ""} onCommit={(next) => (next !== null || isOptional) && onChange(withDice(block, next))} />;
  const select = (name: string, label: string, options: readonly { value: string; label: string }[], info?: string, change: (value: string) => void = set(name)) => (
    <AutocompleteField key={name} label={label} info={info} data-key={key(name)} value={text(values[name])} options={optionsOf(options.map(({ value }) => value), values[name], (value) => options.find((one) => one.value === value)?.label ?? value)} onChange={change} />
  );
  const fixed = (name: string, label: string, options: readonly { value: string; label: string }[], info?: string, change: (value: string) => void = set(name)) => (
    <SelectField key={name} label={label} info={info} data-key={key(name)} value={text(values[name])} options={optionsOf(options.map(({ value }) => value), values[name], (value) => options.find((one) => one.value === value)?.label ?? value)} onChange={change} />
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
    <AutocompleteField
      key="damageType"
      label={WORDS.things.damageType.label}
      info={info}
      data-key={key("damageType")}
      value={block.damageType ?? ""}
      options={[{ value: "", label: none }, ...dealtTypesIn(data).map((type) => ({ value: type, label: actions.nameOf(type, "damageTypes") }))]}
      onChange={set("damageType")}
    />
  );
  const moment = momentOf(block);
  const saves = [block.save ?? []].flat();
  const condition = () => select("condition", words.fields.condition, conditionOptions(data, actions.nameOf));
  const perLevel = (info: string) => count("perLevel", words.fields.perLevel, 0, 99, false, info);
  const others = () => byLevel(block.dice ?? "1d8");
  const heal = () => {
    const isUse = moment === "use";
    const pool = table === "skills" && isUse && toggle("points", words.fields.pool, words.fields.points, words.fields.pointsInfo, (isOn) => void actions.run(id, setPool(data, id, index, isOn), words.blocks));
    const upTo = percent("upTo", words.fields.upTo, false, words.fields.upToInfo);
    if (block.points === true) return [[pool], [upTo]] as const;
    return [[dice(true), optionalStat(words.fields.healStat)], [perLevel(words.fields.perLevelInfo), upTo, toggle("temporary", words.fields.temporaryLabel, words.fields.temporary), pool]] as const;
  };
  const harm = () => {
    const landing = landingOf(block);
    return [
      [
        dice(true),
        optionalStat(words.fields.healStat),
        damageType(undefined, WORDS.things.damageType.none),
        <div key="landing" className="effect__wide">
          <ChoiceField label={words.fields.landing} data-key={key("roll")} value={landing} options={LANDINGS.filter((one) => one !== "attack" || block.to !== "all").map((one) => ({ value: one, label: words.fields.landings[one] }))} onChange={(next) => onChange(withLanding(block, next as Landing, stats))} />
        </div>,
        landing === "save" && select("save", block.to === "all" ? words.fields.allSave : words.fields.backSave, statOptions),
      ],
      [
        ...(landing === "save"
          ? [dcStat(), toggle("onSave", words.fields.whenSaved, words.fields.savedNone, words.fields.savedNoneInfo, (isOn) => set("onSave")(isOn ? "none" : null))]
          : [count("hits", words.fields.hits, 1, 20, false, words.fields.hitsInfo)]),
        maxTargets(),
        perLevel(words.fields.perLevelDamage),
        others(),
        <div key="extraDamage" className="effect__wide">
          <ExtraDamage data={data} parts={block.extraDamage} nameOf={(type) => actions.nameOf(type, "damageTypes")} foeName={(type) => actions.nameOf(type, "enemyTypes")} dataKey={key("extraDamage")} onChange={set("extraDamage")} />
        </div>,
      ],
    ] as const;
  };
  const hitDamage = () => {
    const onHitsOf = choices.spells.length > 0 && (
      <AutocompleteField
        key="spell"
        label={words.fields.onHitsOf}
        data-key={key("spell")}
        value={block.spell ?? ""}
        options={optionsOf(["", ...choices.spells], block.spell, (spell) => (spell === "" ? words.fields.weapons : actions.nameOf(spell, "spells")))}
        onChange={(spell) => onChange(withHitSpell(block, spell, stats))}
      />
    );
    if (block.spell !== undefined) return [[onHitsOf, select("stat", words.fields.healStat, withMain)], [perLevel(words.fields.perLevelDamage)]] as const;
    return [
      [dice(true), fixed("if", words.fields.if, [{ value: "", label: words.fields.anyHit }, ...IF.map((one) => ({ value: one, label: words.when[one] }))]), damageType(words.fields.damageTypeInfo)],
      [
        optionalStat(words.fields.healStat),
        select("while", words.fields.while, [{ value: "", label: words.fields.whileAny }, ...conditionOptions(data, actions.nameOf)], words.fields.whileInfo),
        count("moreDieEvery", words.fields.moreDieEvery, 1, 20, false, words.fields.moreDieEveryInfo),
        toggle("oncePerTurn", words.fields.limit, words.fields.oncePerTurn),
        toggle("spells", words.fields.alsoOn, words.fields.spells),
        onHitsOf,
        perLevel(words.fields.perLevelDamage),
        others(),
      ],
    ] as const;
  };
  const inflict = () => {
    const what = block.do === "condition" && condition();
    if (block.to === "self") return [[what]] as const;
    const turnsInto = conditionOptions(data, actions.nameOf).filter(({ value }) => value !== block.condition);
    const becomes = block.do === "condition" && saves.length > 0 && select("becomes", words.fields.becomes, [{ value: "", label: words.fields.becomesNone }, ...turnsInto], words.fields.becomesInfo);
    const several = <PickSwitches key="saves" label={saves.length > 1 ? words.fields.backSave : words.fields.orSaves} info={words.fields.orSavesInfo} options={statOptions} picked={saves} dataKey={key("saves")} onChange={(next) => onChange(withSaves(block, next))} />;
    const one = select("save", words.fields.backSave, [{ value: "", label: words.fields.noSave }, ...statOptions], undefined, (next) => onChange(withSaves(block, next === "" ? [] : [next])));
    return [[what, saves.length > 1 ? several : one], [becomes, saves.length > 0 && dcStat(), saves.length === 1 && several, maxTargets()]] as const;
  };
  const less = () =>
    [
      doesOf(block) === "takes" ? [percent("takes", words.fields.takes, true)] : [dice(true), optionalStat(words.fields.healStat)],
      [
        doesOf(block) !== "takes" && perLevel(words.fields.perLevelOff),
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
        doesOf(block) !== "takes" && <SendsBackFields key="sendsBack" id={id} block={block} dataKey={key("sendsBack")} project={project} actions={actions} stats={stats} onChange={set("sendsBack")} />,
      ],
    ] as const;
  const dieOrNothing = () => (doesOf(block) === "dice" ? ([[dice()], [byLevel(block.dice ?? "1d6")]] as const) : ([[]] as const));
  /** By kind and moment: what always shows, and what waits under "More options". */
  const fields: Partial<Record<string, () => readonly [readonly ReactNode[], (readonly ReactNode[])?]>> = {
    "heal.use": heal,
    "heal.kill": heal,
    "heal.hit": () => [[percent("share", words.fields.share, true, words.fields.shareInfo)]],
    "damage.use": harm,
    "damage.turnEnd": harm,
    "damage.hit": hitDamage,
    "damage.miss": () => [[optionalStat(words.fields.healStat), dice(true)], [perLevel(words.fields.perLevelDamage), others()]],
    "condition.use": inflict,
    "condition.hit": inflict,
    "runAway.use": inflict,
    "runAway.hit": inflict,
    "mark.use": () => [[dice(table === "skills"), damageType(words.fields.damageTypeInfo)], [toggle("spells", words.fields.alsoOn, words.fields.spells)]],
    "hide.use": () => [
      [select("check", words.fields.check, checks.map((check) => ({ value: check, label: actions.nameOf(check, "checks") })))],
      [count("target", words.fields.hideTarget, 1, 30, false, words.fields.hideTargetInfo)],
    ],
    "armor.always": () => [
      [
        count("base", words.fields.baseArmor, 1, 30, false),
        block.base !== undefined && <PickSwitches key="stats" label={words.fields.armorStats} options={statOptions} picked={textsOf(block.stats)} dataKey={key("stats")} onChange={set("stats")} />,
      ],
      [count("ac", words.fields.moreArmor, 1, 20, false, words.fields.moreArmorInfo)],
    ],
    "armor.hurt": () => [
      [count("ac", words.fields.armor, 1, 20)],
      [
        <div key="stops" className="effect__wide">
          <span className="field__head">
            <span className="field__label">{words.fields.stops}</span>
            <InfoTip text={words.fields.stopsInfo} />
          </span>
          <SpellLinks spells={textsOf(block.stops)} dataKey={key("stops")} words={{ add: words.fields.addStopped, remove: words.fields.removeStopped }} project={project} actions={actions} onChange={(next) => set("stops")(next.length > 0 ? next : null)} />
        </div>,
      ],
    ],
    "lessDamage.hurt": less,
    "roll.use": dieOrNothing,
    "roll.hurt": dieOrNothing,
    "roll.always": () => {
      const does = doesOf(block);
      return [[does === "critFrom" && count("critFrom", words.fields.critFrom, 2, 20), does === "atLeast" && count("atLeast", words.fields.minimumRoll, 2, 20)]];
    },
    "moreAttacks.use": () => [
      [count("count", words.fields.attacks, 1, 5)],
      [
        <DiceField key="damage" label={words.fields.ownDamage} info={words.fields.ownDamageInfo} data-key={key("damage")} value={block.damage ?? ""} onCommit={(next) => onChange(withOwnDamage(block, next))} />,
        ...(block.damage === undefined ? [] : [damageType(undefined, WORDS.things.damageType.none), byLevel(block.damage)]),
      ],
    ],
    "moreAttacks.always": () => [[count("perAction", words.fields.attacks, 2, 5)]],
    "moreActions.use": () => [[doesOf(block) === "count" && count("count", words.fields.actions, 1, 5)]],
    "shapeshift.use": () => [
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
            <AutocompleteField label={words.fields.form} isLabelHidden data-key={key(`forms.${level}`)} value={value} options={optionsOf(choices.enemies, value, (enemy) => actions.nameOf(enemy, "enemies"))} onChange={pick} />
          )}
          onChange={set("forms")}
        />,
      ],
      [perLevel(words.fields.perLevelTemporary)],
    ],
    "summon.use": () => [
      [
        <div key="enemies" className="effect__saves">
          <CalledEnemies called={textsOf(block.enemies)} dataKey={key("enemies")} project={project} actions={actions} onChange={set("enemies")} />
        </div>,
      ],
    ],
  };
  const [first, rest = []] = fields[kindOf(block)]?.() ?? [[]];
  const main = first.filter(Boolean);
  const more = rest.filter(Boolean);
  const kind = words.kinds[block.do as EffectKind];
  const who = ruleOf(block)?.to ?? [];
  const does = (DOES as Readonly<Record<string, readonly string[]>>)[kindOf(block)] ?? [];
  const doesLabels: Readonly<Record<string, string>> = (words.does as Readonly<Record<string, Readonly<Record<string, string>>>>)[kindOf(block)] ?? {};

  const hasChoices = main.length > 0 || does.length > 1;

  return (
    <div className="effect__edit">
      {who.length > 1 && (
        <ChoiceField label={words.target} data-key={key("to")} value={block.to ?? who[0] ?? ""} options={who.map((one) => ({ value: one, label: words.targets[one as EffectTarget] }))} onChange={(to) => onChange(withTarget(block, to))} />
      )}
      {moments.length > 1 && (
        <ChoiceField
          label={words.fields.when}
          data-key={key("when")}
          value={moment}
          options={moments.map((one) => ({ value: one, label: words.moments[one] }))}
          onChange={(next) => onChange(withMoment(block, next as EffectMoment, choices, table))}
        />
      )}
      {does.length > 1 && (
        <ChoiceField label={words.fields.does} data-key={key("does")} value={doesOf(block) ?? ""} options={does.map((one) => ({ value: one, label: doesLabels[one] ?? one }))} onChange={(next) => onChange(withDoes(block, next))} />
      )}
      {main.length > 0 && <div className="attack__fields effect__fields">{main}</div>}
      {!hasChoices && kind && <p className="hint">{kind.info}</p>}
      {isMore && <div className="attack__fields effect__fields">{more}</div>}
      <div className="effect__end">
        {more.length > 0 && (
          <Button variant="text" size="sm" aria-expanded={isMore} onClick={() => setMore(!isMore)}>
            {isMore ? words.fewer : words.more}
          </Button>
        )}
        {hasChoices && kind && <InfoTip text={kind.info} />}
        <Button variant="text" size="sm" color="error" className="effect__remove" onClick={onRemove}>
          {words.removeBlock}
        </Button>
      </div>
    </div>
  );
}
