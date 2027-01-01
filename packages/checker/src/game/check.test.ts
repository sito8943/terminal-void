import { describe, expect, it } from "vitest";
import { game } from "../test/helpers";
import type { Problem } from "../types";
import { checkGame } from "./check";
import { OLD_KINDS } from "./constants";

const found = (changes: Record<string, unknown>): string[] => checkGame(game(changes)).map((p) => `${p.level} ${p.where}: ${p.message}`);
const expectOne = (changes: Record<string, unknown>, level: Problem["level"], where: string, message: RegExp | string) =>
  expect(checkGame(game(changes))).toContainEqual({ level, where, message: expect.stringMatching(message) });

/** A game whose NPC gives XP, limited like this. */
const limitedGift = (limits: object) => ({ npcs: { clerk: { room: "gate", gives: [{ do: "xp", share: 0.25, ...limits }] } } });

/** A game whose one race never gets these conditions. */
const dwarf = (conditionImmunities: unknown) => ({ races: { dwarf: { id: "dwarf", conditionImmunities } }, defaultRace: "dwarf" });

/** A skill that gives its user this condition, and a game with it: `raging`, with these pieces. */
const rage = (condition: string) => ({ "skills.grit.effects": [{ do: "condition", to: "self", condition }] });
const raging = (row: object) => ({ conditions: { asleep: { id: "asleep", skipsTurn: true }, raging: { id: "raging", ...row } }, ...rage("raging") });
/** Extra damage only while this condition is on. */
const angry = (during: string) => ({ "skills.grit.effects": [{ do: "condition", to: "self", condition: "prone" }, { do: "damage", when: "hit", dice: { count: 1, sides: 6, bonus: 0 }, if: "advantage", while: during }] });
/** A skill that lowers an attack roll. */
const cutting = (more: object, cost = "reaction") => ({ "skills.grit.cost": cost, "skills.grit.effects": [{ do: "roll", when: "hurt", dice: { count: 1, sides: 6, bonus: 0 }, ...more }] });
/** A mark whose damage has its own type, and lands with spells too. */
const hex = (damageType: string) => ({ "skills.taunt.effects": [{ do: "mark" }, { do: "damage", when: "hit", dice: { count: 1, sides: 6, bonus: 0 }, if: "marked", damageType, spells: true }] });
/** A skill that heals when an enemy falls. */
const feeding = (more: object) => ({ "skills.brace.cost": "passive", "skills.brace.effects": [{ do: "heal", when: "kill", ...more }] });
/** A skill that gives more attacks. */
const moreAttacks = (count?: number) => ({ "skills.grit.effects": [{ do: "moreAttacks", ...(count !== undefined && { count }) }] });

/** A room with two ways out, each with its way back, and these directions. */
const ways = (directions: unknown, rest: Record<string, unknown> = {}) => ({ "rooms.gate.exits": ["hall", "throne"], "rooms.hall.exits": ["gate"], "rooms.throne.exits": ["gate"], "rooms.gate.directions": directions, ...rest });
const d6 = { count: 1, sides: 6, bonus: 0 };
/** A game with stats. */
const scored = { stats: { str: {}, wis: {}, cha: {} }, "classes.knight.mainStat": "str", "classes.witch.mainStat": "cha" };
/** These fields on a skill of the knight (`grit`), with its effects. */
const gritting = (block: object | object[], row: object = {}) => ({ "skills.grit": { id: "grit", classes: { knight: 1 }, cost: "bonus", effects: [block].flat(), ...row } });
/** Extra damage only against these types of enemy. */
const against = (types: unknown) => [{ damage: d6, damageType: "fire", against: types }];
const fire = { do: "damage", dice: d6, damageType: "fire", roll: "attack" };
/** Another spell of the witch, with these effects. */
const casting = (effects: object[], row: object = {}) => ({ "spells.bolt": { id: "bolt", classes: { witch: 1 }, cost: 1, effects, ...row } });
const calling = (enemies: string[]) => ({ "spells.howl": { id: "howl", cost: 0, effects: [{ do: "summon", enemies }] } });
const fromMechanic = (cast: string) => ({ "enemies.queen.mechanics": [{ when: { hpBelow: 0.5 }, cast }] });

