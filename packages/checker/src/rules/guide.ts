// The rules written out, for a person or an AI that writes skills and spells by hand.

import { EFFECTS, type EffectForms, type EffectKind, type EffectRule } from "@terminal-void/engine";
import type { Obj } from "../data";
import { FORMS, MOVE_FIELDS } from "./constants";
import type { FieldRule, Fields, FieldType, GameIds, MoveTable } from "./types";
import { idsOfGame, whenOf } from "./utils";

/** How a value of each type is written. */
const WRITTEN: Readonly<Record<Extract<FieldType, string>, string>> = {
  dice: 'dice, like `"2d6"` or `"1d8+2"`',
  diceByLevel: 'by level, like `{ "5": "2d8" }`',
  whole: "a whole number, 0 or more",
  count: "a whole number, 1 or more",
  d20: "a whole number, from 2 to 20",
  share: "above 0, up to 1 (`0.5` is half)",
  flag: "`true`",
  uses: '`2`, or `{ "perLevel": 5 }`, or `{ "stat": "cha" }`',
  learners: 'like `{ "wizard": 1, "bard": 3 }`',
  effects: "a list of effects",
  stat: 'a stat, or `"main"` (the main one of the hero\'s class)',
  stats: 'a list of stats, like `["dex", "wis"]`',
  save: "a save",
  saves: 'a save, or a list like `["str", "dex"]`',
  condition: "a condition",
  damageType: "a damage type",
  damageTypes: 'a list of damage types or groups, like `["slashing"]`',
  extraDamage: 'like `[{ "damage": "1d6", "damageType": "fire", "against": ["undead"] }]`',
  sendsBack: 'like `{ "dice": "2d6", "stat": "dex", "save": "dex", "dcStat": "wis" }`, and `byLevel`, `spends`',
  check: "a check",
  spell: "a spell",
  spells: 'a list of spells, like `["magic_missile"]`',
  skill: "a skill",
  enemies: 'a list of enemies, like `["rat", "rat"]`',
  forms: 'by level, like `{ "2": "wolf" }`',
};

const TARGETS: readonly (readonly [string, string])[] = [
  ["self", "Its user"],
  ["ally", "Its user, or somebody on their side (only the hero, for now)"],
  ["enemy", "One enemy of its user; the player picks it"],
  ["enemies", "Every enemy of its user"],
  ["all", "Everyone in the battle, its user too"],
];

const MOMENTS: readonly (readonly [string, string])[] = [
  ["use", "The skill or the spell is used"],
  ["always", "All the time"],
  ["hit", "An attack of its user hits; for `heal`, `condition` and `runAway`, the `damage` of the same skill or spell lands"],
  ["miss", "An attack of its user misses"],
  ["hurt", "An enemy hits its user"],
  ["kill", "An enemy falls"],
  ["turnEnd", "The end of each enemy's turn, while the hero keeps the spell up"],
];

const PARTS: readonly (readonly [string, keyof GameIds])[] = [
  ["Classes", "classes"], ["Stats", "stats"], ["Saves", "saves"], ["Damage types", "damageTypes"], ["Conditions", "conditions"],
  ["Checks", "checks"], ["Enemy types", "enemyTypes"], ["Enemies", "enemies"], ["Skills", "skills"], ["Spells", "spells"],
];

const code = (words: readonly string[], join = ", "): string => words.map((word) => `\`${word}\``).join(join);
/** JSON on one line, with spaces, as the games' files have it. */
function json(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(json).join(", ")}]`;
  if (typeof value !== "object" || value === null) return JSON.stringify(value);
  return `{ ${Object.entries(value).map(([key, inner]) => `${JSON.stringify(key)}: ${json(inner)}`).join(", ")} }`;
}
const written = (type: FieldType): string => (typeof type === "object" ? type.oneOf.map((value) => `\`${JSON.stringify(value)}\``).join(" or ") : WRITTEN[type]);
const table = (heads: readonly string[], rows: readonly (readonly string[])[]): string[] => [`| ${heads.join(" | ")} |`, `|${heads.map(() => "---|").join("")}`, ...rows.map((row) => `| ${row.join(" | ")} |`)];

function limits({ needs, not, to }: FieldRule): string {
  return [
    needs && `Needs ${code(needs)}.`,
    not && `Not with ${code(not, " or ")}.`,
    to && `Only with \`to\`: ${to.map((one) => `\`"${one}"\``).join(" or ")}.`,
  ].filter((said) => said !== undefined).map((said) => ` ${said}`).join("");
}

function fieldsTable({ fields, needed = [], any = [], one = [] }: Fields): string[] {
  const rows = Object.entries(fields).flatMap(([name, rule]) => (rule === null ? [] : [[`\`${name}\`${needed.includes(name) ? " (always)" : ""}`, written(rule.type), `${rule.about}.${limits(rule)}`]]));
  if (rows.length === 0) return [];
  const asks = [...(any.length > 0 ? [`At least one of ${code(any)}.`] : []), ...(one.length > 0 ? [`Exactly one of ${code(one)}.`] : [])];
  return ["", ...table(["Field", "Value", "What it does"], rows), ...(asks.length > 0 ? ["", asks.join(" ")] : [])];
}

