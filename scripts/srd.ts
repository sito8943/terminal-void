// Writes the SRD pack (packages/srd/src/pack) from 5e-database's 2024 data, read once into .cache/srd/<commit>/2024.
// `node scripts/run.mjs scripts/srd.ts`: downloads what the cache lacks, then prints what each table got and what was cut.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { CREATURE_TYPES, DAMAGE_GROUPS, damageTypeOf, enemyTypeOf, MONSTER_SKILLS, OTHER_ITEMS, statOf, weaponOf } from "../packages/srd/src/basics";
import { conditionOf } from "../packages/srd/src/conditions";
import { enemyOf } from "../packages/srd/src/monsters";
import { spellOf } from "../packages/srd/src/spells";
import { CLASS_SKILLS, classOf, raceOf, type SrdClass, type SrdSpecies } from "../packages/srd/src/heroes";
import type { AbilityScore, Condition, DamageType, Equipment, Monster, Spell } from "../packages/srd/src/source";
import type { Entry } from "../packages/srd/src/types";

const COMMIT = "a6212beb4b278917c2cff41c2b04c4ef4f3e0d6f";
const ROOT = resolve(import.meta.dirname, "..");
const CACHE = join(ROOT, ".cache", "srd", COMMIT, "2024");
const OUT = join(ROOT, "packages", "srd", "src", "pack");

async function read<T>(name: string): Promise<T[]> {
  const file = join(CACHE, `${name}.json`);
  if (!existsSync(file)) {
    mkdirSync(CACHE, { recursive: true });
    const response = await fetch(`https://raw.githubusercontent.com/5e-bits/5e-database/${COMMIT}/src/2024/en/5e-SRD-${name}.json`);
    if (!response.ok) throw new Error(`${name}: ${response.status} ${response.statusText}`);
    writeFileSync(file, await response.text());
  }
  return JSON.parse(readFileSync(file, "utf8")) as T[];
}

const byId = (entries: readonly Entry[]) => entries.toSorted((a, b) => a.id.localeCompare(b.id));

const monsters = await read<Monster>("Monsters");
const enemies = monsters.map(enemyOf);
const pack = {
  stats: (await read<AbilityScore>("Ability-Scores")).map(statOf),
  damageTypes: byId([...DAMAGE_GROUPS, ...(await read<DamageType>("Damage-Types")).map(damageTypeOf)]),
  enemyTypes: CREATURE_TYPES.map(enemyTypeOf),
  conditions: byId((await read<Condition>("Conditions")).flatMap((condition) => conditionOf(condition) ?? [])),
  items: [...byId((await read<Equipment>("Equipment")).flatMap((item) => weaponOf(item) ?? [])), ...OTHER_ITEMS],
  enemies: byId(enemies.flatMap((enemy) => enemy ?? [])),
  skills: byId([...MONSTER_SKILLS, ...CLASS_SKILLS]),
  spells: byId((await read<Spell>("Spells")).flatMap((spell) => spellOf(spell) ?? [])),
  classes: byId((await read<SrdClass>("Classes")).flatMap((cls) => classOf(cls) ?? [])),
  races: byId((await read<SrdSpecies>("Species")).flatMap((species) => raceOf(species) ?? [])),
};

mkdirSync(OUT, { recursive: true });
for (const [table, entries] of Object.entries(pack)) {
  writeFileSync(join(OUT, `${table}.json`), `${JSON.stringify(entries)}\n`);
  const cut = entries.filter(({ cut: left }) => left.length > 0).length;
  console.log(`${table}: ${entries.length}${cut > 0 ? ` (${cut} with something left out)` : ""}`);
}
const without = monsters.filter((_, i) => enemies[i] === undefined).map(({ name }) => name);
if (without.length > 0) console.log(`Not enemies (no attack to roll): ${without.join(", ")}`);
