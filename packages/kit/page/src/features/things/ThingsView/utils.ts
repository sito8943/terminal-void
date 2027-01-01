import { WORDS } from "@/lang";
import { MAIN_STAT } from "@terminal-void/engine";
import { BUILT_IN_WORDS, kindOf, blockersOf, challengeOf, conditionAt, conditionsIn, type ConditionData, enemyGroupsOf, roomsIn, scenariosIn, calledBy, castersOf, dropsOf, enemiesOfType, enemiesWith, hasSpells, inGame, isDefault, isPlayable, raceAbove, subracesIn, savesOf, spellsOf, usersOfDamage, groupOf, typesInGroup, itemsOf, ITEM_TYPES, idsOf, learnersOf, giverOf, objectivesOf, questsOf, problemsAt, scoresOf, partIn, shortIn, signed, tableOf, thingAt, percentOf, type BlockData, type GameTables, type Problem, type Project, type ThingTable } from "@/shared/lib";
import type { Portrait, ThingShape } from "./types";

type NameOf = (id: string, table?: string) => string;

export const rowOf = ({ editing }: Project, table: ThingTable, id: string): Readonly<Record<string, unknown>> => tableOf(tableOf(editing.data[table])[id]);

/** Its own problems, and those of what the game says about it elsewhere. Those of its texts are next to each text. */
export function problemsOfThing({ problems }: Project, table: ThingTable, id: string): Problem[] {
  const places: Record<ThingTable, readonly string[]> = {
    areas: [`pictures.areas.${id}`],
    scenarios: [`pictures.scenarios.${id}`],
    npcs: [`pictures.npcs.${id}`],
    quests: [],
    enemies: [`pictures.enemies.${id}`],
    skills: [`pictures.skills.${id}`],
    spells: [`pictures.spells.${id}`],
    items: [`pictures.items.${id}`, `shopItems.${id}`, `sellValues.${id}`],
    classes: [`pictures.classes.${id}`, `starterWeapons.${id}`],
    races: [`pictures.races.${id}`, "defaultRace"],
    genders: ["defaultGender"],
    stats: [],
    checks: [],
    damageTypes: [`pictures.damageTypes.${id}`],
    enemyTypes: [`pictures.enemyTypes.${id}`],
    conditions: [`pictures.conditions.${id}`],
  };
  return [`${table}.${id}`, ...places[table]].flatMap((where) => problemsAt(problems, where));
}

/** A condition's name: the game's, or the studio's for a built-in one the game doesn't have in its table. */
export const conditionLabel = (data: GameTables, id: string, nameOf: NameOf): string => (idsOf(data.conditions).includes(id) ? nameOf(id, "conditions") : (BUILT_IN_WORDS[id]?.name ?? id));

/** The game's conditions, for a select. */
export const conditionOptions = (data: GameTables, nameOf: NameOf) => conditionsIn(data).map((id) => ({ value: id, label: conditionLabel(data, id, nameOf) }));

/** What a condition does, in short: the pieces it has on. */
function conditionFacts(condition: ConditionData): string[] {
  const words = WORDS.things.condition;
  const edges = [condition.attacksAgainst !== undefined && words.attacksAgainst, condition.ownAttacks !== undefined && words.ownAttacks, condition.damageBonus !== undefined && words.damageBonus, condition.attackStat !== undefined && words.attackStat, condition.spellAttacks !== undefined && words.spellAttacks, condition.spellDc !== undefined && words.spellDc, condition.resists !== undefined && WORDS.things.defenses.resists];
  const switches = (["skipsTurn", "cantAttack", "cantFlee", "meleeCrits"] as const).map((key) => condition[key] === true && words[key]);
  const hurts = condition.hurts?.dice !== undefined && WORDS.things.facts.hurtsEach(condition.hurts.dice);
  return [...edges, ...switches, hurts].filter((one): one is string => typeof one === "string");
}

const RACE_STATS = ["hpPerLevel", "mpPerLevel", "initiative", "armor", "attackBonus", "spellSaves"] as const;
const isText = (value: unknown): value is string => typeof value === "string" && value !== "";
const plus = (bonus: number | undefined): string => (bonus ? ` ${bonus > 0 ? "+" : "−"} ${Math.abs(bonus)}` : "");

