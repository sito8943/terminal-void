import { AutocompleteField, FieldGroup, GameText, NumberField, SelectField, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { dealtTypesIn, conditionAt, rowAt, savesIn, usersOfCondition, type ConditionData, type ConditionEnd, type Edge } from "@/shared/lib";
import { DiceField } from "@/features/things/components/DiceField";
import type { PartProps } from "@/features/things/ThingsView/types";
import { optionsOf, partShown, saveName } from "@/features/things/ThingsView/utils";
import { DefenseLists } from "./DefenseLists";
import { UsedBy } from "./UsedBy";

const SWITCHES = ["skipsTurn", "noReactions", "cantAttack", "cantFlee", "meleeCrits"] as const;
const ENDS = ["ownTurn", "save", "damage", "attacked"] as const;
const LINES = ["gain", "resist", "stays", "end", "hurts"] as const;
/** What a select says, as the file has it: nothing is normal. */
const edgeOf = (value: string): Edge | null => (value === "advantage" || value === "disadvantage" ? value : null);
/** A condition only makes its creature resist. */
const ITS_DEFENSES = ["resists"] as const;
/** The most it adds to a hit, or takes away. */
const MOST_BONUS = 99;
/** A new damage each turn starts small. */
const FIRST_HURT = "1d4";

/** What a condition does: its effects, piece by piece; its own battle lines; and what uses it. */
export function ConditionForm({ part, ...props }: PartProps) {
  const shows = partShown(part);
  if (shows("overview") && part !== undefined) return <p className="hint">{WORDS.things.condition.about}</p>;
  return (
    <>
      {shows("effects") && <ConditionEffects {...props} />}
      {shows("lines") && <ConditionLines {...props} />}
      {shows("used") && <ConditionUsers {...props} />}
    </>
  );
}

function ConditionEffects({ id, project, actions }: PartProps) {
  const words = WORDS.things.condition;
  const { data } = project.editing;
  const condition = conditionAt(data, id);
  const set = (path: readonly string[], value: unknown, label: string) => void actions.set(id, path, value, label);
  const edges = [
    { value: "", label: words.none },
    { value: "advantage", label: words.advantage },
    { value: "disadvantage", label: words.disadvantage },
  ];
  const against = condition.attacksAgainst;
  const byRange = typeof against === "object";
  const ends = condition.ends ?? [];
  const turns = ends.find((end): end is { turns: number } => typeof end === "object")?.turns ?? null;
  const setEnds = (next: readonly ConditionEnd[]) => set(["ends"], next.length > 0 ? next : null, words.ends);
  const flagged = ends.filter((end): end is (typeof ENDS)[number] => typeof end === "string");
  const types = dealtTypesIn(data);
  return (
    <>
      <FieldGroup label={words.attacksAgainst} info={words.attacksAgainstInfo}>
        <Switch
          label={words.byRange}
          data-key="attacksAgainst"
          isOn={byRange}
          onChange={(next) => set(["attacksAgainst"], next ? { melee: "advantage", ranged: "disadvantage" } : null, words.attacksAgainst)}
        />
        <div className="numbers">
          {byRange ? (
            (["melee", "ranged"] as const).map((range) => (
              <SelectField key={range} label={words[range]} data-key={`attacksAgainst.${range}`} value={against[range] ?? ""} options={edges} onChange={(next) => set(["attacksAgainst", range], edgeOf(next), words.attacksAgainst)} />
            ))
          ) : (
            <SelectField label={words.anyRange} data-key="attacksAgainst" value={typeof against === "string" ? against : ""} options={edges} onChange={(next) => set(["attacksAgainst"], edgeOf(next), words.attacksAgainst)} />
          )}
          <SelectField label={words.ownAttacks} data-key="ownAttacks" value={condition.ownAttacks ?? ""} options={edges} onChange={(next) => set(["ownAttacks"], edgeOf(next), words.ownAttacks)} />
          <NumberField
            label={words.damageBonus}
            info={words.damageBonusInfo}
            data-key="damageBonus"
            value={condition.damageBonus ?? null}
            min={-MOST_BONUS}
            max={MOST_BONUS}
            isRequired={false}
            invalidText={WORDS.number(-MOST_BONUS, MOST_BONUS)}
            onCommit={(next) => set(["damageBonus"], next || null, words.damageBonus)}
          />
          <AutocompleteField
            label={words.attackStat}
            info={words.attackStatInfo}
            data-key="attackStat"
            value={condition.attackStat ?? ""}
            options={[{ value: "", label: words.noStat }, ...optionsOf(savesIn(data), condition.attackStat, (stat) => saveName(data, stat, actions.nameOf))]}
            onChange={(next) => set(["attackStat"], next || null, words.attackStat)}
          />
          <SelectField label={words.spellAttacks} info={words.spellAttacksInfo} data-key="spellAttacks" value={condition.spellAttacks ?? ""} options={edges} onChange={(next) => set(["spellAttacks"], edgeOf(next), words.spellAttacks)} />
          <NumberField
            label={words.spellDc}
            info={words.spellDcInfo}
            data-key="spellDc"
            value={condition.spellDc ?? null}
            min={-MOST_BONUS}
            max={MOST_BONUS}
            isRequired={false}
            invalidText={WORDS.number(-MOST_BONUS, MOST_BONUS)}
            onCommit={(next) => set(["spellDc"], next || null, words.spellDc)}
          />
        </div>
        <div>
          <Switch label={words.checks} data-key="checks" isOn={condition.checks === "disadvantage"} onChange={(next) => set(["checks"], next ? "disadvantage" : null, words.checks)} />
          <p className="hint">{words.checksHint}</p>
        </div>
      </FieldGroup>
      <FieldGroup label={words.saves} info={words.savesInfo}>
        <div className="numbers">
          {savesIn(data).map((save) => (
            <SelectField
              key={save}
              label={saveName(data, save, actions.nameOf)}
              data-key={`saves.${save}`}
              value={condition.saves?.[save] ?? ""}
              options={[...edges.filter(({ value }) => value !== "advantage"), { value: "fail", label: words.fail }]}
              onChange={(next) => set(["saves", save], next === "disadvantage" || next === "fail" ? next : null, words.saves)}
            />
          ))}
        </div>
      </FieldGroup>
      <FieldGroup label={words.switches}>
        <div className="switches">
          {SWITCHES.map((key) => (
            <div key={key}>
              <Switch label={words[key]} data-key={key} isOn={condition[key] === true} onChange={(next) => set([key], next || null, words[key])} />
              {key === "skipsTurn" && <p className="hint">{words.skipsTurnHint}</p>}
              {key === "cantAttack" && <p className="hint">{words.cantAttackHint}</p>}
            </div>
          ))}
        </div>
      </FieldGroup>
      {types.length > 0 && <DefenseLists id={id} project={project} actions={actions} table="conditions" kinds={ITS_DEFENSES} />}
      <HurtsFields condition={condition} types={types} nameOf={actions.nameOf} onSet={set} />
      <FieldGroup label={words.ends} info={words.endsInfo}>
        <div className="switches">
          {ENDS.map((end) => (
            <div key={end}>
              <Switch
                label={words[end]}
                data-key={`ends.${end}`}
                isOn={flagged.includes(end)}
                onChange={(next) => setEnds([...ends.filter((one) => one !== end), ...(next ? [end] : [])])}
              />
              {end === "save" && <p className="hint">{words.saveHint}</p>}
            </div>
          ))}
        </div>
        <NumberField
          label={words.turns}
          data-key="ends.turns"
          value={turns}
          min={1}
          max={99}
          isRequired={false}
          invalidText={WORDS.number(1, 99)}
          onCommit={(next) => setEnds([...ends.filter((one) => typeof one !== "object"), ...(next === null ? [] : [{ turns: next }])])}
        />
      </FieldGroup>
    </>
  );
}

interface HurtsProps {
  condition: ConditionData;
  types: readonly string[];
  nameOf: (id: string, table?: string) => string;
  onSet: (path: readonly string[], value: unknown, label: string) => void;
}

/** Damage at the start of each of its turns, with its dice and, in games that have them, its damage type. */
function HurtsFields({ condition, types, nameOf, onSet }: HurtsProps) {
  const words = WORDS.things.condition;
  const { hurts } = condition;
  return (
    <FieldGroup label={words.hurts}>
      <div>
        <Switch label={words.hurts} data-key="hurts" isOn={hurts !== undefined} onChange={(next) => onSet(["hurts"], next ? { dice: FIRST_HURT } : null, words.hurts)} />
        <p className="hint">{words.hurtsHint}</p>
      </div>
      {hurts && (
        <div className="numbers">
          <DiceField label={words.hurtsDice} data-key="hurts.dice" isRequired value={hurts.dice ?? ""} onCommit={(next) => next !== null && onSet(["hurts", "dice"], next, words.hurtsDice)} />
          {types.length > 0 && (
            <AutocompleteField
              label={words.hurtsType}
              data-key="hurts.damageType"
              value={hurts.damageType ?? ""}
              options={[{ value: "", label: WORDS.things.damageType.none }, ...types.map((type) => ({ value: type, label: nameOf(type, "damageTypes") }))]}
              onChange={(next) => onSet(["hurts", "damageType"], next || null, words.hurtsType)}
            />
          )}
        </div>
      )}
    </FieldGroup>
  );
}

/** Its own battle lines, each optional. */
function ConditionLines({ id, project }: PartProps) {
  const words = WORDS.things.condition;
  const { texts } = project.editing;
  return (
    <>
      <p className="hint">{words.linesAbout}</p>
      {LINES.map((line) => {
        const row = rowAt(texts, ["content", "conditions", id, line]);
        // A line nobody wrote yet still takes these blanks.
        const blanks = row.blanks.length > 0 ? row.blanks : line === "hurts" ? ["target", "damage"] : ["target"];
        return (
          <FieldGroup key={line} label={words.lines[line]}>
            <GameText row={{ ...row, blanks }} />
          </FieldGroup>
        );
      })}
    </>
  );
}

function ConditionUsers({ id, project, actions }: PartProps) {
  const words = WORDS.things.condition;
  const users = usersOfCondition(project.editing.data, id);
  const groups = [
    { label: words.enemies, table: "enemies", ids: users.enemies },
    { label: words.skills, table: "skills", ids: users.skills },
    { label: words.spells, table: "spells", ids: users.spells },
    { label: words.races, table: "races", ids: users.races },
  ] as const;
  return <UsedBy groups={groups} project={project} actions={actions} />;
}
