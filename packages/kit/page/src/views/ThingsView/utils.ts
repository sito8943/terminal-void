import { WORDS } from "../../lang";
import { blockersOf, calledBy, dropsOf, hasSpells, inGame, itemsOf, ITEM_TYPES, idsOf, problemsAt, tableOf, thingAt, type Problem, type Project, type ThingTable } from "../../lib";

type NameOf = (id: string, table?: string) => string;

export const rowOf = ({ editing }: Project, table: ThingTable, id: string): Readonly<Record<string, unknown>> => tableOf(tableOf(editing.data[table])[id]);

/** Its own problems, and those of what the game says about it elsewhere. Those of its texts are next to each text. */
export function problemsOfThing({ problems }: Project, table: ThingTable, id: string): Problem[] {
  const places: Record<ThingTable, readonly string[]> = {
    enemies: [`pictures.enemies.${id}`],
    enemySkills: [],
    items: [`pictures.items.${id}`, `shopItems.${id}`, `sellValues.${id}`],
    classes: [`pictures.classes.${id}`, `starterWeapons.${id}`],
  };
  return [`${table}.${id}`, ...places[table]].flatMap((where) => problemsAt(problems, where));
}

const isText = (value: unknown): value is string => typeof value === "string" && value !== "";
const plus = (bonus: number | undefined): string => (bonus ? ` ${bonus > 0 ? "+" : "−"} ${Math.abs(bonus)}` : "");

/** The first things to know of one, for its card. */
export function factsOf({ editing: { data } }: Project, table: ThingTable, id: string, nameOf: NameOf): string[] {
  const words = WORDS.things.facts;
  const priced = (price: unknown) => typeof price === "number" && words.price(price);
  const facts: Record<ThingTable, () => unknown[]> = {
    enemies: () => {
      const { hp, ac, attack } = thingAt(data, "enemies", id);
      const drops = [...new Set(dropsOf(data, id).map(({ item }) => nameOf(item, "items")))].join(", ");
      return [words.enemy(hp, ac), attack?.damage && words.damage(attack.damage, attack.count ?? 1), drops && words.drops(drops)];
    },
    enemySkills: () => {
      const { cost } = thingAt(data, "enemySkills", id);
      const called = [...Map.groupBy(calledBy(data, id), (enemy) => enemy)].map(([enemy, all]) => (all.length > 1 ? `${all.length} × ${nameOf(enemy, "enemies")}` : nameOf(enemy, "enemies")));
      return [cost && WORDS.things.skill.costs[cost], called.length > 0 && words.calls(called.join(", "))];
    },
    items: () => {
      const { damage, bonus, class: user, effect: { hp, mp } = {} } = thingAt(data, "items", id);
      return [damage && words.damage(damage + plus(bonus), 1), user && nameOf(user, "classes"), hp && words.heals(hp, "HP"), mp && words.heals(mp, "MP"), priced(inGame(data, "shopItems", id))];
    },
    classes: () => {
      const { hitDie } = thingAt(data, "classes", id);
      const weapon = inGame(data, "starterWeapons", id);
      return [hitDie !== undefined && words.hitDie(hitDie), isText(weapon) && nameOf(weapon, "items")];
    },
  };
  return facts[table]().filter(isText);
}

/** Items go together with those of their type; the other tables are one group with no title. */
export function groupsOf({ editing: { data } }: Project, table: ThingTable): { title?: string; ids: readonly string[] }[] {
  const all = idsOf(data[table]);
  if (table !== "items") return [{ ids: all }];
  const typed = ITEM_TYPES.map((type) => ({ title: WORDS.things.types[type], ids: itemsOf(data, type) }));
  const known = new Set(typed.flatMap(({ ids }) => ids));
  return [...typed, { title: WORDS.things.types.other, ids: all.filter((id) => !known.has(id)) }];
}

/** What makes one different from the rest. */
export function badgesOf(project: Project, table: ThingTable, id: string): string[] {
  const has = { boss: rowOf(project, table, id).boss === true, spells: table === "classes" && hasSpells(project.editing.data, id) };
  return (["boss", "spells"] as const).filter((badge) => has[badge]).map((badge) => WORDS.things.badges[badge]);
}

const BLOCKER_TABLES = { starts: "classes", carried: "items", found: "features", last: "classes", spells: "spells", skills: "skills", checks: "checks" };

/** Why it can't be deleted, in sentences. */
export const whyNotDelete = ({ editing: { data } }: Project, table: ThingTable, id: string, nameOf: NameOf): string[] =>
  blockersOf(data, table, id).map(({ why, ids }) => WORDS.things.blocked[why](ids.map((one) => nameOf(one, BLOCKER_TABLES[why])).join(", ")));

/** Something the file says and the game doesn't have stays in the list, or it would look like another one. */
export const optionsOf = (ids: readonly string[], own: unknown, nameOf: (id: string) => string) =>
  (!isText(own) || ids.includes(own) ? ids : [own, ...ids]).map((value) => ({ value, label: nameOf(value) }));