/** Names in a line, with how many if one is there more than once: "2 × Goblin, Orc". */
export const countedNames = (ids: readonly string[], nameOf: (id: string) => string): string =>
  [...Map.groupBy(ids, (id) => id)].map(([id, all]) => (all.length > 1 ? `${all.length} × ${nameOf(id)}` : nameOf(id))).join(", ");

/** The first things to know of one, for its card. */
export function factsOf({ editing: { data, texts, lang } }: Project, table: ThingTable, id: string, nameOf: NameOf): string[] {
  const words = WORDS.things.facts;
  const priced = (price: unknown) => typeof price === "number" && words.price(price);
  const names = (ids: readonly string[], from: string) => ids.map((one) => nameOf(one, from)).join(", ");
  const facts: Record<ThingTable, () => unknown[]> = {
    areas: () => {
      const { levels } = thingAt(data, "areas", id);
      const scenarios = names(scenariosIn(data, id), "scenarios");
      return [levels && words.levels(...levels), words.groups(enemyGroupsOf(data, id).length), scenarios && words.scenarios(scenarios)];
    },
    scenarios: () => [words.rooms(names(roomsIn(data, id), "rooms"))],
    npcs: () => {
      const { room } = thingAt(data, "npcs", id);
      const quests = names(questsOf(data, id), "quests");
      return [typeof room === "string" && words.standsIn(nameOf(room, "rooms")), quests && words.gives(quests)];
    },
    quests: () => {
      const giver = giverOf(data, id);
      return [giver === undefined ? words.noGiver : words.givenBy(nameOf(giver, "npcs")), words.objectives(objectivesOf(data, id).length), thingAt(data, "quests", id).deliver === true && words.handedIn];
    },
    enemies: () => {
      const { hp, ac, attack, type, xpReward } = thingAt(data, "enemies", id);
      const cr = challengeOf(xpReward);
      const spells = spellsOf(data, id).length;
      const drops = [...new Set(dropsOf(data, id).map(({ item }) => nameOf(item, "items")))].join(", ");
      return [cr && words.challenge(cr), type && nameOf(type, "enemyTypes"), words.enemy(hp, ac), attack?.damage && words.damage(attack.damage, attack.count ?? 1), drops && words.drops(drops), spells > 0 && words.spells(spells)];
    },
    skills: () => {
      const { cost } = thingAt(data, "skills", id);
      const learners = learnersOf(data, "skills", id);
      const called = countedNames(calledBy(data, id), (enemy) => nameOf(enemy, "enemies"));
      return [cost && WORDS.things.skill.costs[cost], learners.length > 0 ? learners.map(([cls, level]) => words.atLevel(nameOf(cls, "classes"), level)).join(", ") : words.enemiesWith(enemiesWith(data, id).length), called && words.calls(called)];
    },
    spells: () => {
      const { cost, effects = [] } = thingAt(data, "spells", id);
      const damageType = effects.find((block) => block.damageType !== undefined)?.damageType;
      const learners = learnersOf(data, "spells", id);
      return [learners.length > 0 ? learners.map(([cls, level]) => words.atLevel(nameOf(cls, "classes"), level)).join(", ") : words.enemiesWith(castersOf(data, id).length), typeof cost === "number" && words.mp(cost), damageType && nameOf(damageType, "damageTypes")];
    },
    items: () => {
      const { damage, bonus, damageType, class: user, effect: { hp, mp } = {} } = thingAt(data, "items", id);
      return [damage && words.damage(damage + plus(bonus), 1), damageType && nameOf(damageType, "damageTypes"), user && nameOf(user, "classes"), hp && words.heals(hp, "HP"), mp && words.heals(mp, "MP"), priced(inGame(data, "shopItems", id))];
    },
    classes: () => {
      const { hitDie, mainStat } = thingAt(data, "classes", id);
      const weapon = inGame(data, "starterWeapons", id);
      const saves = savesOf(data, "classes", id).map((save) => saveName(data, save, nameOf)).join(", ");
      return [hitDie !== undefined && words.hitDie(hitDie), isText(mainStat) && words.mainStat(shortIn(texts, lang, mainStat)), isText(weapon) && nameOf(weapon, "items"), saves && words.saves(saves)];
    },
    races: () => {
      const race = thingAt(data, "races", id);
      const bonuses = Object.entries(scoresOf(data, "races", id)).filter(([, bonus]) => bonus !== 0).map(([stat, bonus]) => `${signed(bonus)} ${shortIn(texts, lang, stat)}`);
      return [isDefault(data, "races", id) && words.isDefault, !isPlayable(data, id) && words.notPlayable, ...RACE_STATS.map((stat) => typeof race[stat] === "number" && race[stat] !== 0 && words[stat](race[stat])), race.magicResistance === true && words.magicResistance, bonuses.length > 0 && bonuses.join(", ")];
    },
    genders: () => [isDefault(data, "genders", id) && words.isDefault],
    conditions: () => conditionFacts(conditionAt(data, id)),
    stats: () => [partIn(texts, lang, ["content", "stats", id, "description"])],
    checks: () => {
      const { target, stat, opposedBy } = thingAt(data, "checks", id);
      return [typeof target === "number" && words.target(target), typeof stat === "string" && nameOf(stat, "stats"), typeof opposedBy === "string" && words.opposedBy(nameOf(opposedBy, "checks"))];
    },
    damageTypes: () => {
      const users = usersOfDamage(data, id);
      const group = groupOf(data, id);
      const members = typesInGroup(data, id).length;
      return [members > 0 && WORDS.things.damageType.groupOf(members), group !== undefined && WORDS.things.damageType.inGroup(nameOf(group, "damageTypes")), words.usedBy(Object.values(users).reduce((all, ids) => all + ids.length, 0))];
    },
    enemyTypes: () => [words.enemiesOfType(enemiesOfType(data, id).length), thingAt(data, "enemyTypes", id).sleepless === true && words.sleepless],
  };
  return facts[table]().filter(isText);
}

