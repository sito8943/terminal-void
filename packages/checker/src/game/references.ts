// Every id that points at a row of another table has to find it.

import type { TableName } from "@terminal-void/engine";
import { idsOf, list, obj, rowsOf, str, textsOf, type Obj } from "../data";
import { error, suggestion } from "../report";
import type { Problem } from "../types";
import { DEFENSES, TABLES } from "./constants";
import type { OptionalTable, Reference } from "./types";
import { attacksOf, extraPartsOf } from "./attacks";
import { blocksOf, blockTypesOf, defenseIds, dropsOf, formsOf, givesOf, learnersOf, mechanicsOf, rewardsOf } from "./utils";

/** Places that name a row of the `to` table. */
const REFERENCES: readonly { to: TableName | OptionalTable; find: (game: Obj) => Reference[] }[] = [
  {
    to: "classes",
    find: (g) => [
      ...(["spells", "skills"] as const).flatMap((table) => rowsOf(g[table]).flatMap(([k, s]) => learnersOf(s).map(([id]) => ({ where: `${table}.${k}.classes.${id}`, id })))),
      ...idsOf(g.starterWeapons).map((id) => ({ where: `starterWeapons.${id}`, id })),
      ...rowsOf(g.items).flatMap(([k, i]) => (i.class === undefined ? [] : [{ where: `items.${k}.class`, id: i.class }])),
      ...rowsOf(g.checks).flatMap(([k, c]) => (c.expert === undefined ? [] : [{ where: `checks.${k}.expert`, id: c.expert }])),
      ...rowsOf(g.npcs).flatMap(([k, n]) => (n.class === undefined ? [] : [{ where: `npcs.${k}.class`, id: n.class }])),
    ],
  },
  // A game with races says which one older heroes get.
  { to: "races", find: (g) => (g.races === undefined && g.defaultRace === undefined ? [] : [{ where: "defaultRace", id: g.defaultRace }]) },
  // A subrace names its race.
  { to: "races", find: (g) => rowsOf(g.races).flatMap(([k, r]) => (r.of === undefined ? [] : [{ where: `races.${k}.of`, id: r.of }])) },
  { to: "races", find: (g) => rowsOf(g.npcs).flatMap(([k, n]) => (n.race === undefined ? [] : [{ where: `npcs.${k}.race`, id: n.race }])) },
  { to: "genders", find: (g) => rowsOf(g.npcs).flatMap(([k, n]) => (n.gender === undefined ? [] : [{ where: `npcs.${k}.gender`, id: n.gender }])) },
  { to: "genders", find: (g) => (g.genders === undefined && g.defaultGender === undefined ? [] : [{ where: "defaultGender", id: g.defaultGender }]) },
  {
    to: "items",
    find: (g) => [
      ...Object.entries(obj(g.starterWeapons)).map(([k, id]) => ({ where: `starterWeapons.${k}`, id })),
      ...idsOf(g.sellValues).map((id) => ({ where: `sellValues.${id}`, id })),
      ...rowsOf(g.enemies).flatMap(([k, e]) => dropsOf(e).map((drop, i) => ({ where: `enemies.${k}.drops[${i}].item`, id: drop.item }))),
      ...idsOf(g.shopItems).map((id) => ({ where: `shopItems.${id}`, id })),
      ...(g.potionItem === undefined ? [] : [{ where: "potionItem", id: g.potionItem }]),
      ...(["classes", "races"] as const).flatMap((table) => rowsOf(g[table]).flatMap(([k, row]) => Object.keys(obj(row.startingItems)).map((id) => ({ where: `${table}.${k}.startingItems.${id}`, id })))),
      ...rowsOf(g.features).flatMap(([k, f]) => rewardsOf(f).filter((r) => r.do === "loot").map((r) => ({ where: `features.${k}.rewards`, id: r.item }))),
      ...rowsOf(g.npcs).flatMap(([k, n]) => givesOf(n).filter((r) => r.do === "loot").map((r) => ({ where: `npcs.${k}.gives`, id: r.item }))),
      ...rowsOf(g.npcs).flatMap(([k, n]) => list(n.shop).flatMap((id, i) => (typeof id === "string" ? [{ where: `npcs.${k}.shop[${i}]`, id }] : []))),
    ],
  },
  {
    to: "enemies",
    find: (g) => [
      ...rowsOf(g.areas).flatMap(([k, a]) => list(a.groups).flatMap((group, i) => textsOf(obj(group).enemies, `areas.${k}.groups[${i}].enemies`))),
      ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).flatMap((b, i) => (b.do === "summon" ? textsOf(b.enemies, `skills.${k}.effects[${i}].enemies`) : []))),
      ...rowsOf(g.spells).flatMap(([k, s]) => textsOf(s.summon, `spells.${k}.summon`)),
      ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).flatMap((b, i) => (b.do === "shapeshift" ? formsOf(b).map(([level, id]) => ({ where: `skills.${k}.effects[${i}].forms.${level}`, id })) : []))),
      ...rowsOf(g.rooms).flatMap(([k, r]) => (r.boss === undefined ? [] : [{ where: `rooms.${k}.boss`, id: r.boss }])),
      ...Object.entries(obj(g.titles)).map(([k, id]) => ({ where: `titles.${k}`, id })),
      ...Object.entries(obj(g.renamedEnemies)).map(([k, id]) => ({ where: `renamedEnemies.${k}`, id })),
    ],
  },
  {
    to: "damageTypes",
    find: (g) => [
      ...rowsOf(g.damageTypes).flatMap(([k, t]) => (t.of === undefined ? [] : [{ where: `damageTypes.${k}.of`, id: t.of }])),
      ...rowsOf(g.items).flatMap(([k, i]) => (i.damageType === undefined ? [] : [{ where: `items.${k}.damageType`, id: i.damageType }])),
      ...rowsOf(g.spells).flatMap(([k, s]) => (s.damageType === undefined ? [] : [{ where: `spells.${k}.damageType`, id: s.damageType }])),
      ...blockTypesOf(g),
      ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).flatMap((b, i) => (b.do === "reduceHit" ? textsOf(b.types, `skills.${k}.effects[${i}].types`) : []))),
      ...attacksOf(g).flatMap(({ where, attack }) => (attack.damageType === undefined ? [] : [{ where: `${where}.damageType`, id: attack.damageType }])),
      ...extraPartsOf(g).flatMap(({ where, part }) => (part.damageType === undefined ? [] : [{ where: `${where}.damageType`, id: part.damageType }])),
      ...rowsOf(g.enemies).flatMap(([k, e]) => [...DEFENSES.flatMap((name) => defenseIds(e[name], `enemies.${k}.${name}`)), ...textsOf(e.stoppedBy, `enemies.${k}.stoppedBy`)]),
      ...rowsOf(g.conditions).flatMap(([k, c]) => defenseIds(c.resists, `conditions.${k}.resists`)),
      ...rowsOf(g.races).flatMap(([k, r]) => DEFENSES.flatMap((name) => defenseIds(r[name], `races.${k}.${name}`))),
      ...rowsOf(g.enemyTypes).flatMap(([k, t]) => DEFENSES.flatMap((name) => defenseIds(t[name], `enemyTypes.${k}.${name}`))),
    ],
  },
  {
    to: "stats",
    // Without the table, enemies' scores are only numbers for their saves.
    find: (g) =>
      idsOf(g.stats).length === 0
        ? []
        : [
            ...(["classes", "races", "enemies"] as const).flatMap((table) => rowsOf(g[table]).flatMap(([k, row]) => Object.keys(obj(row.stats)).map((id) => ({ where: `${table}.${k}.stats.${id}`, id })))),
            ...rowsOf(g.classes).flatMap(([k, c]) => (c.mainStat === undefined ? [] : [{ where: `classes.${k}.mainStat`, id: c.mainStat }])),
            ...Object.entries(obj(obj(g.rules).statFor)).map(([role, id]) => ({ where: `rules.statFor.${role}`, id })),
            ...rowsOf(g.checks).flatMap(([k, c]) => (c.stat === undefined ? [] : [{ where: `checks.${k}.stat`, id: c.stat }])),
            ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).flatMap((b, i) => ["stat", "dcStat"].flatMap((name) => (typeof b[name] === "string" ? [{ where: `skills.${k}.effects[${i}].${name}`, id: b[name] }] : [])))),
            ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).flatMap((b, i) => (b.do === "unarmored" ? textsOf(b.stats, `skills.${k}.effects[${i}].stats`) : []))),
            ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).flatMap((b, i) => ["stat", "dcStat"].flatMap((name) => (typeof obj(b.sendsBack)[name] === "string" ? [{ where: `skills.${k}.effects[${i}].sendsBack.${name}`, id: obj(b.sendsBack)[name] }] : [])))),
            ...rowsOf(g.skills).flatMap(([k, s]) => (typeof obj(s.uses).stat === "string" ? [{ where: `skills.${k}.uses.stat`, id: obj(s.uses).stat }] : [])),
            ...rowsOf(g.conditions).flatMap(([k, c]) => (typeof c.attackStat === "string" ? [{ where: `conditions.${k}.attackStat`, id: c.attackStat }] : [])),
          ],
  },
  {
    to: "enemyTypes",
    find: (g) => [
      ...rowsOf(g.enemies).flatMap(([k, e]) => (e.type === undefined ? [] : [{ where: `enemies.${k}.type`, id: e.type }])),
      ...extraPartsOf(g).flatMap(({ where, part }) => textsOf(part.against, `${where}.against`)),
    ],
  },
  {
    to: "skills",
    find: (g) => [
      ...rowsOf(g.enemies).flatMap(([k, e]) => [...textsOf(e.skills, `enemies.${k}.skills`), ...mechanicsOf(e).flatMap(([i, m]) => (m.use === undefined ? [] : [{ where: `enemies.${k}.mechanics[${i}].use`, id: m.use }]))]),
      ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).flatMap((b, i) => (obj(b.sendsBack).spends === undefined ? [] : [{ where: `skills.${k}.effects[${i}].sendsBack.spends`, id: obj(b.sendsBack).spends }]))),
      ...rowsOf(g.skills).flatMap(([k, s]) => (s.sharesUses === undefined ? [] : [{ where: `skills.${k}.sharesUses`, id: s.sharesUses }])),
    ],
  },
  {
    to: "spells",
    find: (g) => [
      ...rowsOf(g.enemies).flatMap(([k, e]) => [...textsOf(e.spells, `enemies.${k}.spells`), ...mechanicsOf(e).flatMap(([i, m]) => (m.cast === undefined ? [] : [{ where: `enemies.${k}.mechanics[${i}].cast`, id: m.cast }]))]),
      ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).flatMap((b, i) => (b.do === "spellBonus" ? [{ where: `skills.${k}.effects[${i}].spell`, id: b.spell }] : []))),
    ],
  },
  { to: "areas", find: (g) => rowsOf(g.scenarios).map(([k, s]) => ({ where: `scenarios.${k}.area`, id: s.area })) },
  {
    to: "scenarios",
    find: (g) => [
      ...rowsOf(g.rooms).map(([k, r]) => ({ where: `rooms.${k}.scenario`, id: r.scenario })),
      ...rowsOf(g.enemies).flatMap(([k, e]) => textsOf(e.scenarios, `enemies.${k}.scenarios`)),
      ...rowsOf(g.areas).flatMap(([k, a]) => list(a.groups).flatMap((group, i) => textsOf(obj(group).scenarios, `areas.${k}.groups[${i}].scenarios`))),
    ],
  },
  {
    to: "rooms",
    find: (g) => [
      { where: "startRoom", id: g.startRoom },
      ...Object.entries(obj(g.renamedRooms)).map(([k, id]) => ({ where: `renamedRooms.${k}`, id })),
      ...rowsOf(g.rooms).flatMap(([k, r]) => textsOf(r.exits, `rooms.${k}.exits`)),
      ...rowsOf(g.npcs).map(([k, n]) => ({ where: `npcs.${k}.room`, id: n.room })),
      ...rowsOf(g.areas).flatMap(([k, a]) => list(a.groups).flatMap((group, i) => textsOf(obj(group).rooms, `areas.${k}.groups[${i}].rooms`))),
    ],
  },
  { to: "features", find: (g) => rowsOf(g.rooms).flatMap(([k, r]) => (r.feature === undefined ? [] : [{ where: `rooms.${k}.feature`, id: r.feature }])) },
  {
    to: "checks",
    find: (g) => [
      ...rowsOf(g.features).map(([k, f]) => ({ where: `features.${k}.check`, id: f.check })),
      ...rowsOf(g.features).flatMap(([k, f]) => textsOf(f.orChecks, `features.${k}.orChecks`)),
      ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).filter((b) => b.do === "conceal").map((b) => ({ where: `skills.${k}.effects`, id: b.check }))),
      ...rowsOf(g.checks).flatMap(([k, c]) => (c.opposedBy === undefined ? [] : [{ where: `checks.${k}.opposedBy`, id: c.opposedBy }])),
      ...rowsOf(g.enemies).flatMap(([k, e]) => Object.keys(obj(e.checks)).map((id) => ({ where: `enemies.${k}.checks.${id}`, id }))),
    ],
  },
];

export const references = (game: Obj): Problem[] =>
  REFERENCES.flatMap(({ to, find }) => {
    const ids = idsOf(game[to]);
    const { noun } = TABLES[to];
    return find(game).flatMap(({ where, id }) => {
      const name = str(id);
      if (name === undefined) return [error(where, `This needs the id of a ${noun}. ${suggestion("", ids)}`)];
      return ids.includes(name) ? [] : [error(where, `There is no ${noun} "${name}". ${suggestion(name, ids)}`)];
    });
  });