/** Who can have a form, when not everybody can. */
function owners({ only, enemies }: EffectRule, enemiesOnly = false): string {
  const said = [only && `only in ${only}s`, enemiesOnly ? "only for enemies" : !enemies && "only for heroes"].filter(Boolean);
  return said.length > 0 ? ` (${said.join(", ")})` : "";
}

function kindText(kind: EffectKind): string[] {
  const forms = (Object.keys(FORMS) as (keyof EffectForms)[]).filter((form) => whenOf(form).kind === kind);
  return ["", `### \`${kind}\``, ...forms.flatMap((form) => {
    const { when, isUsual } = whenOf(form);
    const rule = (EFFECTS[kind] as Record<string, EffectRule>)[when]!;
    const { about, example, enemiesOnly } = FORMS[form];
    return [
      "",
      `**\`"when": "${when}"\`**${isUsual ? ", or without `when`" : ""}${owners(rule, enemiesOnly)}. ${about}`,
      `For (\`to\`): ${rule.to.map((one, i) => `\`"${one}"\`${i === 0 && rule.to.length > 1 ? " (without it)" : ""}`).join(", ")}.`,
      ...fieldsTable(FORMS[form]),
      "",
      "```json",
      json(example),
      "```",
    ];
  })];
}

const moveText = (moves: MoveTable, title: string, example: string): string[] => ["", `## ${title}`, "", `In \`data/${moves}.json\`, by id.`, ...fieldsTable(MOVE_FIELDS[moves]), "", "```json", example, "```"];

function idsText(game: Obj): string[] {
  const ids = idsOfGame(game);
  return ["", "## The ids of this game", "", "Use only these. For another one, add its row first, in its own file.", "", ...PARTS.flatMap(([title, part]) => (ids[part].length > 0 ? [`- ${title}: ${code(ids[part])}`] : []))];
}

/** All the rules, in Markdown. `game`: its data, to say the ids there are. */
export function moveGuide(game?: Obj): string {
  return [
    "# How to write skills and spells",
    "",
    "A skill or a spell is what it costs and a list of `effects`. Each effect says **what** it does (`do`), **when** (`when`) and **who** it is",
    "for (`to`). Only what is written here exists: another field, value or id is a mistake, and nothing reads free text.",
    "",
    "Steps: write the row, write its `name` and `description` in each file of `texts/` (`content.skills.<id>` or `content.spells.<id>`), and check",
    "the game. The checker says what is wrong, where, and how to fix it.",
    ...moveText("skills", "Skills", '"second_wind": { "classes": { "fighter": 1 }, "cost": "bonus", "uses": 2, "effects": [{ "do": "heal", "dice": "1d10", "perLevel": 1 }] }'),
    ...moveText("spells", "Spells", '"fireball": { "classes": { "wizard": 5 }, "cost": 5, "effects": [{ "do": "damage", "to": "enemies", "dice": "8d6", "damageType": "fire", "save": "dex" }] }'),
    "",
    "## Who an effect is for: `to`",
    "",
    ...table(["`to`", "Who"], TARGETS.map(([name, who]) => [`\`${name}\``, who])),
    "",
    "With effects for `ally` and others for `enemy`, the player picks anyone, and only what is for the one they picked happens.",
    "",
    "## When it happens: `when`",
    "",
    ...table(["`when`", "The moment"], MOMENTS.map(([name, moment]) => [`\`${name}\``, moment])),
    "",
    "All but `use` work by themselves. The effects of `use` happen in order, and one doesn't wait for another: if an enemy saves from the",
    "damage, the hero still gets the healing. Only the ones with `hit` depend on the damage. An effect of a `reaction` spell that answers a hit is",
    "one of `use` too, for the enemy that hurt the hero.",
    "",
    "The hero has one reaction until their next turn, for skills and spells together, and it goes off by itself.",
    "",
    "## Enemies",
    "",
    "An enemy has the skills and the spells it lists, in `skills` and `spells` of its row in `data/enemies.json`. `cost`, `uses`, `below`, `stat`",
    "and `dcStat` work the same for it, with its own stats. For an enemy, `enemy` and `enemies` are the hero. It can't have what says \"only for",
    "heroes\", nor reactions.",
    "",
    "## What it does: `do`",
    ...(Object.keys(EFFECTS) as EffectKind[]).flatMap(kindText),
    ...(game ? idsText(game) : []),
    "",
  ].join("\n");
}