describe("checkGame", () => {
  it("finds nothing in a valid game", () => {
    expect(found({})).toEqual([]);
  });

  it("checks the names: races and genders that exist, lists of names, a repeated one is a warning", () => {
    const set = { races: { elf: { id: "elf" } }, genders: { female: { id: "female" } }, defaultRace: "elf", defaultGender: "female" };
    expect(found({ ...set, names: { elf: { female: ["Aelin"], any: ["Sylas"] }, any: { any: ["Robin"] } } })).toEqual([]);
    expect(found({})).toEqual([]);
    expectOne({ ...set, names: { elv: { any: ["A"] } } }, "error", "names.elv", 'Did you mean "elf"');
    expectOne({ ...set, names: { elf: { femal: ["A"] } } }, "error", "names.elf.femal", 'Did you mean "female"');
    expectOne({ ...set, names: { elf: { female: "Aelin" } } }, "error", "names.elf.female", "list of names");
    expectOne({ ...set, names: { elf: { female: ["Aelin", " ", 3] } } }, "error", "names.elf.female[1]", "not empty");
    expectOne({ ...set, names: { elf: { female: ["Aelin", "Aelin"] } } }, "warning", "names.elf.female[1]", "already in this list");
    expectOne({ ...set, names: ["x"] }, "error", "names", "by race");
  });

  it("checks quests: what they ask for, their rewards and the ids they name", () => {
    const rewards = [{ do: "loot", item: "tonic", itemFrom: 10, gold: { count: 1, sides: 6, bonus: 0 } }, { do: "xp", share: 0.25 }];
    const npcs = { clerk: { room: "gate", quests: ["rats", "report"] } };
    const quests = { rats: { objectives: [{ defeat: "rat", count: 3 }, { go: "hall" }, { talk: "clerk" }], inOrder: true, deliver: true, rewards }, report: { objectives: [{ go: "gate" }], after: ["rats"] } };
    expect(found({ npcs, quests })).toEqual([]);
    const one = (quest: object, where: string, message: string) => expectOne({ npcs, quests: { ...quests, rats: quest } }, "error", where, message);
    one({ objectives: [] }, "quests.rats.objectives", "at least one objective");
    one({ objectives: [{ go: "hall", talk: "clerk" }] }, "quests.rats.objectives[0]", "one of");
    one({ objectives: [{}] }, "quests.rats.objectives[0]", "one of");
    one({ objectives: [{ defeat: "rat", count: 0 }] }, "quests.rats.objectives[0].count", "whole number");
    one({ objectives: [{ defeat: "rta" }] }, "quests.rats.objectives[0].defeat", 'Did you mean "rat"');
    one({ objectives: [{ go: "hal" }] }, "quests.rats.objectives[0].go", 'Did you mean "hall"');
    one({ objectives: [{ talk: "ghost" }] }, "quests.rats.objectives[0].talk", 'There is no NPC "ghost"');
    one({ objectives: [{ go: "hall" }], after: ["nope"] }, "quests.rats.after[0]", 'There is no quest "nope"');
    one({ objectives: [{ go: "hall" }], deliver: "yes" }, "quests.rats.deliver", "true or false");
    one({ objectives: [{ go: "hall" }], declinable: "no" }, "quests.rats.declinable", "true or false");
    one({ objectives: [{ go: "hall" }], classes: "mage" }, "quests.rats.classes", "list of ids");
    one({ objectives: [{ go: "hall" }], classes: ["nope"] }, "quests.rats.classes[0]", 'There is no class "nope"');
    one({ objectives: [{ go: "hall" }], races: ["nope"] }, "quests.rats.races[0]", 'There is no race "nope"');
    one({ objectives: [{ go: "hall" }], minLevel: 0 }, "quests.rats.minLevel", "whole number");
    const apart = { rats: { objectives: [{ go: "hall" }], classes: ["a"] }, report: { objectives: [{ go: "gate" }], classes: ["b"], after: ["rats"] } };
    expectOne({ npcs, quests: apart }, "warning", "quests.report.after", "No class");
    const split = { rats: { objectives: [{ go: "hall" }], classes: ["knight"] }, bats: { objectives: [{ go: "hall" }], classes: ["witch"] }, report: { objectives: [{ go: "gate" }], after: ["rats", "bats"] } };
    expect(found({ npcs: { clerk: { room: "gate", quests: ["rats", "bats", "report"] } }, quests: split }).filter((line) => line.includes("No class"))).toEqual([]);
    one({ objectives: [{ go: "hall" }], rewards: [{ do: "fly" }] }, "quests.rats.rewards[0].do", 'There is no reward "fly"');
    one({ objectives: [{ go: "hall" }], rewards: [{ do: "loot", item: "nope", itemFrom: 1, gold: { count: 1, sides: 6, bonus: 0 } }] }, "quests.rats.rewards", 'There is no item "nope"');
    one({ objectives: [{ go: "hall" }], after: ["report"] }, "quests.rats.after", "wait for each other");
    expectOne({ npcs: { clerk: { room: "gate", quests: ["nope"] } } }, "error", "npcs.clerk.quests[0]", 'There is no quest "nope"');
    expectOne({ npcs: { ...npcs, cook: { room: "gate", quests: ["rats"] } }, quests }, "error", "npcs.cook.quests[0]", "already gives");
    expectOne({ quests }, "warning", "quests.report", "No NPC gives it");
  });

  it("checks NPCs: their room, race, gender, class and what they give", () => {
    const gives = [{ do: "loot", item: "tonic", itemFrom: 10, gold: { count: 1, sides: 6, bonus: 0 } }, { do: "xp", share: 0.25 }];
    expect(found({ npcs: { clerk: { room: "gate", class: "knight", gives } } })).toEqual([]);
    expectOne({ npcs: { clerk: { room: "gat" } } }, "error", "npcs.clerk.room", 'Did you mean "gate"');
    expectOne({ npcs: { clerk: {} } }, "error", "npcs.clerk.room", "needs the id of a room");
    expectOne({ npcs: { clerk: { room: "gate", class: "wizard" } } }, "error", "npcs.clerk.class", 'There is no class "wizard"');
    expectOne({ npcs: { clerk: { room: "gate", race: "elf" } } }, "error", "npcs.clerk.race", 'There is no race "elf"');
    expectOne({ npcs: { clerk: { room: "gate", gender: "female" } } }, "error", "npcs.clerk.gender", 'There is no gender "female"');
    expectOne({ npcs: { clerk: { room: "gate", gives: [{ do: "loot", item: "nope", itemFrom: 10, gold: { count: 1, sides: 6, bonus: 0 } }] } } }, "error", "npcs.clerk.gives", 'There is no item "nope"');
    expectOne({ npcs: { clerk: { room: "gate", gives: [{ do: "xp", share: 4 }] } } }, "error", "npcs.clerk.gives", "share");
    expectOne({ npcs: { clerk: { room: "gate", gives: [{ do: "fly" }] } } }, "error", "npcs.clerk.gives[0].do", 'There is no reward "fly"');
    expectOne({ npcs: { clerk: { room: "gate", gives: "tonic" } } }, "error", "npcs.clerk.gives", "list of rewards");
    expectOne({ npcs: { clerk: "gate" } }, "error", "npcs.clerk", "must be an object");
  });

  it("checks the classes of a reward", () => {
    expect(found(limitedGift({ classes: ["knight"], only: "others" }))).toEqual([]);
    expectOne(limitedGift({ classes: [] }), "error", "npcs.clerk.gives[0].classes", "list of class ids");
    expectOne(limitedGift({ classes: "knight" }), "error", "npcs.clerk.gives[0].classes", "list of class ids");
    expectOne(limitedGift({ classes: ["nope"] }), "error", "npcs.clerk.gives[0].classes[0]", 'There is no class "nope"');
    // The tiny game's knight has no spells, so it is one of the others.
    expectOne(limitedGift({ classes: ["knight"], only: "casters" }), "warning", "npcs.clerk.gives[0].classes", "Nobody gets it");
    expectOne(limitedGift({ classes: ["witch"], only: "others" }), "warning", "npcs.clerk.gives[0].classes", "Nobody gets it");
  });

  it("checks sparring: levels, what a loss costs, the XP share, and that the game has classes", () => {
    expect(found({ "rooms.gate.spar": {} })).toEqual([]);
    expect(found({ "rooms.gate.spar": { levels: [-1, 2], onLoss: "respawn", xpShare: 0.5 } })).toEqual([]);
    expectOne({ "rooms.gate.spar": "yes" }, "error", "rooms.gate.spar", "an object");
    expectOne({ "rooms.gate.spar": { levels: [2, 1] } }, "error", "rooms.gate.spar.levels", "two whole numbers");
    expectOne({ "rooms.gate.spar": { levels: [1] } }, "error", "rooms.gate.spar.levels", "two whole numbers");
    expectOne({ "rooms.gate.spar": { levels: [0, 1.5] } }, "error", "rooms.gate.spar.levels", "two whole numbers");
    expectOne({ "rooms.gate.spar": { onLoss: "keeep" } }, "error", "rooms.gate.spar.onLoss", 'Did you mean "keep"');
    expectOne({ "rooms.gate.spar": { xpShare: 2 } }, "error", "rooms.gate.spar.xpShare", "from 0 to 1");
    expectOne({ "rooms.gate.spar": { xpShare: "half" } }, "error", "rooms.gate.spar.xpShare", "from 0 to 1");
    expectOne({ classes: {}, "rooms.gate.spar": {} }, "error", "rooms.gate.spar", "has none");
    expectOne({ "rooms.gate.spar": { level: [0, 0] } }, "warning", "rooms.gate.spar.level", 'Did you mean "levels"');
    expect(found({ classes: {}, "rooms.gate.spar": { enemies: ["rat"] } }).filter((p) => p.includes("rooms.gate.spar"))).toEqual([]);
    expectOne({ "rooms.gate.spar": { enemies: [] } }, "error", "rooms.gate.spar.enemies", "list of enemy ids");
    expectOne({ "rooms.gate.spar": { enemies: ["rta"] } }, "error", "rooms.gate.spar.enemies[0]", 'Did you mean "rat"');
    expectOne({ "rooms.gate.spar": { enemies: ["rat"], levels: [0, 0] } }, "warning", "rooms.gate.spar.levels", "not used");
  });

  it("checks directions: exits of the room, one each way, and the opposite way back", () => {
    const at = "rooms.gate.directions";
    expect(found(ways({ hall: "up", throne: "left" }, { "rooms.hall.directions": { gate: "down" } }))).toEqual([]);
    expectOne(ways("up"), "error", at, "table by exit");
    expectOne(ways({ cellar: "up" }), "error", `${at}.cellar`, "not an exit");
    expectOne(ways({ hall: "north" }), "error", `${at}.hall`, 'no direction "north"');
    expectOne(ways({ hall: "up", throne: "up" }), "error", `${at}.throne`, "Only one exit");
    expectOne(ways({ hall: "forward" }, { "rooms.hall.directions": { gate: "left" } }), "warning", `${at}.hall`, "opposite is back");
  });

  it("checks NPC shops: items that exist and have a price, and prices nobody can reach", () => {
    expect(found({ npcs: { clerk: { room: "gate", shop: ["tonic", "flask"] } } })).toEqual([]);
    expectOne({ npcs: { clerk: { room: "gate", shop: ["tonic"] } } }, "warning", "shopItems.flask", "can never be bought");
    expectOne({ npcs: { clerk: { room: "gate", shop: ["tonic", "flask", "tonik"] } } }, "error", "npcs.clerk.shop[2]", 'Did you mean "tonic"');
    expectOne({ npcs: { clerk: { room: "gate", shop: ["tonic", "flask", "club"] } } }, "error", "npcs.clerk.shop[2]", "no price");
    expectOne({ npcs: { clerk: { room: "gate", shop: "tonic" } } }, "error", "npcs.clerk.shop", "list of item ids");
  });

  it("knows conditions someone gives themselves, and what they add", () => {
    expect(found(raging({ damageBonus: 2 }))).toEqual([]);
    expectOne({ ...raging({ damageBonus: 2 }), ...rage("ragin") }, "error", "skills.grit.effects[0].condition", 'Did you mean "raging"');
    expectOne(raging({ damageBonus: 1.5 }), "error", "conditions.raging.damageBonus", "whole number");
    expectOne(raging({ resists: ["slashin"] }), "error", "conditions.raging.resists", "Did you mean");
    expectOne(raging({ resists: "slashing" }), "error", "conditions.raging.resists", "list of damage type ids");
    expect(found(angry("prone"))).toEqual([]);
    expectOne(angry("prome"), "error", "skills.grit.effects[1].while", 'Did you mean "prone"');
  });

  it("knows spells that heal, and the ones of the bonus action", () => {
    const word = { do: "heal", to: "ally", dice: { count: 2, sides: 4, bonus: 3 } };
    expect(found(casting([word], { bonusAction: true }))).toEqual([]);
    expect(found(casting([word, fire]))).toEqual([]);
    expectOne(casting([{ ...word, dice: "lots" }]), "error", "spells.bolt.effects[0].dice", "dice");
    expectOne(casting([{ ...word, to: "enemy" }]), "error", "spells.bolt.effects[0].to", "Use: self, ally");
    expectOne({ "spells.ward.bonusAction": true }, "error", "spells.ward.bonusAction", "Keep one of the two");
  });

  it("knows extra damage of its own type, on spells too", () => {
    expect(found(hex("fire"))).toEqual([]);
    expectOne(hex("fyre"), "error", "skills.taunt.effects[1].damageType", 'Did you mean "fire"');
  });

  it("explains the effects that were joined with another", () => {
    for (const old of Object.keys(OLD_KINDS)) {
      const problems = checkGame(game(gritting([{ do: "heal", dice: d6 }, { do: old }])));
      expect(problems.map(({ where }) => where), old).toEqual(["skills.grit.effects[1].do"]);
      expect(problems[0]?.message, old).toContain('now: { "do": ');
    }
  });

  it("knows the effects that do one thing or another", () => {
    const at = "skills.grit.effects[0]";
    const passive = (effect: object) => gritting(effect, { cost: "passive" });
    expectOne(gritting({ do: "roll", dice: d6, gives: "advantage" }), "error", `${at}.gives`, 'keep one of "dice" and "gives"');
    expectOne(gritting({ do: "roll", gives: "disadvantage" }), "error", `${at}.gives`, 'Here this is "advantage"');
    expect(found(passive({ do: "roll", when: "always", atLeast: 10 }))).toEqual([]);
    expectOne(passive({ do: "roll", when: "always" }), "error", `${at}.critFrom`, "doesn't say what it does");
    expectOne(passive({ do: "roll", when: "always", critFrom: 1 }), "error", `${at}.critFrom`, "from 2 to 20");
    expectOne(passive({ do: "roll", when: "always", gives: "advantage" }), "error", `${at}.if`, 'if: "pack"');
    expect(found(passive({ do: "roll", when: "hurt", gives: "disadvantage" }))).toEqual([]);
    expectOne(passive({ do: "roll", when: "hurt", dice: d6 }), "error", "skills.grit.cost", 'Set cost: "reaction"');
    expect(found(gritting({ do: "moreActions", spell: "bonus" }))).toEqual([]);
    expectOne(gritting({ do: "moreActions" }), "error", `${at}.count`, "how many more actions");
    expectOne(passive({ do: "moreAttacks", when: "always", count: 2 }), "error", `${at}.perAction`, "like 2");
    const reaction = (effect: object) => gritting({ do: "lessDamage", ...effect }, { cost: "reaction" });
    expect(found(reaction({ takes: 0.5, types: ["fire"] }))).toEqual([]);
    expectOne(reaction({}), "error", `${at}.dice`, '"takes"');
    expectOne(reaction({ takes: 0.5, dice: d6 }), "error", `${at}.takes`, "Keep");
  });

  it("knows damage on a hit, and armor", () => {
    const at = "skills.grit.effects[0]";
    const hit = (more: object) => ({ ...scored, ...gritting({ do: "damage", when: "hit", ...more }, { cost: "passive" }) });
    expect(found(hit({ stat: "cha" }))).toEqual([]);
    expectOne(hit({}), "error", `${at}.dice`, "how much more");
    expectOne(hit({ dice: d6, if: "wouded" }), "error", `${at}.if`, 'Did you mean "wounded"');
    expectOne(hit({ dice: d6, spell: "spark" }), "error", `${at}.spell`, 'Remove "dice"');
    const armor = (more: object) => ({ ...scored, ...gritting({ do: "armor", ...more }, { cost: "passive" }) });
    expect(found(armor({ ac: 1 }))).toEqual([]);
    expectOne(armor({}), "error", `${at}.base`, "what armor it gives");
    expectOne(armor({ ac: 1, stats: ["cha"] }), "error", `${at}.stats`, 'on top of "base"');
    expectOne({ "spells.ward.effects": [{ do: "armor", ac: 4 }] }, "error", "spells.ward.effects[0].when", 'write when: "hurt"');
    expectOne(gritting({ do: "condition", to: "self", condition: "prone", save: "con" }), "error", `${at}.save`, 'this one is for "self"');
    expectOne(casting([{ ...fire, roll: undefined, save: ["con", "dex"] }]), "error", "spells.bolt.effects[0].save", "one save");
  });

  it("knows a condition that becomes another", () => {
    const at = "spells.bolt.effects[0].becomes";
    const sleepy = { do: "condition", condition: "paralyzed", becomes: "asleep", save: "wis" };
    expect(found(casting([sleepy]))).toEqual([]);
    expect(found(casting([fire, { ...sleepy, when: "hit" }]))).toEqual([]);
    expectOne(casting([{ ...sleepy, becomes: "aslep" }]), "error", at, 'Did you mean "asleep"');
    expectOne(casting([{ ...sleepy, becomes: "paralyzed" }]), "error", at, "the same condition");
    expectOne(casting([{ ...sleepy, save: undefined }]), "error", at, '"save"');
  });

  it("knows who runs away", () => {
    const at = "spells.bolt.effects";
    expect(found(casting([fire, { do: "runAway", when: "hit" }]))).toEqual([]);
    expect(found(casting([{ do: "runAway", to: "enemies", save: ["con"], maxTargets: 2 }]))).toEqual([]);
    expectOne(casting([{ do: "runAway", when: "hit" }]), "error", `${at}[0].when`, 'there is no "damage" effect');
    expectOne(casting([fire, { do: "runAway", when: "hit", save: "cno" }]), "error", `${at}[1].save`, 'Did you mean "con"');
  });

  it("knows HP back when an enemy falls", () => {
    expect(found(feeding({ dice: d6, perLevel: 1 }))).toEqual([]);
    expectOne(feeding({}), "error", "skills.brace.effects[0]", "heals nothing");
    expectOne(feeding({ dice: d6, perLevel: 0.5 }), "error", "skills.brace.effects[0].perLevel", "whole number");
  });

  it("knows reaction spells that answer a hit with damage", () => {
    const rebuke = { ...fire, roll: undefined, save: "dex" };
    expect(found({ "spells.ward.effects": [rebuke] })).toEqual([]);
    expectOne({ "spells.ward.effects": [rebuke, { do: "armor", when: "hurt", ac: 4 }] }, "error", "spells.ward.effects", "Keep one of the two");
    expectOne({ "spells.ward.effects": [{ do: "heal", dice: d6 }] }, "error", "spells.ward", 'works with "armor"');
    expect(found({ "spells.ward.effects.0.stops": ["spark"] })).toEqual([]);
    expectOne({ "spells.ward.effects.0.stops": ["sparc"] }, "error", "spells.ward.effects[0].stops", 'Did you mean "spark"');
    expectOne({ "spells.ward.effects.0.stops": [] }, "error", "spells.ward.effects[0].stops", "leave it out");
    expectOne({ "spells.ward.effects.0.ac": 0 }, "error", "spells.ward.effects[0].ac", "1 or more");
  });

  it("knows uses that grow, are shared and are spent by two", () => {
    const heal = { do: "heal", dice: d6 };
    const shared = { ...gritting(heal, { uses: { perLevel: 1, stat: "cha" } }), "skills.taunt.sharesUses": "grit", "skills.taunt.spends": 2 };
    expect(found({ ...scored, ...shared })).toEqual([]);
    expectOne(gritting(heal, { uses: {} }), "error", "skills.grit.uses", "doesn't say how many");
    expectOne({ ...scored, ...gritting(heal, { uses: { stat: "cah" } }) }, "error", "skills.grit.uses.stat", 'Did you mean "cha"');
    expectOne({ "skills.taunt.sharesUses": "gritt" }, "error", "skills.taunt.sharesUses", 'Did you mean "grit"');
    expectOne({ "skills.taunt.sharesUses": "taunt" }, "error", "skills.taunt.sharesUses", "its own");
    expectOne({ "skills.taunt.sharesUses": "grit" }, "error", "skills.taunt.sharesUses", 'no "uses" to share');
    expectOne({ ...shared, "skills.flurry.sharesUses": "taunt" }, "error", "skills.flurry.sharesUses", "another skill too");
    expectOne({ "skills.taunt.spends": 2 }, "error", "skills.taunt.spends", "no uses to spend");
    expectOne(gritting(heal, { uses: 2, spends: 0 }), "error", "skills.grit.spends", "1 or more");
  });

  it("knows heals out of a pool, up to a share, and the ones that heal nothing", () => {
    expect(found(gritting({ do: "heal", points: true }, { uses: { perLevel: 5 } }))).toEqual([]);
    expect(found(gritting({ do: "heal", perLevel: 5, upTo: 0.5 }))).toEqual([]);
    expectOne(gritting({ do: "heal" }), "error", "skills.grit.effects[0]", "heals nothing");
    expectOne(gritting({ do: "heal", dice: d6, upTo: 0 }), "error", "skills.grit.effects[0].upTo", "above 0");
    expectOne(gritting({ do: "heal", points: true }), "error", "skills.grit.uses", "HP of the pool");
    expectOne(gritting({ do: "heal", points: true, dice: d6 }, { uses: 5 }), "error", "skills.grit.effects[0].points", 'Remove "dice"');
  });

  it("knows unarmed strikes, the die for a failed roll, and dice by level", () => {
    expect(found(gritting({ do: "moreAttacks", count: 1, damage: d6, byLevel: { "3": d6 }, damageType: "slashing" }))).toEqual([]);
    expect(found(gritting({ do: "roll", dice: d6, byLevel: { "2": d6 } }))).toEqual([]);
    expectOne(gritting({ do: "moreAttacks", count: 1, byLevel: { "3": d6 } }), "error", "skills.grit.effects[0].byLevel", 'goes with "damage"');
    expectOne(gritting({ do: "moreAttacks", count: 1, damage: "a fist" }), "error", "skills.grit.effects[0].damage", "dice");
    expectOne(gritting({ do: "roll", dice: d6, byLevel: { "9": d6 } }), "error", "skills.grit.effects[0].byLevel.9", "from 1 to 3");
    expectOne(gritting({ do: "roll" }), "error", "skills.grit.effects[0].dice", "dice");
  });

  it("knows forms, and counts them as met", () => {
    const wolf = { "enemies.wolf": { hp: 4, ac: 10, initiative: 0, attack: { bonus: 2, damage: d6, count: 1 }, xpReward: 10, goldReward: 1 } };
    expect(found({ ...wolf, ...gritting({ do: "shapeshift", forms: { "2": "wolf" }, perLevel: 3 }) })).toEqual([]);
    expectOne(gritting({ do: "shapeshift", forms: {} }), "error", "skills.grit.effects[0].forms", "by the level");
    expectOne(gritting({ do: "shapeshift", forms: { "2": "rta" } }), "error", "skills.grit.effects[0].forms.2", 'Did you mean "rat"');
  });

  it("knows HP back by a stat, as temporary HP", () => {
    expect(found({ ...scored, ...gritting({ do: "heal", when: "kill", stat: "cha", temporary: true }, { cost: "passive" }) })).toEqual([]);
  });

  it("knows the passive blocks of a spell's damage, armor and a hit taken", () => {
    const bonus = { ...scored, ...gritting({ do: "damage", when: "hit", spell: "spark", stat: "cha" }, { cost: "passive" }) };
    expect(found(bonus)).toEqual([]);
    // Named by the bonus, it counts as known.
    const beam = { id: "beam", cost: 0, effects: [fire] };
    expect(found({ ...scored, ...gritting({ do: "damage", when: "hit", spell: "beam", stat: "cha" }, { cost: "passive" }), "spells.beam": beam })).toEqual([]);
    expect(found({ ...scored, ...gritting({ do: "armor", base: 10, stats: ["cha"] }, { cost: "passive" }) })).toEqual([]);
    expect(found({ ...scored, ...gritting({ do: "lessDamage", dice: d6, perLevel: 1, stat: "str", types: ["slashing"] }, { cost: "reaction" }) })).toEqual([]);
    expectOne(gritting({ do: "damage", when: "hit", spell: "sparc", stat: "cha" }, { cost: "passive" }), "error", "skills.grit.effects[0].spell", 'Did you mean "spark"');
    expectOne({ ...scored, ...gritting({ do: "armor", base: 10, stats: ["chr"] }, { cost: "passive" }) }, "error", "skills.grit.effects[0].stats", 'Did you mean "cha"');
    expectOne(gritting({ do: "lessDamage", dice: d6 }, { cost: "passive" }), "error", "skills.grit.cost", 'Set cost: "reaction"');
    const back = { dice: d6, stat: "str", save: "wis", dcStat: "cha" };
    const sending = (more: object) => ({ ...scored, ...gritting({ do: "lessDamage", dice: d6, sendsBack: { ...back, ...more } }, { cost: "reaction" }) });
    expect(found(sending({}))).toEqual([]);
    expectOne(sending({ dice: undefined }), "error", "skills.grit.effects[0].sendsBack.dice", "");
    expectOne(sending({ dcStat: "chr" }), "error", "skills.grit.effects[0].sendsBack.dcStat", 'Did you mean "cha"');
    expectOne(sending({ spends: "grit" }), "error", "skills.grit.effects[0].sendsBack.spends", 'has no "uses"');
    expectOne(gritting({ do: "lessDamage", dice: d6, types: ["fyre"] }, { cost: "reaction" }), "error", "skills.grit.effects[0].types", 'Did you mean "fire"');
  });

  it("knows a skill that hurts with a save", () => {
    const harm = { do: "damage", dice: d6, stat: "wis", damageType: "fire", save: "str", dcStat: "wis" };
    const harming = (more: object, row: object = {}) => ({ ...scored, ...gritting({ ...harm, ...more }, row) });
    expect(found(harming({}))).toEqual([]);
    expect(found(harming({ to: "enemies" }))).toEqual([]);
    expectOne(harming({ to: "ally" }), "error", "skills.grit.effects[0].to", "Use: enemy, enemies");
    expectOne(harming({}, { target: "enemy" }), "error", "skills.grit.target", "Each effect says who it is for");
    expectOne(harming({ save: "wiz" }), "error", "skills.grit.effects[0].save", 'Did you mean "wis"');
    expectOne(harming({ dcStat: "wiz" }), "error", "skills.grit.effects[0].dcStat", 'Did you mean "wis"');
    expectOne(harming({ onSave: "half" }), "error", "skills.grit.effects[0].onSave", '"none"');
  });

  it("knows extra damage against some types of enemy", () => {
    const typed = { enemyTypes: { undead: {} }, "enemies.rat.type": "undead" };
    expect(found({ ...typed, ...casting([{ ...fire, extraDamage: against(["undead"]) }]) })).toEqual([]);
    expectOne({ ...typed, ...casting([{ ...fire, extraDamage: against(["undeed"]) }]) }, "error", "spells.bolt.effects[0].extraDamage[0].against", 'Did you mean "undead"');
    expectOne({ ...typed, ...casting([{ ...fire, extraDamage: against([]) }]) }, "error", "spells.bolt.effects[0].extraDamage[0].against", "Leave it out for all");
    expectOne({ ...typed, "enemies.rat.attack.extraDamage": against(["undead"]) }, "warning", "enemies.rat.attack.extraDamage[0].against", "never comes");
  });

  it("knows cantrips with more hits, and what a save or the main stat does", () => {
    const burst = { ...fire, roll: undefined, save: "dex" };
    expect(found({ ...scored, ...casting([{ ...fire, stat: "main" }], { cantrip: "hits" }) })).toEqual([]);
    expect(found(casting([{ ...burst, onSave: "none" }]))).toEqual([]);
    expect(found(casting([{ ...burst, to: "enemies", maxTargets: 2 }]))).toEqual([]);
    expectOne(casting([fire], { cantrip: "beams" }), "error", "spells.bolt.cantrip", '"hits"');
    expectOne(casting([{ ...fire, onSave: "none" }]), "error", "spells.bolt.effects[0].onSave", 'Add "save"');
    expectOne(casting([{ ...fire, save: "dex" }]), "error", "spells.bolt.effects[0].save", "not both");
    expectOne(casting([{ ...fire, roll: "dex" }]), "error", "spells.bolt.effects[0].roll", '"attack"');
    expectOne(casting([{ ...burst, hits: 2 }]), "error", "spells.bolt.effects[0].hits", "save once");
    expectOne(casting([{ ...burst, maxTargets: 2 }]), "error", "spells.bolt.effects[0].maxTargets", 'to: "enemies"');
  });

  it("knows the fields of each effect, and of its row", () => {
    const at = "spells.bolt.effects[0]";
    expectOne(casting([{ ...fire, damagetype: "fire" }]), "error", `${at}.damagetype`, 'Did you mean "damageType"');
    expectOne(casting([{ ...fire, extraDamage: undefined, moreDieEvery: 2 }]), "error", `${at}.moreDieEvery`, 'only with when: "hit"');
    expectOne(gritting({ do: "moreAttacks", when: "hit", count: 1 }), "error", "skills.grit.effects[0].count", 'only with when: "use"');
    expectOne(casting([{ ...fire, to: "all" }]), "error", `${at}.roll`, 'this one is for "all"');
    expect(found(casting([{ ...fire, roll: undefined, save: "con", to: "all" }]))).toEqual([]);
    expectOne({ ...casting([fire]), "spells.bolt.uses": 2 }, "error", "spells.bolt.uses", "Only skills have it");
    expectOne({ "skills.grit.usess": 2 }, "error", "skills.grit.usess", 'Did you mean "uses"');
  });

  it("knows what happens when the damage lands", () => {
    const drain = { do: "heal", when: "hit", share: 0.5 };
    expect(found(casting([fire, { do: "condition", when: "hit", condition: "prone" }, drain]))).toEqual([]);
    expect(found({ ...scored, ...gritting([fire, drain]) })).toEqual([]);
    expectOne(casting([{ do: "condition", condition: "prone" }, drain]), "error", "spells.bolt.effects[1].when", 'no "damage" effect');
    expectOne(casting([fire, { ...drain, when: undefined }]), "error", "spells.bolt.effects[1].share", 'when: "hit"');
    expectOne(casting([fire, { ...drain, share: 2 }]), "error", "spells.bolt.effects[1].share", "from 0 to 1");
    expectOne(casting([fire, { do: "heal", when: "kill", dice: d6 }]), "error", "spells.bolt.effects[1].when", "only for skills");
    expectOne(casting([fire, { ...drain, when: "miss" }]), "error", "spells.bolt.effects[1].when", "Use: use, hit, kill");
    expectOne(casting([fire, { do: "heal", when: "hit", dice: d6 }]), "error", "spells.bolt.effects[1].share", "a part of it");
  });

  it("explains the fields of the old spells", () => {
    const old = { id: "bolt", classes: { witch: 1 }, cost: 1, target: "enemy", roll: "attack", power: d6, damageType: "fire" };
    const problems = checkGame(game({ "spells.bolt": old }));
    expect(problems.map(({ where }) => where).toSorted()).toEqual(["spells.bolt.damageType", "spells.bolt.power", "spells.bolt.roll", "spells.bolt.target"]);
    expect(problems.find(({ where }) => where.endsWith("power"))?.message).toContain('"do": "damage"');
  });

  it("knows spells the hero keeps up, and marks", () => {
    const mark = { do: "mark", dice: d6, damageType: "fire", spells: true };
    const kept = { concentration: true, repeats: true };
    const again = { ...fire, roll: undefined, save: "dex", when: "turnEnd" };
    expect(found({ ...casting([mark], kept), "rules.concentration": { save: "con" } })).toEqual([]);
    expect(found(casting([{ ...again, when: undefined }, again], { concentration: true }))).toEqual([]);
    expectOne(casting([mark]), "error", "spells.bolt.concentration", "concentration: true");
    expectOne(casting([fire], { repeats: true }), "error", "spells.bolt.repeats", "concentration: true");
    expectOne(casting([fire, again]), "error", "spells.bolt.effects[1].when", "concentration: true");
    expectOne(gritting([fire, again]), "error", "skills.grit.effects[1].when", "only for spells");
    // In a skill, it lasts until the enemy falls.
    expect(found(gritting(mark))).toEqual([]);
    expectOne(casting([fire, { do: "roll", when: "always", critFrom: 19 }]), "error", "spells.bolt.effects[1].when", 'write when: "use"');
    expectOne(casting([fire, { do: "lessDamage", takes: 0.5 }]), "error", "spells.bolt.effects[1].do", "only for skills");
    expectOne(casting([{ ...mark, damageType: "fyre" }], kept), "error", "spells.bolt.effects[0].damageType", 'Did you mean "fire"');
    expectOne(casting([{ ...mark, dice: undefined }], kept), "error", "spells.bolt.effects[0].dice", "dice");
    expectOne({ "rules.concentration": { save: "cno" } }, "error", "rules.concentration.save", 'Did you mean "con"');
    expectOne({ ...casting([mark], kept), "enemies.rat.spells": ["bolt"], "enemies.rat.mp": 3 }, "error", "enemies.rat.spells", "only heroes");
  });

  it("asks a class that casts at level 1 for a spell that does damage, but not one that fights with its weapon", () => {
    expect(found({})).not.toContainEqual(expect.stringContaining("none does damage"));
    expectOne({ "spells.spark.classes": { witch: 2 }, "spells.lullaby.classes": { witch: 1 } }, "warning", "classes.witch", "none does damage");
    expect(found({ "spells.spark.classes": { witch: 2 }, "spells.lullaby.classes": { witch: 2 } })).not.toContainEqual(expect.stringContaining("none does damage"));
    expect(found({ "spells.spark.classes": { witch: 2 }, "spells.lullaby.classes": { witch: 1 }, "spells.lullaby.bonusAction": true })).not.toContainEqual(expect.stringContaining("none does damage"));
  });

  it("knows the condition of the surprised side", () => {
    expect(found({ "rules.surprised": "prone" })).toEqual([]);
    expectOne({ "rules.surprised": "pron" }, "error", "rules.surprised", 'Did you mean "prone"');
  });

  it("knows spells cast after a hit", () => {
    const smite = { afterHit: "melee", bonusAction: true };
    const sure = { ...fire, roll: undefined };
    expect(found(casting([sure], smite))).toEqual([]);
    expectOne(casting([sure], { ...smite, afterHit: "ranged" }), "error", "spells.bolt.afterHit", '"melee" or "any"');
    expectOne(casting([fire], smite), "error", "spells.bolt.effects", 'Remove "roll"');
    expectOne(casting([{ do: "condition", condition: "prone" }], smite), "error", "spells.bolt.afterHit", 'Add a "damage" effect');
  });

  it("knows conditions of the hero's own magic", () => {
    const row = { attackStat: "cha", spellAttacks: "advantage", spellDc: 1, ends: ["attacked"] };
    expect(found({ ...scored, ...raging(row) })).toEqual([]);
    expectOne({ ...scored, ...raging({ attackStat: "chr" }) }, "error", "conditions.raging.attackStat", 'Did you mean "cha"');
    expectOne(raging({ spellAttacks: "more" }), "error", "conditions.raging.spellAttacks", "advantage");
    expectOne(raging({ spellDc: 0.5 }), "error", "conditions.raging.spellDc", "whole number");
  });

  it("knows more attacks, and how many", () => {
    expect(found(moreAttacks(2))).toEqual([]);
    expectOne(moreAttacks(), "error", "skills.grit.effects[0].count", "1 or more");
  });

  it("knows damage on a miss, and the stat it needs", () => {
    expectOne({ "skills.flurry.effects": [{ do: "damage", when: "miss" }] }, "error", "skills.flurry.effects[0].dice", "a miss still does");
  });

  it("knows the reaction that lowers an attack roll, and its dice", () => {
    expect(found(cutting({}))).toEqual([]);
    expectOne(cutting({ dice: "a six" }), "error", "skills.grit.effects[0].dice", "dice");
    expectOne(cutting({}, "bonus"), "error", "skills.grit.effects", "no effect to use");
  });

  it("knows conditions: an attack's onHit, ranged attacks and the shove block", () => {
    const bite = { condition: "prone", save: "con", dc: 11 };
    const shove = [{ do: "condition", condition: "prone", save: ["con", "dex"], dcStat: "str" }];
    expect(found({ "enemies.rat.attack.onHit": bite, "enemies.rat.attack.ranged": true, "skills.taunt.effects": shove })).toEqual([]);
    expectOne({ "enemies.rat.attack.onHit": { ...bite, condition: "prome" } }, "error", "enemies.rat.attack.onHit.condition", 'Did you mean "prone"');
    expectOne({ "enemies.rat.attack.onHit": { ...bite, save: "luck" } }, "error", "enemies.rat.attack.onHit.save", 'There is no save "luck"');
    expectOne({ "enemies.rat.attack.onHit": { ...bite, dc: 0 } }, "error", "enemies.rat.attack.onHit.dc", "whole number");
    expectOne({ "enemies.rat.attack.ranged": "yes" }, "error", "enemies.rat.attack.ranged", "from afar");
    expectOne({ "skills.taunt.effects": [{ ...shove[0], save: [] }] }, "error", "skills.taunt.effects[0].save", "best of");
    expect(found({ "skills.taunt.effects": [{ ...shove[0], condition: "paralyzed" }] })).toEqual([]);
    expect(found({ ...dwarf(["paralyzed"]), "enemies.rat.attack.onHit": { ...bite, condition: "paralyzed" } })).toEqual([]);
    expectOne(dwarf(["stoned"]), "error", "races.dwarf.conditionImmunities[0]", 'There is no condition "stoned"');
  });

  it("knows a game's own conditions: their pieces, and that what names one finds it", () => {
    const poisoned = { id: "poisoned", ownAttacks: "disadvantage", checks: "disadvantage", saves: { con: "disadvantage" }, ends: ["save", { turns: 3 }] };
    const burning = { id: "burning", hurts: { dice: { count: 1, sides: 4, bonus: 0 } }, ends: ["damage"], cantFlee: true };
    const asleep = { id: "asleep", skipsTurn: true, ends: ["damage", "save"] };
    const own = { conditions: { poisoned, burning, asleep, prone: { id: "prone", attacksAgainst: { melee: "advantage", ranged: "disadvantage" }, ends: ["ownTurn"] } } };
    expect(found({ ...own, "enemies.rat.attack.onHit": { condition: "poisoned", save: "con", dc: 11 } })).toEqual([]);
    expectOne({ ...own, "enemies.rat.attack.onHit": { condition: "paralyzed", save: "con", dc: 11 } }, "error", "enemies.rat.attack.onHit.condition", 'There is no condition "paralyzed"');
    expectOne({ conditions: { poisoned: { ...poisoned, ownAttacks: "worse" } } }, "error", "conditions.poisoned.ownAttacks", '"advantage" or "disadvantage"');
    expectOne({ conditions: { poisoned: { ...poisoned, attacksAgainst: { close: "advantage" } } } }, "error", "conditions.poisoned.attacksAgainst.close", '"melee" and "ranged"');
    expectOne({ conditions: { poisoned: { ...poisoned, skipTurn: true } } }, "error", "conditions.poisoned.skipTurn", 'Did you mean "skipsTurn"');
    expectOne({ conditions: { poisoned: { ...poisoned, ends: ["never"] } } }, "error", "conditions.poisoned.ends[0]", "How it ends");
    expectOne({ conditions: { poisoned: { ...poisoned, saves: { luck: "fail" } } } }, "error", "conditions.poisoned.saves.luck", 'There is no save "luck"');
    expectOne({ conditions: { burning: { ...burning, cantFlee: "yes" } } }, "error", "conditions.burning.cantFlee", "true or false");
    expectOne({ conditions: { burning: { ...burning, hurts: { dice: burning.hurts.dice, damageType: "fyre" } } } }, "error", "conditions.burning.hurts.damageType", 'Did you mean "fire"');
  });

  it("knows the stat scores of classes and what races add", () => {
    const stats = { str: {}, dex: {}, wis: {} };
    const races = { races: { dwarf: { id: "dwarf" } }, defaultRace: "dwarf" };
    const main = { "classes.knight.mainStat": "str", "classes.witch.mainStat": "wis" };
    expect(found({ stats, ...races, ...main, "classes.knight.stats": { str: 15, dex: 12 }, "races.dwarf.stats": { str: 2 }, "rules.statIncreases": [2, 3] })).toEqual([]);
    expectOne({ stats }, "error", "classes.knight.mainStat", "need a main stat");
    expectOne({ stats, ...main, "classes.knight.mainStat": "luck" }, "error", "classes.knight.mainStat", 'There is no stat "luck"');
    expectOne({ "rules.statIncreases": [8, 4] }, "error", "rules.statIncreases", "go up");
    expectOne({ "rules.statIncreases": [1] }, "error", "rules.statIncreases", "from 2");
    // With stats, the old ability bonus is not needed.
    expect(found({ stats, ...main, "rules.abilityBonus": undefined })).toEqual([]);
    expectOne({ "rules.abilityBonus": undefined }, "error", "rules.abilityBonus", "level 1");
    expect(found({ stats, ...main, "rules.statFor": { armor: "dex", hp: "str" }, "rules.conBonus": undefined, "classes.knight.armorStatMax": 0 })).toEqual([]);
    expectOne({ stats, ...main, "rules.statFor": { armour: "dex" } }, "error", "rules.statFor.armour", 'Did you mean "armor"');
    expectOne({ stats, ...main, "rules.statFor": { hp: "con" } }, "error", "rules.statFor.hp", 'There is no stat "con"');
    expectOne({ stats, ...main, "rules.conBonus": undefined }, "error", "rules.statFor.hp", "which stat adds to HP");
    expectOne({ "rules.conBonus": undefined }, "error", "rules.conBonus", "CON bonus");
    expectOne({ "classes.knight.armorStatMax": -1 }, "error", "classes.knight.armorStatMax", "0 or more");
    // What new heroes carry.
    expect(found({ potionItem: undefined, starterPotions: 0, races: { dwarf: { id: "dwarf" } }, defaultRace: "dwarf", "classes.knight.startingItems": { tonic: 2, club: 1 }, "races.dwarf.startingItems": { tonic: 1 } })).toEqual([]);
    expectOne({ potionItem: undefined }, "error", "starterPotions", "doesn't say which");
    expectOne({ "classes.knight.startingItems": { tonic: 0 } }, "error", "classes.knight.startingItems.tonic", "1 or more");
    expectOne({ "classes.knight.startingItems": { amulet: 1 } }, "error", "classes.knight.startingItems.amulet", 'There is no item "amulet"');
    expectOne({ "classes.knight.startingItems": ["tonic"] }, "error", "classes.knight.startingItems", "a table of item ids");
    // A game may have neither sneak nor spot.
    expect(found({ "checks.sneak": undefined, "checks.spot": undefined, "classes.knight.checks": undefined, "features.well.orChecks": undefined })).toEqual([]);
    expect(found({ races: { dwarf: { id: "dwarf", checks: { pray: "proficient" } } }, defaultRace: "dwarf" })).toEqual([]);
    expect(checkGame(game({ "checks.pray": { expert: "witch", target: 10 } }))).toContainEqual({
      level: "warning",
      where: "checks.pray.expert",
      message: 'Old way: put "checks": { "pray": "expert" } on the class witch instead.',
    });
    expectOne({ "checks.pray": { expert: "wich", target: 10 } }, "error", "checks.pray.expert", 'Did you mean "witch"');
    const checks = { "checks.sneak.stat": "dex", "checks.sneak.opposedBy": "spot", "enemies.rat.checks": { sneak: 2 } };
    expect(found({ stats, ...main, ...checks })).toEqual([]);
    expectOne({ stats, ...main, ...checks, "checks.sneak.stat": "luck" }, "error", "checks.sneak.stat", 'There is no stat "luck"');
    expectOne({ ...checks, "checks.sneak.opposedBy": "smell" }, "error", "checks.sneak.opposedBy", 'There is no check "smell"');
    expectOne({ ...checks, "enemies.rat.checks": { hide: 2 } }, "error", "enemies.rat.checks.hide", 'There is no check "hide"');
    expectOne({ ...checks, "enemies.rat.checks": { sneak: 1.5 } }, "error", "enemies.rat.checks.sneak", "whole number");
    expectOne({ "rules.checkBonus": undefined }, "error", "rules.checkBonus", "has no stat");
    expectOne({ stats, ...races, "classes.knight.stats": { stre: 15 } }, "error", "classes.knight.stats.stre", 'Did you mean "str"');
    expectOne({ stats, ...races, "classes.knight.stats": { str: 31 } }, "error", "classes.knight.stats.str", "1 to 30");
    expectOne({ stats, ...races, "classes.knight.stats": { str: 12.5 } }, "error", "classes.knight.stats.str", "whole");
    expectOne({ stats, ...races, "races.dwarf.stats": { str: 1.5 } }, "error", "races.dwarf.stats.str", "whole");
    expectOne({ stats, ...races, "classes.knight.stats": [15] }, "error", "classes.knight.stats", "table of scores");
    expectOne({ stats, "classes.knight.saves": ["con"] }, "error", "classes.knight.saves[0]", 'There is no save "con"');
    expectOne({ stats, "spells.lullaby.effects.0.save": "cha" }, "error", "spells.lullaby.effects[0].save", "There is no save");
  });

  it("knows enemies' scores and the saves they are good at", () => {
    expect(found({ "enemies.rat.stats": { dex: 14 }, "enemies.rat.saves": ["dex"] })).toEqual([]);
    expectOne({ "enemies.rat.saves": { dex: 2 } }, "error", "enemies.rat.saves", "a score of 14");
    expectOne({ "enemies.rat.saves": ["luck"] }, "error", "enemies.rat.saves[0]", 'There is no save "luck"');
    expectOne({ "enemies.rat.stats": { dex: 0 } }, "error", "enemies.rat.stats.dex", "1 to 30");
    expectOne({ stats: { str: {} }, "enemies.rat.stats": { stre: 12 } }, "error", "enemies.rat.stats.stre", 'Did you mean "str"');
  });

  it("knows the named attacks of enemies, and what each one needs", () => {
    const bow = { name: "shortbow", damage: { count: 1, sides: 6, bonus: 2 }, damageType: "fire" };
    expect(found({ "enemies.rat.attack.name": "bite", "enemies.rat.attack.or": [bow] })).toEqual([]);
    expectOne({ "enemies.rat.attack.or": [bow] }, "warning", "enemies.rat.attack.name", "no name");
    expectOne({ "enemies.rat.attack.name": "Bite" }, "error", "enemies.rat.attack.name", "lowercase");
    expectOne({ "enemies.rat.attack.name": "bite", "enemies.rat.attack.or": [{ ...bow, name: undefined }] }, "error", "enemies.rat.attack.or[0].name", "needs a name");
    expectOne({ "enemies.rat.attack.name": "bite", "enemies.rat.attack.or": [{ ...bow, damageType: "fyre" }] }, "error", "enemies.rat.attack.or[0].damageType", 'Did you mean "fire"');
    expectOne({ "enemies.rat.attack.name": "bite", "enemies.rat.attack.or": [{ ...bow, bonus: "x" }] }, "error", "enemies.rat.attack.or[0].bonus", "number");
    expectOne({ "enemies.rat.attack.or": "bow" }, "error", "enemies.rat.attack.or", "list");
  });

  it.each<[string, Record<string, unknown>, string, RegExp | string]>([
    ["an id that isn't the key", { "items.club.id": "clab" }, "items.club.id", /key is "club"/],
    ["a typo in an exit", { "rooms.gate.exits": ["hal"] }, "rooms.gate.exits", 'There is no room "hal". Did you mean "hall"?'],
    ["an unknown start room", { startRoom: "attic" }, "startRoom", 'no room "attic"'],
    ["an unknown class of a spell", { "spells.spark.classes": { wich: 1 } }, "spells.spark.classes.wich", 'Did you mean "witch"'],
    ["an unknown class of a weapon", { "items.club.class": "bard" }, "items.club.class", 'no class "bard"'],
    ["an item of no type", { "items.club.type": "wepon" }, "items.club.type", 'Did you mean "weapon"?'],
    ["a potion as a starter weapon", { "starterWeapons.knight": "tonic" }, "starterWeapons.knight", 'needs a weapon, and "tonic" is a potion'],
    ["a weapon as the potion of new heroes", { potionItem: "club" }, "potionItem", "needs a potion"],
    ["an unknown drop", { "enemies.rat.drops": [{ item: "tonik", chance: 0.5 }] }, "enemies.rat.drops[0].item", 'Did you mean "tonic"'],
    ["a chance that is a percentage", { "enemies.rat.drops": [{ item: "tonic", chance: 25 }] }, "enemies.rat.drops[0].chance", "from 0 to 1"],
    ["an unknown starter weapon", { "starterWeapons.knight": "clubb" }, "starterWeapons.knight", 'Did you mean "club"'],
    ["an unknown item on sale", { "shopItems.tonik": 3 }, "shopItems.tonik", 'Did you mean "tonic"'],
    ["an unknown loot item", { "features.well.rewards": [{ do: "loot", item: "gem", itemFrom: 5, gold: { count: 1, sides: 4, bonus: 0 } }] }, "features.well.rewards", 'no item "gem"'],
    ["an unknown enemy in a group", { "areas.cellar.groups": [{ enemies: ["rta"] }] }, "areas.cellar.groups[0].enemies", 'no enemy "rta"'],
    ["an unknown enemy summoned", { "skills.swarm.effects": [{ do: "summon", enemies: ["bat"] }] }, "skills.swarm.effects[0].enemies", 'no enemy "bat"'],
    ["an unknown title enemy", { "titles.slayer": "king" }, "titles.slayer", 'no enemy "king"'],
    ["an unknown renamed enemy", { renamedEnemies: { mouse: "bat" } }, "renamedEnemies.mouse", 'no enemy "bat"'],
    ["an unknown renamed room", { renamedRooms: { attic: "loft" } }, "renamedRooms.attic", 'no room "loft"'],
    ["an unknown area", { "scenarios.damp.area": "celar" }, "scenarios.damp.area", 'Did you mean "cellar"'],
    ["an unknown scenario", { "rooms.gate.scenario": "dam" }, "rooms.gate.scenario", 'Did you mean "damp"'],
    ["an unknown feature", { "rooms.hall.feature": "wall" }, "rooms.hall.feature", 'Did you mean "well"'],
    ["an unknown check", { "features.well.check": "prey" }, "features.well.check", 'Did you mean "pray"'],
    ["an unknown other check", { "features.well.orChecks": ["prey"] }, "features.well.orChecks", 'Did you mean "pray"'],
    ["a class without a starter weapon", { "starterWeapons.knight": undefined }, "starterWeapons.knight", "no starter weapon"],
    ["a check of a class that doesn't exist", { "classes.knight.checks": { sneek: "expert" } }, "classes.knight.checks.sneek", 'Did you mean "sneak"'],
    ["a check of a race that doesn't exist", { races: { dwarf: { id: "dwarf", checks: { prey: "expert" } } }, defaultRace: "dwarf" }, "races.dwarf.checks.prey", 'Did you mean "pray"'],
    ["a check level that is no level", { "classes.knight.checks": { sneak: "master" } }, "classes.knight.checks.sneak", '"proficient" or "expert"'],
    ["a one-way exit", { "rooms.gate.exits": [] }, "rooms.hall.exits", "no way back"],
    ["a room that leads to itself", { "rooms.gate.exits": ["hall", "gate"] }, "rooms.gate.exits", "leads to itself"],
    ["a room nobody reaches", { "rooms.cave": { scenario: "damp", exits: [] } }, "rooms.cave", "No way leads here"],
    ["a room boss that is no boss", { "enemies.queen.boss": undefined }, "rooms.throne.boss", "not a boss"],
    ["a canCamp that is no boolean", { "rooms.hall.canCamp": "no" }, "rooms.hall.canCamp", "false for a room"],
    ["a quiet that is no boolean", { "rooms.hall.quiet": "yes" }, "rooms.hall.quiet", "true for a room"],
    ["a boss in two rooms", { "rooms.hall.boss": "queen" }, "rooms.throne.boss", "already waits in hall"],
    ["a last boss that is no boss", { "enemies.rat.final": true }, "enemies.rat.final", "boss too"],
    ["two last bosses", { "enemies.queen.final": true, "enemies.rat.final": true, "enemies.rat.boss": true }, "enemies.queen.final", "one ending"],
    ["an unknown condition immunity", { "enemies.rat.conditionImmunities": ["dizzy"] }, "enemies.rat.conditionImmunities[0]", "prone"],
    ["a used skill with nothing to use", { "skills.grit.effects": [{ do: "moreAttacks", when: "always", perAction: 2 }] }, "skills.grit.effects", "no effect to use"],
    ["a passive skill that only does something when it is used", { "skills.flurry.effects": [{ do: "roll", gives: "advantage" }] }, "skills.flurry.effects", "never does anything"],
    ["a block that doesn't exist", { "skills.grit.effects": [{ do: "heall" }] }, "skills.grit.effects[0].do", 'Did you mean "heal"'],
    ["a mark that is not for an enemy", { "skills.taunt.effects": [{ do: "mark", to: "self" }] }, "skills.taunt.effects[0].to", "Use: enemy"],
    ["a condition with a save the game doesn't have", { "spells.lullaby.effects.0.save": "wiz" }, "spells.lullaby.effects[0].save", 'Did you mean "wis"'],
    ["a spell's condition the game doesn't have", { "spells.lullaby.effects.0.condition": "dazed" }, "spells.lullaby.effects[0].condition", 'no condition "dazed"'],
    ["the old status", { "spells.lullaby.status": "asleep" }, "spells.lullaby.status", "is gone from spells"],
    ["a shield without reaction", { "spells.ward.reaction": undefined }, "spells.ward.reaction", "reaction: true"],
    ["a spell that does nothing", { "spells.spark.effects": [] }, "spells.spark", "does nothing"],
    ["a spell of a class at no whole level", { "spells.spark.classes": { witch: 0 } }, "spells.spark.classes.witch", "whole number"],
    ["a spell in the old class and level", { "spells.spark.class": "witch" }, "spells.spark.class", "now one field"],
    ["a summon spell of a class", { "spells.spark.effects.1": { do: "summon", enemies: ["rat"] } }, "spells.spark.effects[1]", "Only enemies"],
    ["a summon spell that calls nobody", { ...calling([]), ...fromMechanic("howl") }, "spells.howl.effects[0].enemies", "calls nobody"],
    ["an unknown enemy summoned by a spell", { ...calling(["bat"]), ...fromMechanic("howl") }, "spells.howl.effects[0].enemies", 'no enemy "bat"'],
    ["a summon spell in the spells of an enemy", { ...calling(["rat"]), "enemies.queen.spells": ["howl"] }, "enemies.queen.spells", "mechanic"],
    ["a mechanic that casts an unknown spell", { "enemies.queen.mechanics": [{ when: { hpBelow: 0.5 }, cast: "hwl" }] }, "enemies.queen.mechanics[0].cast", "no spell"],
    ["a mechanic that uses an unknown skill", { "enemies.queen.mechanics": [{ when: { hpBelow: 0.5 }, use: "swarn" }] }, "enemies.queen.mechanics[0].use", 'Did you mean "swarm"'],
    ["a mechanic with a spell and a skill", { "enemies.queen.mechanics": [{ when: { hpBelow: 0.5 }, cast: "spark", use: "swarm" }] }, "enemies.queen.mechanics[0]", "one of"],
    ["a mechanic with nothing to trigger", { "enemies.queen.mechanics": [{ when: { hpBelow: 0.5 }, uses: 1 }] }, "enemies.queen.mechanics[0]", "one of"],
    ["a mechanic that casts a reaction", { "enemies.queen.mechanics": [{ when: { hpBelow: 0.5 }, cast: "ward" }] }, "enemies.queen.mechanics[0].cast", "can't cast reactions"],
    ["a mechanic without a condition", { "enemies.queen.mechanics": [{ cast: "spark" }] }, "enemies.queen.mechanics[0].when", "condition"],
    ["a mechanic with an unknown condition", { "enemies.queen.mechanics": [{ when: { hpBelw: 0.5 }, cast: "spark" }] }, "enemies.queen.mechanics[0].when.hpBelw", 'Did you mean "hpBelow"'],
    ["a mechanic with an unknown field", { "enemies.queen.mechanics": [{ when: { alone: true }, cast: "spark", cots: "free" }] }, "enemies.queen.mechanics[0].cots", 'Did you mean "cost"'],
    ["a mechanic with a percentage", { "enemies.queen.mechanics": [{ when: { hpBelow: 50 }, cast: "spark" }] }, "enemies.queen.mechanics[0].when.hpBelow", "from 0 to 1"],
    ["a mechanic from round 0", { "enemies.queen.mechanics": [{ when: { fromRound: 0 }, cast: "spark" }] }, "enemies.queen.mechanics[0].when.fromRound", "1 or more"],
    ["a mechanic with alone as a word", { "enemies.queen.mechanics": [{ when: { alone: "yes" }, cast: "spark" }] }, "enemies.queen.mechanics[0].when.alone", "true or false"],
    ["a mechanic with MP as a fraction", { "enemies.queen.mechanics": [{ when: { mpAtLeast: 1.5 }, cast: "spark" }] }, "enemies.queen.mechanics[0].when.mpAtLeast", "0 or more"],
    ["a mechanic that pays with something that isn't a boolean", { "enemies.queen.mechanics": [{ when: { alone: true }, cast: "spark", pays: "yes" }] }, "enemies.queen.mechanics[0].pays", "true or false"],
    ["a mechanic with no uses", { "enemies.queen.mechanics": [{ when: { alone: true }, cast: "spark", uses: 0 }] }, "enemies.queen.mechanics[0].uses", "1 or more"],
    ["a mechanic with an unknown cost", { "enemies.queen.mechanics": [{ when: { alone: true }, cast: "spark", cost: "actoin" }] }, "enemies.queen.mechanics[0].cost", 'Did you mean "action"'],
    ["mechanics that are no list", { "enemies.queen.mechanics": {} }, "enemies.queen.mechanics", "list"],
    ["a short XP table", { "rules.xpTable": [0, 100] }, "rules.xpTable", "maxLevel is 3"],
    ["a short MP table", { "rules.mpTable": [4] }, "rules.mpTable", "maxLevel is 3"],
    ["XP that doesn't go up", { "rules.xpTable": [0, 300, 100] }, "rules.xpTable", "go up"],
    ["a table by level that starts late", { "rules.proficiency": [[2, 2]] }, "rules.proficiency", "start at level 1"],
    ["armor out of order", { "classes.knight.armor": [[1, 10], [1, 12]] }, "classes.knight.armor", "go up"],
    ["explore out of order", { "rules.exploreTable": [["battle", 15], ["nothing", 10], ["treasure", 20]] }, "rules.exploreTable", "go up"],
    ["explore stopping early", { "rules.exploreTable": [["battle", 15]] }, "rules.exploreTable", "before 20"],
    ["a die with no faces", { "items.club.damage": { count: 1, sides: 0, bonus: 0 } }, "items.club.damage", "can't be rolled"],
    ["a hurt die with no faces", { "features.well.hurt.sides": 0 }, "features.well.hurt.sides", "1 face"],
    ["a share above 1", { "rules.sellShare": 2 }, "rules.sellShare", "from 0 to 1"],
    ["a summon list that is empty", { "skills.swarm.effects": [{ do: "summon", enemies: [] }] }, "skills.swarm.effects[0].enemies", "calls nobody"],
    ["an enemy skill that isn't there", { "enemies.queen.skills": ["swam"] }, "enemies.queen.skills", 'Did you mean "swarm"'],
    ["an enemy spell that isn't there", { "enemies.rat.spells": ["sparc"] }, "enemies.rat.spells", 'Did you mean "spark"'],
    ["an enemy with a reaction spell", { "enemies.rat.spells": ["ward"] }, "enemies.rat.spells", "can't cast reactions"],
    ["an enemy with a spell on itself", { "spells.spark.effects.1": { do: "heal", dice: d6 }, "spells.spark.effects.0": { do: "roll", gives: "advantage" }, "enemies.rat.spells": ["spark"] }, "enemies.rat.spells", "do something to the hero"],
    ["a save that doesn't exist", { "classes.knight.saves": ["dex", "str"] }, "classes.knight.saves[1]", 'no save "str"'],
    ["an enemy MP below 0", { "enemies.rat.mp": -1 }, "enemies.rat.mp", "0 or more"],
    ["an enemy spell DC with decimals", { "enemies.rat.spellDc": 11.5 }, "enemies.rat.spellDc", "whole number"],
    ["a skill that costs 0 HP", { "skills.grit.hp": 0 }, "skills.grit.hp", "1 or more"],
    ["a spell that costs half an HP", { "spells.spark.hp": 1.5 }, "spells.spark.hp", "whole number"],
    ["a skill cost that doesn't exist", { "skills.swarm.cost": "never" }, "skills.swarm.cost", 'no cost "never"'],
    ["a skill of a class at no whole level", { "skills.grit.classes": { knight: 1.5 } }, "skills.grit.classes.knight", "whole number"],
    ["skill classes that are not a map", { "skills.grit.classes": ["knight"] }, "skills.grit.classes", "Write it as"],
    ["a skill of an unknown class", { "skills.grit.classes": { nite: 1 } }, "skills.grit.classes.nite", 'no class "nite"'],
    ["a share of HP above 1", { "skills.swarm.below": 2 }, "skills.swarm.below", "from 0 to 1"],
    ["a class with Pack Tactics", { "skills.flurry.effects": [{ do: "roll", when: "always", gives: "advantage", if: "pack" }] }, "skills.flurry.effects", "the hero has no pack"],
    ["a class that calls others", { "skills.swarm.classes": { knight: 1 } }, "skills.swarm.effects[0]", "Only enemies can call others"],
    ["an enemy with an effect enemies can't use", { "skills.taunt.classes": undefined, "enemies.rat.skills": ["taunt"] }, "skills.taunt.effects[0]", '"mark"'],
    ["an enemy with extra damage that is not on the wounded", { "skills.flurry.effects": [{ do: "damage", when: "hit", dice: { count: 1, sides: 6, bonus: 0 }, if: "marked" }], "skills.flurry.classes": undefined, "enemies.rat.skills": ["flurry"] }, "skills.flurry.effects[0]", 'if: "marked"'],
    ["an enemy with a reaction", { "skills.brace.classes": undefined, "skills.brace.effects": [{ do: "moreAttacks", when: "always", perAction: 2 }], "enemies.rat.skills": ["brace"] }, "skills.brace.cost", "no reactions"],
    ["races without a default one", { races: { elf: { id: "elf" } } }, "defaultRace", "id of a race"],
    ["an unknown default race", { races: { elf: { id: "elf" } }, defaultRace: "elv" }, "defaultRace", 'Did you mean "elf"'],
    ["genders without a default one", { genders: { female: { id: "female" } } }, "defaultGender", "id of a gender"],
    ["a race that changes something else", { races: { elf: { id: "elf", armour: 1 } }, defaultRace: "elf" }, "races.elf.armour", 'Did you mean "armor"'],
    ["a race bonus that isn't whole", { races: { elf: { id: "elf", armor: 0.5 } }, defaultRace: "elf" }, "races.elf.armor", "whole number"],
    ["a race with a healing of 0", { races: { elf: { id: "elf", healing: 0 } }, defaultRace: "elf" }, "races.elf.healing", "above 0"],
    ["a race whose magic resistance is not true or false", { races: { elf: { id: "elf", magicResistance: "yes" } }, defaultRace: "elf" }, "races.elf.magicResistance", "true or false"],
    ["a race with a bonus to spell saves that is not whole", { races: { elf: { id: "elf", spellSaves: 1.5 } }, defaultRace: "elf" }, "races.elf.spellSaves", "whole number"],
    ["a subrace of a race the game doesn't have", { races: { elf: { id: "elf" }, wood: { id: "wood", of: "elfs" } }, defaultRace: "wood" }, "races.wood.of", "elf"],
    ["a subrace of itself", { races: { wood: { id: "wood", of: "wood" } }, defaultRace: "wood" }, "races.wood.of", "of itself"],
    ["a subrace of a subrace", { races: { elf: { id: "elf" }, wood: { id: "wood", of: "elf" }, deep: { id: "deep", of: "wood" } }, defaultRace: "deep" }, "races.deep.of", "subrace already"],
    ["a default race that has subraces", { races: { elf: { id: "elf" }, wood: { id: "wood", of: "elf" } }, defaultRace: "elf" }, "defaultRace", "has playable subraces"],
    ["a default race that is not playable", { races: { elf: { id: "elf" }, orc: { id: "orc", playable: false } }, defaultRace: "orc" }, "defaultRace", "not playable"],
    ["no playable race", { races: { orc: { id: "orc", playable: false } }, defaultRace: "orc" }, "races", "No race is playable"],
    ["a playable that is not true or false", { races: { elf: { id: "elf", playable: "no" } }, defaultRace: "elf" }, "races.elf.playable", "true or false"],
    ["a race with 5 for its 5% of HP back each turn", { races: { elf: { id: "elf", regeneratesHp: 5 } }, defaultRace: "elf" }, "races.elf.regeneratesHp", "share of its HP"],
    ["a race with a negative MP regen", { races: { elf: { id: "elf", mpRegen: -1 } }, defaultRace: "elf" }, "races.elf.mpRegen", "0 or more"],
    ["an unknown damage type in a list of a race", { races: { elf: { id: "elf", resists: ["fyre"] } }, defaultRace: "elf" }, "races.elf.resists", 'Did you mean "fire"'],
    ["an unknown damage type of a weapon", { "items.club.damageType": "slashin" }, "items.club.damageType", 'Did you mean "slashing"'],
    ["an unknown damage type of a throwable", { "items.flask.damageType": "fyre" }, "items.flask.damageType", 'Did you mean "fire"'],
    ["a throwable with a die with no faces", { "items.flask.damage": { count: 1, sides: 0, bonus: 0 } }, "items.flask.damage", "can't be rolled"],
    ["a throwable as a starter weapon", { "starterWeapons.knight": "flask" }, "starterWeapons.knight", 'needs a weapon, and "flask" is a throwable'],
    ["an unknown damage type of a spell", { "spells.spark.effects.0.damageType": "fyre" }, "spells.spark.effects[0].damageType", 'Did you mean "fire"'],
    ["an unknown damage type of an attack", { "enemies.rat.attack.damageType": "bite" }, "enemies.rat.attack.damageType", 'no damage type "bite"'],
    ["an unknown damage type in a list of an enemy", { "enemies.rat.weak": ["fyre"] }, "enemies.rat.weak", 'Did you mean "fire"'],
    ["an unknown damage type in a table of an enemy", { "enemies.rat.resists": { fyre: 20 } }, "enemies.rat.resists.fyre", 'Did you mean "fire"'],
    ["a resisted percent above 100", { "enemies.rat.resists": { fire: 120 } }, "enemies.rat.resists.fire", "from 1 to 100"],
    ["a weak percent that isn't whole", { "enemyTypes.vermin.weak": { fire: 0.5 } }, "enemyTypes.vermin.weak.fire", "0 or more"],
    ["immune as a table", { "enemyTypes.vermin.immune": { fire: 100 } }, "enemyTypes.vermin.immune", "A list of damage type ids"],
    ["an unknown damage type in stoppedBy", { "enemies.rat.regenerates": 2, "enemies.rat.stoppedBy": ["fyre"] }, "enemies.rat.stoppedBy", 'Did you mean "fire"'],
    ["an unknown damage type in a list of a type", { "enemyTypes.vermin.immune": ["posion"] }, "enemyTypes.vermin.immune", 'no damage type "posion"'],
    ["an unknown enemy type", { "enemies.rat.type": "vermn" }, "enemies.rat.type", 'Did you mean "vermin"'],
    ["a damage type in a group that isn't there", { "damageTypes.fire.of": "magik" }, "damageTypes.fire.of", 'no damage type "magik"'],
    ["a damage type in a group of itself", { "damageTypes.fire.of": "fire" }, "damageTypes.fire.of", "of itself"],
    ["a group in a group", { "damageTypes.fire.of": "slashing", "damageTypes.slashing.of": "poison" }, "damageTypes.fire.of", "a group has none above it"],
    ["a weapon that deals a group", { "damageTypes.fire.of": "slashing" }, "items.club.damageType", "deals no damage itself"],
    ["extra damage that is not a list", { "items.club.extraDamage": { damage: "1d4", damageType: "fire" } }, "items.club.extraDamage", "A list of the damage"],
    ["extra damage with no type", { "items.club.extraDamage": [{ damage: { count: 1, sides: 4, bonus: 0 } }] }, "items.club.extraDamage", "A list of the damage"],
    ["extra damage of an unknown type", { "items.club.extraDamage": [{ damage: { count: 1, sides: 4, bonus: 0 }, damageType: "fyre" }] }, "items.club.extraDamage[0].damageType", 'Did you mean "fire"'],
    ["extra damage that can't be rolled", { "enemies.rat.attack.extraDamage": [{ damage: { count: 1, sides: 0, bonus: 0 }, damageType: "fire" }] }, "enemies.rat.attack.extraDamage[0].damage", "can't be rolled"],
    ["extra damage of a group", { "damageTypes.fire.of": "slashing", "items.club.damageType": "fire", "enemies.rat.attack.extraDamage": [{ damage: { count: 1, sides: 4, bonus: 0 }, damageType: "slashing" }] }, "enemies.rat.attack.extraDamage[0].damageType", "deals no damage itself"],
    ["a share of MP back each turn above 1", { "enemies.queen.mp": 10, "enemies.queen.regeneratesMp": 1.5 }, "enemies.queen.regeneratesMp", "up to 1"],
    ["a share of MP back each turn of a type of 0", { "enemyTypes.vermin.regeneratesMp": 0 }, "enemyTypes.vermin.regeneratesMp", "above 0"],
    ["a damage type with no table", { damageTypes: undefined }, "items.club.damageType", 'no damage type "slashing"'],
    ["a spell with the old fire", { "spells.spark.fire": true }, "spells.spark.fire", "stoppedBy"],
    ["healing that is not a number", { "enemyTypes.vermin.healing": "half" }, "enemyTypes.vermin.healing", "has to be a number"],
    ["advantage of one die", { "rules.advantage": { dice: 1 } }, "rules.advantage", "from 2 to 10"],
    ["advantage both ways", { "rules.advantage": { dice: 2, bonus: 5 } }, "rules.advantage", "Not both"],
    ["advantage that adds nothing", { "rules.advantage": { bonus: 0 } }, "rules.advantage", "from 1 to 20"],
    ["weak damage below 1", { "rules.damage": { weak: 0.5, resists: 0.5 } }, "rules.damage.weak", "1 or more"],
    ["resisted damage above 1", { "rules.damage": { weak: 2, resists: 2 } }, "rules.damage.resists", "from 0 to 1"],
    ["a damage type that isn't an object", { "damageTypes.fire": 3 }, "damageTypes.fire", "must be an object"],
    ["a missing table", { titles: undefined }, "titles", 'no "titles"'],
  ])("error: %s", (_, changes, where, message) => {
    expectOne(changes, "error", where, message);
  });

  it.each<[string, Record<string, unknown>, string]>([
    ["an enemy nobody meets", { "enemies.bat": game().enemies.rat }, "enemies.bat"],
    ["an item nowhere", { "items.gem": { id: "gem", type: "potion", effect: {} } }, "items.gem"],
    ["a weapon nowhere", { "items.axe": { id: "axe", type: "weapon", damage: { count: 1, sides: 8, bonus: 0 } } }, "items.axe"],
    ["a feature in no room", { "rooms.hall.feature": undefined }, "features.well"],
    ["a scenario without rooms", { "scenarios.dry": { area: "cellar" } }, "scenarios.dry"],
    ["an area without rooms", { "areas.roof": { levels: [1, 3], groups: [{ enemies: ["rat"] }] } }, "areas.roof"],
    ["a class that casts at level 1 but does no damage", { "spells.spark.classes": { witch: 2 }, "spells.lullaby.classes": { witch: 1 } }, "classes.witch"],
    ["a spell above the last level", { "spells.lullaby.classes": { witch: 9 } }, "spells.lullaby.classes.witch"],
    ["an enemy that can't pay its spell", { "enemies.rat.spells": ["lullaby"] }, "enemies.rat.mp"],
    ["a damage spell without a damage type", { "spells.spark.effects.0.damageType": undefined }, "spells.spark.effects[0].damageType"],
    ["MP back each turn with no MP", { "enemies.queen.regeneratesMp": 0.1 }, "enemies.queen.regeneratesMp"],
    ["stoppedBy on an enemy that doesn't regenerate", { "enemies.rat.stoppedBy": ["fire"] }, "enemies.rat.stoppedBy"],
    ["a skill nobody knows", { "skills.howl": { id: "howl", cost: "bonus", uses: 1, effects: [{ do: "summon", enemies: ["rat"] }] } }, "skills.howl"],
    ["a skill that never stops calling", { "skills.swarm.uses": undefined }, "skills.swarm.uses"],
    ["a spell of enemies that nobody casts", calling(["rat"]), "spells.howl"],
    ["a mechanic without a condition field", { "enemies.queen.mechanics": [{ when: {}, cast: "spark" }] }, "enemies.queen.mechanics[0].when"],
    ["a mechanic that pays with a cost too", { "enemies.queen.mechanics": [{ when: { alone: true }, cast: "spark", pays: true, cost: "action" }] }, "enemies.queen.mechanics[0].cost"],
    ["a mechanic that pays an MP the enemy never has", { "spells.lullaby.classes": { witch: 2 }, "enemies.queen.mechanics": [{ when: { alone: true }, cast: "lullaby", pays: true }] }, "enemies.queen.mechanics[0].pays"],
    ["a skill above the last level", { "skills.brace.classes": { knight: 9 } }, "skills.brace.classes.knight"],
    ["an enemy with a level of its own", { "enemies.rat.level": 3 }, "enemies.rat.level"],
    ["a scenario of an enemy outside its areas", { "enemies.queen.scenarios": ["damp"] }, "enemies.queen.scenarios"],
  ])("warning: %s", (_, changes, where) => {
    expect(checkGame(game(changes))).toEqual([{ level: "warning", where, message: expect.any(String) }]);
  });

  it("accepts mechanics, and the spells without a class that they cast", () => {
    const changes = { ...calling(["rat"]), "enemies.queen.mechanics": [{ when: { hpBelow: 0.5, fromRound: 2, alone: false, mpAtLeast: 3 }, cast: "howl", cost: "action", uses: 2 }, { when: { alone: true }, use: "swarm", cost: "free" }] };
    expect(found(changes)).toEqual([]);
  });

  it("counts the skill of a mechanic as known", () => {
    expect(found({ "skills.howl": { id: "howl", cost: "bonus", uses: 1, effects: [{ do: "summon", enemies: ["rat"] }] }, "enemies.queen.mechanics": [{ when: { alone: true }, use: "howl" }] })).toEqual([]);
  });

  it("accepts a game with healing and the damage numbers", () => {
    expect(found({ "enemyTypes.vermin.healing": -1, "rules.damage": { weak: 1.5, resists: 0 } })).toEqual([]);
    expect([{ dice: 3 }, { bonus: 5 }].flatMap((advantage) => found({ "rules.advantage": advantage }))).toEqual([]);
  });

  it("accepts a race with defenses and healing", () => {
    expect(found({ races: { elf: { id: "elf", armor: 1, weak: ["fire"], resists: ["slashing"], immune: [], healing: 0.5, regeneratesHp: 0.05, regeneratesMp: 0.1 } }, defaultRace: "elf" })).toEqual([]);
    expect(found({ races: { elf: { id: "elf", weak: { fire: 50, slashing: 0 }, resists: { slashing: 20 } } }, defaultRace: "elf" })).toEqual([]);
  });

  it("knows the scenarios of enemies: an unknown one, and a group no scenario takes", () => {
    expect(checkGame(game({ "enemies.rat.scenarios": ["damp"] }))).toEqual([]);
    expect(checkGame(game({ "enemies.rat.scenarios": ["dmp"] })).map((p) => [p.level, p.where])).toContainEqual(["error", "enemies.rat.scenarios"]);
    const split = { "scenarios.dry": { area: "cellar" }, "rooms.gate.scenario": "dry", "enemies.rat.scenarios": ["damp", "dry"], "skills.swarm.effects": [{ do: "summon", enemies: ["rat"] }] };
    expect(checkGame(game({ ...split, "areas.cellar.groups": [{ enemies: ["rat"] }, { enemies: ["rat", "rat"] }] }))).toEqual([]);
    const apart = { ...split, "enemies.rat.scenarios": ["damp"], "enemies.mole": { hp: 4, ac: 10, initiative: 0, attack: { bonus: 2, damage: { count: 1, sides: 4, bonus: 0 }, count: 1 }, saves: { dex: 0, con: 0, wis: 0 }, xpReward: 10, goldReward: 1, scenarios: ["dry"] } };
    expect(checkGame(game({ ...apart, "areas.cellar.groups": [{ enemies: ["rat"] }, { enemies: ["mole"] }, { enemies: ["rat", "mole"] }] })).map((p) => p.where)).toContain("areas.cellar.groups[2]");
  });

  it("knows the places of a group, and lets a room or an area have no monsters", () => {
    const dry = { "scenarios.dry": { area: "cellar" }, "rooms.gate.scenario": "dry" };
    // Both scenarios have somebody at every level.
    expect(found({ ...dry, "areas.cellar.groups": [{ enemies: ["rat"], scenarios: ["dry"] }, { enemies: ["rat", "rat"], scenarios: ["damp"] }] })).toEqual([]);
    expect(found({ ...dry, "areas.cellar.groups": [{ enemies: ["rat"], rooms: ["gate"] }, { enemies: ["rat", "rat"], scenarios: ["damp"] }] })).toEqual([]);
    // A room nobody comes to at some levels, or an area without monsters, is calm: that is fine.
    expect(found({ ...dry, "areas.cellar.groups": [{ enemies: ["rat"], scenarios: ["dry"] }, { enemies: ["rat", "rat"], scenarios: ["damp"], minLevel: 2 }] })).toEqual([]);
    expect(found({ "areas.cellar.groups": [] }).filter((p) => p.includes(" areas."))).toEqual([]);
    expectOne({ "areas.cellar.groups": [{ enemies: ["rat"], scenarios: ["dmp"] }] }, "error", "areas.cellar.groups[0].scenarios", 'Did you mean "damp"');
    expectOne({ "areas.cellar.groups": [{ enemies: ["rat"], rooms: ["gat"] }] }, "error", "areas.cellar.groups[0].rooms", 'Did you mean "gate"');
    const roof = { "areas.roof": { levels: [1, 3], groups: [{ enemies: ["rat"] }] }, "scenarios.top": { area: "roof" }, "rooms.throne.scenario": "top" };
    expectOne({ ...roof, "areas.cellar.groups": [{ enemies: ["rat"] }, { enemies: ["rat"], scenarios: ["top"], rooms: ["throne"] }] }, "error", "areas.cellar.groups[1].scenarios", '"top" is not a scenario of this area');
    expectOne({ ...roof, "areas.cellar.groups": [{ enemies: ["rat", "rat", "rat", "rat", "rat", "rat"] }] }, "error", "areas.cellar.groups[0].enemies", "a group has 5 at most");
    expectOne({ ...roof, "areas.cellar.groups": [{ enemies: ["rat"] }, { enemies: ["rat"], rooms: ["throne"] }] }, "error", "areas.cellar.groups[1].rooms", '"throne" is not a room of this area');
  });

  it("never throws, and goes on with the rest", () => {
    const junk = [null, 7, "x", [], {}];
    for (const table of Object.keys(game())) {
      for (const value of junk) expect(() => found({ [table]: value })).not.toThrow();
    }
    for (const value of junk) {
      expect(() => found({ "rooms.gate": value, "areas.cellar.groups": value, "skills.grit.effects": value, "rules.exploreTable": value })).not.toThrow();
    }
    expect(() => checkGame(null as never)).not.toThrow();
    expect(found({ "rooms.gate": null, "shopItems.gem": 1 }).join("\n")).toContain('no item "gem"');
  });
});