/** Items go together with those of their type, and scenarios with those of their area; the other tables are one group with no title. */
export function groupsOf({ editing: { data } }: Project, table: ThingTable, nameOf: NameOf): { title?: string; ids: readonly string[] }[] {
  const all = idsOf(data[table]);
  if (table === "scenarios") return [...Map.groupBy(all, (id) => thingAt(data, "scenarios", id).area ?? "")].map(([area, ids]) => ({ title: nameOf(area, "areas"), ids }));
  if (table === "races") {
    // Subraces under their race, after the rest.
    const parents = all.filter((id) => subracesIn(data, id).length > 0);
    return [{ ids: all.filter((id) => raceAbove(data, id) === undefined) }, ...parents.map((parent) => ({ title: WORDS.things.subrace.group(nameOf(parent, "races")), ids: subracesIn(data, parent) }))];
  }
  if (table === "damageTypes") {
    // Types in a group under it, after the rest.
    const groups = all.filter((id) => typesInGroup(data, id).length > 0);
    return [{ ids: all.filter((id) => groupOf(data, id) === undefined) }, ...groups.map((group) => ({ title: WORDS.things.damageType.listTitle(nameOf(group, "damageTypes")), ids: typesInGroup(data, group) }))];
  }
  if (table !== "items") return [{ ids: all }];
  const typed = ITEM_TYPES.map((type) => ({ title: WORDS.things.types[type], ids: itemsOf(data, type) }));
  const known = new Set(typed.flatMap(({ ids }) => ids));
  return [...typed, { title: WORDS.things.types.other, ids: all.filter((id) => !known.has(id)) }];
}

/** What makes one different from the rest. */
/** What its card says: for an enemy, only its challenge rating beside its name, and whether it is a boss. */
export function cardOf(project: Project, table: ThingTable, id: string, nameOf: NameOf): { facts: string[]; badges: string[]; isBoss: boolean } {
  const isBoss = isBossOf(project, table, id);
  if (table !== "enemies") return { facts: factsOf(project, table, id, nameOf), badges: badgesOf(project, table, id), isBoss };
  const cr = challengeOf(thingAt(project.editing.data, "enemies", id).xpReward);
  return { facts: [], badges: cr ? [WORDS.things.facts.challenge(cr)] : [], isBoss };
}

