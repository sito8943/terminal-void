import { SCREEN_GROUPS, SCREEN_IDS } from "@terminal-void/look";
import { idsOf, obj, str, type Obj } from "../data";
import { suggestion, warning } from "../report";
import { conditionsIn } from "../game/conditions";
import { effectsIn } from "../game/utils";
import type { Problem } from "../types";
import { OPTION_ICONS } from "./constants";
import type { Subject } from "./types";

/** Portraits of races or classes: one for each gender, or one for all. Optional as a whole: only when some have one is another without it a mistake. */
function portraits(game: Obj, table: "races" | "classes", entries: Obj): { ids: string[]; missing: Problem[] } {
  const has = (id: string) => str(obj(entries[id]).src) !== undefined;
  const genders = idsOf(game.genders);
  const races = obj(game.races);
  const unplayable = (id: string) => obj(races[id]).playable === false;
  // A hero is never of a race no hero can be, nor of one with playable subraces (one of them is picked): those need no portrait.
  const picked = (id: string) => table !== "races" || (!unplayable(id) && !idsOf(races).some((sub) => str(obj(races[sub]).of) === id && !unplayable(sub)));
  const oneEach = idsOf(game[table]).flatMap((of) => genders.map((gender) => ({ of, id: `${of}_${gender}`, gender })));
  const wanted = genders.length > 0 ? oneEach : idsOf(game[table]).map((id) => ({ of: id, id, gender: undefined }));
  // A subrace without a portrait shows its race's.
  const parentOf = (of: string) => (table === "races" ? str(obj(races[of]).of) : undefined);
  const shown = (of: string, id: string, gender: string | undefined): boolean => {
    const parent = parentOf(of);
    return has(id) || has(of) || (parent !== undefined && ((gender !== undefined && has(`${parent}_${gender}`)) || has(parent)));
  };
  const without = Object.keys(entries).length === 0 ? [] : wanted.filter(({ of, id, gender }) => picked(of) && !shown(of, id, gender));
  return {
    ids: [...idsOf(game[table]), ...oneEach.map(({ id }) => id)],
    missing: without.map(({ id }) => warning(`pictures.${table}.${id}`, "Others have a portrait and this one doesn't. Add one.")),
  };
}

/** Enemies and areas without a picture, damage types without an element, and entries nothing uses. */
export function pictures({ game, look }: Subject): Problem[] {
  const all = obj(look.pictures);
  const elements = obj(look.damageElements);
  // Damage with no type looks like "force", so only the types that skills and spells deal need an element.
  const damaging = [...new Set(effectsIn(game).flatMap(({ b }) => (b.do === "damage" ? (str(b.damageType) ?? []) : [])))];
  const without = [
    ...(["enemies", "areas"] as const).flatMap((table) =>
      idsOf(game[table])
        .filter((id) => str(obj(obj(all[table])[id]).src) === undefined)
        .map((id) => warning(`pictures.${table}.${id}`, `It has no picture: the screen shows none. Put one in pictures/${table}/${id}.webp (or .png, .svg).`)),
    ),
    ...damaging.filter((id) => elements[id] === undefined).map((id) => warning(`damageElements.${id}`, `A skill or a spell deals this damage type but it has no element: it sounds and looks like "force". Add "fire", "cold", "force", "dark", "lightning" or "holy".`)),
  ];
  const races = portraits(game, "races", obj(all.races));
  const classes = portraits(game, "classes", obj(all.classes));
  const unknown = [
    { where: "pictures.enemies", entries: obj(all.enemies), ids: idsOf(game.enemies) },
    { where: "pictures.areas", entries: obj(all.areas), ids: idsOf(game.areas) },
    { where: "pictures.races", entries: obj(all.races), ids: races.ids },
    { where: "pictures.classes", entries: obj(all.classes), ids: classes.ids },
    // Not all items need one, so none is missing.
    { where: "pictures.items", entries: obj(all.items), ids: idsOf(game.items) },
    { where: "pictures.skills", entries: obj(all.skills), ids: idsOf(game.skills) },
    { where: "pictures.spells", entries: obj(all.spells), ids: idsOf(game.spells) },
    { where: "pictures.damageTypes", entries: obj(all.damageTypes), ids: idsOf(game.damageTypes) },
    { where: "pictures.enemyTypes", entries: obj(all.enemyTypes), ids: idsOf(game.enemyTypes) },
    { where: "pictures.conditions", entries: obj(all.conditions), ids: conditionsIn(game) },
    { where: "pictures.npcs", entries: obj(all.npcs), ids: idsOf(game.npcs) },
    { where: "pictures.scenarios", entries: obj(all.scenarios), ids: idsOf(game.scenarios) },
    { where: "pictures.screens", entries: obj(all.screens), ids: [...SCREEN_IDS, ...Object.keys(SCREEN_GROUPS)] },
    { where: "pictures.icons", entries: obj(all.icons), ids: Object.keys(OPTION_ICONS) },
    { where: "damageElements", entries: elements, ids: idsOf(game.damageTypes) },
  ].flatMap(({ where, entries, ids }) =>
    Object.keys(entries)
      .filter((id) => !ids.includes(id))
      .map((id) => warning(`${where}.${id}`, `The game has no such id, so it is never used. ${suggestion(id, ids)}`)),
  );
  return [...without, ...races.missing, ...classes.missing, ...unknown];
}
