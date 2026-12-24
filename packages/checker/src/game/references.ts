// Every id that points at a row of another table has to find it.

import type { TableName } from "@terminal-void/engine";
import { idsOf, list, obj, rowsOf, str, textsOf, type Obj } from "../data";
import { error, suggestion } from "../report";
import type { Problem } from "../types";
import { TABLES } from "./constants";
import type { OptionalTable, Reference } from "./types";
import { blocksOf, rewardsOf } from "./utils";

/** Places that name a row of the `to` table. */
const REFERENCES: readonly { to: TableName | OptionalTable; find: (game: Obj) => Reference[] }[] = [
  {
    to: "classes",
    find: (g) => [
      ...rowsOf(g.spells).map(([k, s]) => ({ where: `spells.${k}.class`, id: s.class })),
      ...rowsOf(g.skills).map(([k, s]) => ({ where: `skills.${k}.class`, id: s.class })),
      ...idsOf(g.starterWeapons).map((id) => ({ where: `starterWeapons.${id}`, id })),
      ...idsOf(g.legendaryWeapons).map((id) => ({ where: `legendaryWeapons.${id}`, id })),
      ...rowsOf(g.shopWeapons).map(([k, w]) => ({ where: `shopWeapons.${k}.class`, id: w.class })),
      ...rowsOf(g.checks).map(([k, c]) => ({ where: `checks.${k}.expert`, id: c.expert })),
    ],
  },
  // A game with races says which one older heroes get.
  { to: "races", find: (g) => (g.races === undefined && g.defaultRace === undefined ? [] : [{ where: "defaultRace", id: g.defaultRace }]) },
  { to: "genders", find: (g) => (g.genders === undefined && g.defaultGender === undefined ? [] : [{ where: "defaultGender", id: g.defaultGender }]) },
  {
    to: "weapons",
    find: (g) => [
      ...Object.entries(obj(g.starterWeapons)).map(([k, id]) => ({ where: `starterWeapons.${k}`, id })),
      ...Object.entries(obj(g.legendaryWeapons)).map(([k, id]) => ({ where: `legendaryWeapons.${k}`, id })),
      ...idsOf(g.shopWeapons).map((id) => ({ where: `shopWeapons.${id}`, id })),
      ...idsOf(g.starterWeaponValues).map((id) => ({ where: `starterWeaponValues.${id}`, id })),
    ],
  },
  {
    to: "items",
    find: (g) => [
      ...idsOf(g.shopItems).map((id) => ({ where: `shopItems.${id}`, id })),
      { where: "potionItem", id: g.potionItem },
      ...rowsOf(g.features).flatMap(([k, f]) => rewardsOf(f).filter((r) => r.do === "loot").map((r) => ({ where: `features.${k}.rewards`, id: r.item }))),
    ],
  },
  {
    to: "enemies",
    find: (g) => [
      ...rowsOf(g.areas).flatMap(([k, a]) => list(a.groups).flatMap((group, i) => textsOf(obj(group).enemies, `areas.${k}.groups[${i}].enemies`))),
      ...rowsOf(g.enemies).flatMap(([k, e]) => textsOf(obj(e.summons).enemies, `enemies.${k}.summons.enemies`)),
      ...rowsOf(g.rooms).flatMap(([k, r]) => (r.boss === undefined ? [] : [{ where: `rooms.${k}.boss`, id: r.boss }])),
      ...Object.entries(obj(g.titles)).map(([k, id]) => ({ where: `titles.${k}`, id })),
      ...Object.entries(obj(g.renamedEnemies)).map(([k, id]) => ({ where: `renamedEnemies.${k}`, id })),
    ],
  },
  { to: "areas", find: (g) => rowsOf(g.scenarios).map(([k, s]) => ({ where: `scenarios.${k}.area`, id: s.area })) },
  { to: "scenarios", find: (g) => rowsOf(g.rooms).map(([k, r]) => ({ where: `rooms.${k}.scenario`, id: r.scenario })) },
  {
    to: "rooms",
    find: (g) => [
      { where: "startRoom", id: g.startRoom },
      ...Object.entries(obj(g.renamedRooms)).map(([k, id]) => ({ where: `renamedRooms.${k}`, id })),
      ...rowsOf(g.rooms).flatMap(([k, r]) => textsOf(r.exits, `rooms.${k}.exits`)),
    ],
  },
  { to: "features", find: (g) => rowsOf(g.rooms).flatMap(([k, r]) => (r.feature === undefined ? [] : [{ where: `rooms.${k}.feature`, id: r.feature }])) },
  {
    to: "checks",
    find: (g) => [
      ...rowsOf(g.features).map(([k, f]) => ({ where: `features.${k}.check`, id: f.check })),
      ...rowsOf(g.skills).flatMap(([k, s]) => blocksOf(s).filter((b) => b.do === "conceal").map((b) => ({ where: `skills.${k}.effects`, id: b.check }))),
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