/** Whether it is a boss: it has a mark of its own, not a badge. */
export const isBossOf = (project: Project, table: ThingTable, id: string): boolean => rowOf(project, table, id).boss === true;

export function badgesOf(project: Project, table: ThingTable, id: string): string[] {
  return table === "classes" && hasSpells(project.editing.data, id) ? [WORDS.things.badges.spells] : [];
}

const BLOCKER_TABLES = { quests: "quests", default: "races", subraces: "races", shoves: "skills", leaves: "spells", starts: "classes", carried: "items", found: "features", last: "classes", spells: "spells", skills: "skills", checks: "checks", scenarios: "scenarios", rooms: "rooms", spars: "rooms", gives: "npcs" };

/** Why it can't be deleted, in sentences. */
export const whyNotDelete = ({ editing: { data } }: Project, table: ThingTable, id: string, nameOf: NameOf): string[] =>
  blockersOf(data, table, id).map(({ why, ids }) => WORDS.things.blocked[why](ids.map((one) => nameOf(one, BLOCKER_TABLES[why])).join(", ")));

/** Something the file says and the game doesn't have stays in the list, or it would look like another one. */
/** A save by name: its stat's, or the plain one when the game has no stats. */
export const saveName = (data: GameTables, id: string, nameOf: NameOf): string => (idsOf(data.stats).length > 0 ? nameOf(id, "stats") : (PLAIN_SAVE_NAMES[id] ?? id));
const PLAIN_SAVE_NAMES: Readonly<Record<string, string>> = WORDS.things.class.saveNames;

export const optionsOf = (ids: readonly string[], own: unknown, nameOf: (id: string) => string) =>
  (!isText(own) || ids.includes(own) ? ids : [own, ...ids]).map((value) => ({ value, label: nameOf(value) }));

/** The rooms of a game for a select, each with its scenario so that rooms with the same name can be told apart. */
export const roomOptions = (data: GameTables, rooms: readonly string[], nameOf: NameOf) =>
  rooms.map((value) => {
    const scenario = tableOf(tableOf(data.rooms)[value]).scenario;
    return { value, label: typeof scenario === "string" ? WORDS.things.npc.roomIn(nameOf(value, "rooms"), nameOf(scenario, "scenarios")) : nameOf(value, "rooms") };
  });

/** Enemies and classes show their picture big, areas across the top; the long tables stay small. */
/** Whether a form shows this part: all of them without one (the side panel), or the one of its open tab. */
export const partShown =
  (part: string | undefined) =>
  (one: string): boolean =>
    part === undefined || part === one;

/** The tables whose rows can have a picture: they open in a page of their own, with its place to drop one. */
export const PICTURE_TABLES: readonly ThingTable[] = ["areas", "enemies", "classes", "races", "items", "skills", "spells", "damageTypes", "enemyTypes", "conditions", "scenarios", "npcs"];

/** Those that open in a page of their own: the ones with pictures, and quests, whose form is long. */
export const PAGE_TABLES: readonly ThingTable[] = [...PICTURE_TABLES, "quests"];

export const shapeOf = (table: ThingTable): ThingShape => (table === "areas" || table === "scenarios" ? "banner" : table === "enemies" || table === "classes" || table === "races" || table === "npcs" ? "portrait" : "row");

/** Its pictures: one, and with genders one more for each (warrior_female), as the game shows them. */
export function portraitsOf({ editing: { data, pictures } }: Project, table: ThingTable, id: string, nameOf: NameOf): Portrait[] {
  const genders = table === "classes" || table === "races" ? idsOf(data.genders) : [];
  // With genders: one for all of them, and one for each that wants its own (optional).
  const slots: Portrait[] = genders.length > 0 ? [{ pictureId: id, label: WORDS.things.allGenders }, ...genders.map((gender) => ({ pictureId: `${id}_${gender}`, label: nameOf(gender, "genders") }))] : [{ pictureId: id }];
  return slots.map((slot) => ({ ...slot, picture: pictures[table]?.[slot.pictureId] }));
}

const parts = (...all: (string | false | undefined)[]): string => all.filter(Boolean).join(", ");

/** "STR", or the main stat of whoever uses it. */
const shortStat = (stat: string): string => (stat === MAIN_STAT ? WORDS.things.skill.block.main : stat.toUpperCase());

/** How much one effect does, in a few words: "1d8 + WIS radiant, CON save". Its kind is said beside it. */
export function describeBlock(block: BlockData, nameOf: NameOf): string {
  const { block: words, does, when: waits } = WORDS.things.skill;
  const { dice = "", perLevel, count = 0, stat = "", spells = false, upTo, points = false, damage, spell, base, stats = [], types = [], save, damageType, sendsBack, share = 0, ac, hits, maxTargets } = block;
  const amount = words.sum(dice, perLevel, shortStat(stat));
  const type = damageType === undefined ? "" : ` ${nameOf(damageType, "damageTypes").toLowerCase()}`;
  const saved = save !== undefined && words.save([save].flat().join(" / "));
  const most = maxTargets !== undefined && words.most(maxTargets);
  const named = (condition: string | undefined) => nameOf(condition ?? "", "conditions");
  const heal = () => parts(points ? words.pool : amount, block.temporary === true && words.temporary, upTo !== undefined && words.upTo(percentOf(upTo)));
  const hurt = () => parts(`${hits === undefined ? "" : `${hits} × `}${amount}${type}`, block.roll === "attack" && words.attackRoll, saved, most);
  const inflict = () => parts(`${named(block.condition)}${block.becomes === undefined ? "" : ` → ${named(block.becomes)}`}`, saved, most);
  const lines: Record<string, () => string> = {
    "heal.use": heal,
    "heal.kill": heal,
    "heal.hit": () => words.share(percentOf(share)),
    "damage.use": hurt,
    "damage.turnEnd": hurt,
    "damage.hit": () =>
      spell === undefined
        ? parts(`${amount}${type}`, block.if !== undefined && (waits[block.if as keyof typeof waits]?.toLowerCase() ?? block.if), block.while !== undefined && words.during(named(block.while)), spells && words.spells)
        : parts(amount, nameOf(spell, "spells")),
    "damage.miss": () => amount,
    "condition.use": inflict,
    "condition.hit": inflict,
    "runAway.use": () => parts(saved, most),
    "runAway.hit": () => parts(saved),
    "mark.use": () => parts(dice && `+${dice}${type}`, spells && words.spells),
    "hide.use": () => nameOf(block.check ?? "", "checks"),
    "armor.always": () => parts(base !== undefined && [base, ...stats.map((one) => one.toUpperCase())].join(" + "), ac !== undefined && words.more(ac)),
    "armor.hurt": () => parts(words.more(ac ?? 0), block.stops && words.stops(block.stops.map((one) => nameOf(one, "spells")).join(", "))),
    "lessDamage.hurt": () =>
      parts(block.takes === undefined ? words.less(amount) : words.takes(percentOf(block.takes)), types.map((one) => nameOf(one, "damageTypes")).join(", "), sendsBack && words.sendsBack(words.sum(sendsBack.dice ?? "", undefined, shortStat(sendsBack.stat ?? "")))),
    "roll.use": () => dice || does["roll.use"].gives,
    "roll.always": () => (block.critFrom !== undefined ? words.from(block.critFrom) : block.atLeast !== undefined ? words.atLeast(block.atLeast) : does["roll.always"].gives),
    "roll.hurt": () => (dice ? words.less(dice) : does["roll.hurt"].gives),
    "moreAttacks.use": () => parts(words.more(count), damage && words.unarmed(`${damage}${type}`)),
    "moreAttacks.always": () => words.attacks(block.perAction ?? 0),
    "moreAttacks.hit": () => words.another,
    "moreActions.use": () => (spell === undefined ? words.more(count) : does["moreActions.use"].spell),
    "shapeshift.use": () => Object.values(block.forms ?? {}).map((enemy) => nameOf(enemy, "enemies")).join(", "),
    "summon.use": () => countedNames(block.enemies ?? [], (enemy) => nameOf(enemy, "enemies")) || words.nobody,
  };
  return lines[kindOf(block)]?.() ?? "";
}
