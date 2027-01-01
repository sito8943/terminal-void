import { describe, expect, it } from "vitest";
import { withoutSpellInBlocks, doesOf, endKeepingUp, firstBlock, firstSendsBack, fromLevelRows, kindOf, landingOf, levelRows, momentsFor, neededBy, passiveKinds, poolsFor, setPool, setSharedUses, usedKinds, withDice, withDoes, withField, withHitSpell, withLanding, withMoment, withOwnDamage, withPool, withSaves, withTarget, withUse } from "./blocks";
import type { EffectMoment } from "@terminal-void/engine";
import { changedData } from "./data";
import { withEdit } from "./project";
import { addSubrace, addThing, otherChecks, checkLevelsOf, setCheckLevel, givesOf, npcsIn, setGives, setStartingItem, startingItemsOf, isDefault, raceAbove, setDefault, subracesIn, modifierOf, savesIn, savesOf, scoresOf, setScore, signed, challengeOf, roomsWith, roomsWithoutBoss, setBossOf, scenariosOfEnemy, setScenariosOf, areasWith, blockersOf, droppersOf, joinArea, leaveArea, percentOf, removeThing, setDrops, setCalled, calledBy, callersOf, setEffect, setSaves, setSpells, castersOf, defensePercentOf, defensesOf, enemiesOfType, setDefenses, setPercent, withoutDamageType, withoutStat, usersOfDamage, dealtTypesIn, groupOf, groupsFor, takenPercentOf, movableToGroup, moveToGroup, typesInGroup, shareOf, takenIds, enemiesWith, mechanicsOf, newMechanic, setMechanics, withCondition, withCost, withPays, withTrigger, withUses, triggerOf } from "./things";
import type { BlockData, Edit, GameTables, MoveTable, Project, TextRow } from "./types";

const data: GameTables = {
  enemies: { rat: { hp: 4 }, king: { hp: 60, boss: true, skills: ["horde"], spells: ["spark"], drops: [{ item: "relic", chance: 1 }, { item: "tonic", chance: 0.5 }] }, bat: { hp: 2 } },
  skills: { horde: { cost: "action", uses: 1, below: 0.5, effects: [{ do: "summon", enemies: ["rat", "bat"] }] } },
  items: { club: { type: "weapon", damage: "1d4" }, sword: { type: "weapon", class: "guard", damage: "1d8" }, relic: { type: "weapon", class: "guard", damage: "2d8" }, tonic: { type: "potion", effect: { hp: "2d4+2" } }, rum: { type: "potion", effect: { hp: "1d6", mp: "1d4" } } },
  classes: { guard: { hitDie: 10 }, monk: { hitDie: 8 } },
  races: { human: {}, dwarf: { hpPerLevel: 1 } },
  spells: { spark: { classes: { monk: 1 } } },
  features: { chest: { rewards: [{ do: "loot", item: "rum" }] } },
  areas: { sewer: { levels: [1, 2], groups: [{ enemies: ["rat"], weight: 2 }, { enemies: ["rat", "bat"] }] }, tower: { groups: [{ enemies: ["bat"] }] } },
  rooms: { throne: { boss: "king" } },
  game: {
    potionItem: "tonic",
    defaultRace: "human",
    starterWeapons: { guard: "club", monk: "club" },
    shopItems: { tonic: 15, sword: 40, rum: 9 },
    sellValues: { club: 10 },
    titles: { kingslayer: "king" },
    renamedEnemies: { lich: "king" },
  },
};
const text = (path: string, en: string, es: string | null = null): TextRow => ({ path: path.split("."), blanks: [], values: { en, es } });
const texts = [
  text("content.enemies.rat", "Rat", "Rata"),
  text("content.enemies.king", "King"),
  text("content.titles.kingslayer", "Slayer"),
  text("content.skills.horde.name", "Horde"),
  text("content.skills.horde.used", "Come!"),
  text("content.items.tonic.name", "Tonic"),
  text("content.items.tonic.description", "Restores 2d4+2 HP, not 12d4+2.", "Cura 2d4+2."),
];
const project: Project = { name: "x", tables: [], settings: [], rules: [], problems: [], editing: { langs: ["en", "es"], mainLang: "en", lang: "en", texts, menus: null, data, places: null, screenPlaces: null, credits: null, pictures: {}, songs: {} } };
/** Edited data read by any path: the tests know what they look for. */
interface Deep {
  [key: string]: Deep;
}
const after = (edits: readonly Edit[]) => edits.reduce(changedData, data) as Deep;
/** Each edit has to say what was there, or it could not be saved or undone. */
const undone = (edits: readonly Edit[]) => edits.map((edit) => ({ ...edit, value: edit.was, was: edit.value })).toReversed().reduce(withEdit, edits.reduce(withEdit, project));
const langs = ["en", "es"];

it("adds one like another, without what makes that one special", () => {
  const edits = addThing(data, texts, { table: "enemies", id: "queen", names: { en: " Queen ", es: "" }, like: "king" });
  expect(after(edits).enemies.queen).toEqual({ hp: 60, skills: ["horde"], spells: ["spark"] });
  expect(edits.filter(({ file }) => file.startsWith("texts"))).toEqual([{ file: "texts/en.json", path: ["content", "enemies", "queen"], value: "Queen", was: null }]);
  expect(after(addThing(data, texts, { table: "items", id: "relic_2", names: {}, like: "relic" })).items.relic_2).toEqual({ type: "weapon", class: "guard", damage: "2d8" });
  expect(after(addThing(data, texts, { table: "enemies", id: "ant", names: {}, like: undefined })).enemies.ant.attack.damage).toBe("1d6");
});

it("adds what a new one needs to work", () => {
  const scout = after(addThing(data, texts, { table: "classes", id: "scout", names: {}, like: "guard" })).game;
  expect(scout.starterWeapons.scout).toBe("club");
  const fresh = (type?: "potion" | "throwable") => after(addThing({ items: {} }, texts, { table: "items", id: "new", names: {}, like: undefined, type })).items;
  expect([fresh().new.type, fresh("potion").new.type, fresh("throwable").new.type]).toEqual(["weapon", "potion", "throwable"]);
  expect(fresh("throwable").new.damage).toBe("2d6");
  const words = addThing(data, texts, { table: "items", id: "ale", names: { en: "Ale", es: "" }, like: "tonic" }).filter(({ file }) => file.startsWith("texts"));
  expect(words.map(({ value }) => value)).toEqual([{ name: "Ale", description: "Restores 2d4+2 HP, not 12d4+2." }]);
  expect(takenIds(data, "enemies")).toContain("lich");
});

it("puts an enemy in an area and takes it out, and the others stay", () => {
  expect(areasWith(data, "bat")).toEqual(["sewer", "tower"]);
  expect(after(joinArea(data, "rat", "tower")).areas.tower.groups).toEqual([{ enemies: ["bat"] }, { enemies: ["rat"] }]);
  expect(after(leaveArea(data, "rat", "sewer")).areas.sewer).toEqual({ levels: [1, 2], groups: [{ enemies: ["bat"] }] });
});

it("takes an enemy out from everywhere, and puts it back", () => {
  const next = after(removeThing(data, texts, langs, "enemies", "bat"));
  expect(next.enemies).toEqual({ rat: { hp: 4 }, king: (data.enemies as Deep).king });
  expect(next.skills.horde.effects).toEqual([{ do: "summon", enemies: ["rat"] }]);
  expect([next.areas.sewer.groups, next.areas.tower.groups]).toEqual([[{ enemies: ["rat"], weight: 2 }, { enemies: ["rat"] }], []]);
  const king = removeThing(data, texts, langs, "enemies", "king");
  expect([after(king).rooms.throne, after(king).game.titles, after(king).game.renamedEnemies]).toEqual([{}, {}, {}]);
  expect(king.filter(({ file }) => file === "texts/en.json").map(({ path }) => path[1])).toEqual(["titles", "enemies"]);
  for (const edits of [king, removeThing(data, texts, langs, "enemies", "bat"), removeThing(data, texts, langs, "skills", "horde"), removeThing(data, texts, langs, "items", "tonic"), removeThing(data, texts, langs, "items", "sword"), removeThing(data, texts, langs, "classes", "guard")]) {
    expect(undone(edits).editing.data).toEqual(data);
    // Each one in its place: the shop lists them in this order.
    expect(JSON.stringify(undone(edits).editing.data)).toBe(JSON.stringify(data));
    expect(undone(edits).editing.texts).toEqual(texts);
  }
});

it("a skill of enemies: who it calls, a new one like it, and without it nobody has it", () => {
  expect(after(setCalled(data, "horde", ["bat"])).skills.horde).toEqual({ cost: "action", uses: 1, below: 0.5, effects: [{ do: "summon", enemies: ["bat"] }] });
  expect(after(setCalled(data, "horde", [])).skills.horde.effects).toEqual([]);
  const words = addThing(data, texts, { table: "skills", id: "pack", names: { en: "Pack" }, like: "horde" }).filter(({ file }) => file.startsWith("texts"));
  expect(words.map(({ value }) => value)).toEqual([{ name: "Pack", used: "Come!" }]);
  const next = after(removeThing(data, texts, langs, "skills", "horde"));
  expect([next.enemies.king.skills, next.skills]).toEqual([undefined, {}]);
});

it("skills and spells: a new one starts valid, and spells keep their texts", () => {
  const skill = after(addThing(data, texts, { table: "skills", id: "rest", names: {}, like: undefined })).skills.rest;
  expect(skill).toEqual({ cost: "bonus", effects: [{ do: "heal", dice: "1d6" }] });
  const spell = after(addThing(data, texts, { table: "spells", id: "zap", names: {}, like: undefined })).spells.zap;
  expect(spell).toEqual({ classes: { guard: 1 }, cost: 2, effects: [{ do: "damage", dice: "1d8", roll: "attack" }] });
  const copy = addThing(data, texts, { table: "spells", id: "spark_2", names: { en: "Spark 2" }, like: "spark" });
  expect([after(copy).spells.spark_2, copy.filter(({ file }) => file.startsWith("texts")).map(({ value }) => value)]).toEqual([{ classes: { monk: 1 } }, [{ name: "Spark 2" }]]);
  expect(blockersOf(data, "classes", "monk")).toEqual([]);
  expect(after(removeThing(data, texts, langs, "classes", "monk")).spells.spark).toEqual({});
  const gone = removeThing(data, texts, langs, "spells", "spark");
  expect(after(gone).spells).toEqual({});
  expect(undone(gone).editing.data).toEqual(data);
});

it("areas and scenarios: a new one, and the one in use stays", () => {
  const world = { ...data, scenarios: { pipes: { area: "sewer" }, fog: { area: "tower" } }, rooms: { gate: { scenario: "pipes" } } };
  const next = (edits: readonly Edit[]) => edits.reduce(changedData, world as GameTables) as Deep;
  expect(next(addThing(world, texts, { table: "areas", id: "cave", names: { en: "Cave" }, like: "sewer" })).areas.cave).toEqual((data.areas as Deep).sewer);
  expect(next(addThing(world, texts, { table: "areas", id: "cave", names: {}, like: undefined })).areas.cave).toEqual({ levels: [1, 3], groups: [] });
  expect(next(addThing(world, texts, { table: "scenarios", id: "mud", names: {}, like: undefined, area: "tower" })).scenarios.mud).toEqual({ area: "tower" });
  expect(blockersOf(world, "areas", "sewer")).toEqual([{ why: "scenarios", ids: ["pipes"] }]);
  expect(blockersOf(world, "scenarios", "pipes")).toEqual([{ why: "rooms", ids: ["gate"] }]);
  expect(blockersOf(world, "scenarios", "fog")).toEqual([]);
  expect(next(removeThing(world, texts, langs, "scenarios", "fog")).scenarios).toEqual({ pipes: { area: "sewer" } });
});

it("people: a new one stands in a room, and gives what is written", () => {
  const world = { ...data, rooms: { gate: { scenario: "pipes" } }, npcs: { ada: { room: "gate", gives: [{ do: "mana", sides: 4 }] } } };
  const next = (edits: readonly Edit[]) => edits.reduce(changedData, world as GameTables) as Deep;
  expect(next(addThing(world, texts, { table: "npcs", id: "bo", names: { en: "Bo" }, like: undefined, room: "gate" })).npcs.bo).toEqual({ room: "gate" });
  expect(npcsIn(world, "gate")).toEqual(["ada"]);
  expect(givesOf(world, "ada")).toEqual([{ do: "mana", sides: 4 }]);
  expect(next(setGives(world, "ada", [])).npcs.ada).toEqual({ room: "gate" });
  expect(next(removeThing(world, texts, langs, "npcs", "ada")).npcs).toEqual({});
});

it("enemies come to some scenarios, and a deleted scenario leaves their lists", () => {
  const world = { ...data, scenarios: { pipes: { area: "sewer" }, fog: { area: "sewer" } }, enemies: { ...data.enemies, rat: { hp: 4, scenarios: ["fog", "pipes"] }, bat: { hp: 2, scenarios: ["fog"] } } };
  const next = (edits: readonly Edit[]) => edits.reduce(changedData, world as GameTables) as Deep;
  expect(scenariosOfEnemy(world, "rat")).toEqual(["fog", "pipes"]);
  expect(next(setScenariosOf(world, "rat", [])).enemies.rat).toEqual({ hp: 4 });
  const gone = next(removeThing(world, texts, langs, "scenarios", "fog"));
  expect([gone.enemies.rat, gone.enemies.bat]).toEqual([{ hp: 4, scenarios: ["pipes"] }, { hp: 2 }]);
});

it("puts a boss in a room with none, and takes it out", () => {
  const world = { ...data, rooms: { gate: { scenario: "pipes" }, hall: { scenario: "pipes", boss: "king" } } } as GameTables;
  const next = (edits: readonly Edit[]) => edits.reduce(changedData, world) as GameTables;
  expect([roomsWith(world, "king"), roomsWithoutBoss(world)]).toEqual([["hall"], ["gate"]]);
  const moved = next([...setBossOf(world, "gate", "king"), ...setBossOf(world, "hall", null)]);
  expect([roomsWith(moved, "king"), roomsWithoutBoss(moved)]).toEqual([["gate"], ["hall"]]);
});

it("says what still needs a thing", () => {
  expect(blockersOf(data, "items", "club")).toEqual([{ why: "starts", ids: ["guard", "monk"] }]);
  expect(blockersOf(data, "items", "relic")).toEqual([]);
  expect(blockersOf(data, "items", "tonic")).toEqual([{ why: "carried", ids: ["tonic"] }]);
  expect(blockersOf(data, "items", "rum")).toEqual([{ why: "found", ids: ["chest"] }]);
  expect(blockersOf(data, "classes", "monk")).toEqual([]);
  expect(after(removeThing(data, texts, langs, "classes", "monk")).spells.spark).toEqual({});
  expect(blockersOf({ classes: { monk: {} } }, "classes", "monk")).toEqual([{ why: "last", ids: ["monk"] }]);
});

it("an item goes with its price and out of what enemies leave", () => {
  const next = after(removeThing(data, texts, langs, "items", "relic"));
  expect(next.enemies.king.drops).toEqual([{ item: "tonic", chance: 0.5 }]);
  expect(after(removeThing(data, texts, langs, "items", "sword")).game.shopItems).toEqual({ tonic: 15, rum: 9 });
});

it("the weapons of a class that goes are for everyone", () => {
  const next = after(removeThing(data, texts, langs, "classes", "guard"));
  expect(next.game.starterWeapons).toEqual({ monk: "club" });
  expect([next.items.sword, next.items.relic]).toEqual([{ type: "weapon", damage: "1d8" }, { type: "weapon", damage: "2d8" }]);
});

it("knows what enemies leave, and who leaves an item", () => {
  expect(droppersOf(data, "tonic")).toEqual(["king"]);
  expect(after(setDrops(data, "rat", [{ item: "rum", chance: 0.1 }])).enemies.rat).toEqual({ hp: 4, drops: [{ item: "rum", chance: 0.1 }] });
  expect(after(setDrops(data, "king", [])).enemies.king.drops).toBeUndefined();
  expect([0.07, 0.125, 0.55].map((share) => shareOf(percentOf(share)))).toEqual([0.07, 0.125, 0.55]);
  expect(percentOf(0.07)).toBe(7);
});

it("changes the dice a description says, and only those", () => {
  const edits = setEffect(data, texts, "tonic", "hp", "3d6");
  expect(after(edits).items.tonic.effect).toEqual({ hp: "3d6" });
  expect(edits.slice(1).map(({ value }) => value)).toEqual(["Restores 3d6 HP, not 12d4+2.", "Cura 3d6."]);
  expect(setEffect(data, texts, "tonic", "mp", "1d4")).toHaveLength(1);
});

it("races: the default one stays, a new one starts empty and its words go", () => {
  expect(blockersOf(data, "races", "human")).toEqual([{ why: "default", ids: ["human"] }]);
  expect(blockersOf(data, "races", "dwarf")).toEqual([]);
  const elf = after(addThing(data, texts, { table: "races", id: "elf", names: { en: "Elf" }, like: undefined }));
  expect(elf.races.elf).toEqual({});
  const dwarf = after(addThing(data, texts, { table: "races", id: "gnome", names: {}, like: "dwarf" }));
  expect(dwarf.races.gnome).toEqual({ hpPerLevel: 1 });
  expect(after(removeThing(data, texts, langs, "races", "dwarf")).races).toEqual({ human: {} });
});

it("spells: enemies cast them, and deleting one takes it off them", () => {
  expect(castersOf(data, "spark")).toEqual(["king"]);
  expect(after(setSpells(data, "king", [])).enemies.king.spells).toBeUndefined();
  expect(after(setSpells(data, "rat", ["spark"])).enemies.rat.spells).toEqual(["spark"]);
  expect(after(removeThing(data, texts, langs, "spells", "spark")).enemies.king.spells).toBeUndefined();
});

it("saves: written in order, and gone when none", () => {
  const next = after(setSaves(data, "classes", "guard", ["wis", "con"]));
  expect(next.classes.guard.saves).toEqual(["con", "wis"]);
  const saved = { ...data, classes: { guard: { saves: ["con"] } } };
  expect(setSaves(saved, "classes", "guard", []).reduce(changedData, saved)).toMatchObject({ classes: { guard: {} } });
  expect((setSaves(saved, "classes", "guard", []).reduce(changedData, saved) as Deep).classes.guard.saves).toBeUndefined();
});

it("damage types: deleting one takes it off everything that uses it", () => {
  const typed: GameTables = {
    damageTypes: { fire: {}, cold: {} },
    enemyTypes: { undead: { weak: ["fire"], immune: ["cold", "fire"] } },
    enemies: { ghoul: { type: "undead", attack: { damageType: "cold" }, resists: ["fire"], stoppedBy: ["fire", "cold"] }, rat: { type: "beast" } },
    items: { torch: { type: "weapon", damageType: "fire" }, club: { type: "weapon" } },
    spells: { spark: { effects: [{ do: "damage", dice: "1d8", damageType: "fire", extraDamage: [{ damage: "1d4", damageType: "fire" }, { damage: "1d4", damageType: "cold" }] }] } },
    skills: { hex: { effects: [{ do: "mark" }, { do: "damage", when: "hit", dice: "1d6", damageType: "fire" }] } },
    races: { imp: { resists: ["fire", "cold"] }, elf: { initiative: 2 } },
  };
  const edited = (edits: readonly Edit[]) => edits.reduce(changedData, typed) as Deep;
  expect(usersOfDamage(typed, "fire")).toEqual({ weapons: ["torch"], spells: ["spark"], skills: ["hex"], enemies: ["ghoul"], enemyTypes: ["undead"], races: ["imp"] });
  const gone = edited(removeThing(typed, [], langs, "damageTypes", "fire"));
  expect(gone.damageTypes).toEqual({ cold: {} });
  expect(gone.items.torch).toEqual({ type: "weapon" });
  expect(gone.spells.spark.effects).toEqual([{ do: "damage", dice: "1d8", extraDamage: [{ damage: "1d4", damageType: "cold" }] }]);
  expect(gone.skills.hex.effects).toEqual([{ do: "mark" }, { do: "damage", when: "hit", dice: "1d6" }]);
  expect(gone.enemyTypes.undead).toEqual({ immune: ["cold"] });
  expect(gone.races).toEqual({ imp: { resists: ["cold"] }, elf: { initiative: 2 } });
  expect(gone.enemies.ghoul).toEqual({ type: "undead", attack: { damageType: "cold" }, stoppedBy: ["cold"] });
  expect(removeThing(typed, [], langs, "damageTypes", "fire").every(({ was }) => was !== undefined)).toBe(true);
  expect(edited(removeThing(typed, [], langs, "damageTypes", "cold")).enemies.ghoul.attack).toEqual({});
  expect(blockersOf(typed, "damageTypes", "fire")).toEqual([]);
});

it("stats: scores and bonuses are set, emptied and cleaned", () => {
  const scored: GameTables = {
    stats: { str: {}, dex: {} },
    classes: { guard: { stats: { str: 16, dex: 12 } }, monk: { hitDie: 8 } },
    races: { dwarf: { stats: { str: 2 } }, human: {} },
  };
  const edited = (edits: readonly Edit[]) => edits.reduce(changedData, scored) as Deep;
  expect(scoresOf(scored, "classes", "guard")).toEqual({ str: 16, dex: 12 });
  expect(modifierOf(16)).toBe(3);
  expect(modifierOf(9)).toBe(-1);
  expect([signed(3), signed(0), signed(-1)]).toEqual(["+3", "0", "−1"]);
  expect(edited(setScore(scored, "classes", "monk", "con", 14)).classes.monk).toEqual({ hitDie: 8, stats: { con: 14 } });
  expect(edited(setScore(scored, "classes", "guard", "dex", null)).classes.guard).toEqual({ stats: { str: 16 } });
  // The last one takes the empty table with it.
  expect(edited(setScore(scored, "races", "dwarf", "str", null)).races.dwarf).toEqual({});
  const gone = removeThing(scored, [], langs, "stats", "str");
  const left = edited(gone);
  expect(left.stats).toEqual({ dex: {} });
  expect(left.classes.guard).toEqual({ stats: { dex: 12 } });
  expect(left.races).toEqual({ dwarf: {}, human: {} });
  expect(gone.every(({ was }) => was !== undefined)).toBe(true);
  // Undo: the edits backwards, each with what it was.
  const back = gone.map((edit): Edit => ({ ...edit, value: edit.was })).toReversed().reduce(changedData, left);
  expect(back).toEqual(scored);
  expect(blockersOf(scored, "stats", "str")).toEqual([]);
});

it("saves: the stats of the game, or the plain three", () => {
  expect(savesIn({})).toEqual(["dex", "con", "wis"]);
  const six: GameTables = { stats: { str: {}, dex: {}, int: {} }, enemies: { ogre: { saves: ["int", "xyz", "str"], stats: { str: 19 } }, rat: {} } };
  expect(savesIn(six)).toEqual(["str", "dex", "int"]);
  expect(savesOf(six, "enemies", "ogre")).toEqual(["int", "str"]);
  expect((setSaves(six, "enemies", "ogre", ["int", "dex"]).reduce(changedData, six) as Deep).enemies.ogre.saves).toEqual(["dex", "int"]);
  expect((setSaves(six, "enemies", "ogre", []).reduce(changedData, six) as Deep).enemies.ogre.saves).toBeUndefined();
});

it("enemy scores are edited like a class's, and deleting an stat cleans scores and saves, with undo", () => {
  const six: GameTables = {
    stats: { str: {}, dex: {} },
    classes: { guard: { saves: ["str", "dex"] }, monk: { saves: ["str"] } },
    enemies: { ogre: { saves: ["str"], stats: { str: 19, dex: 8 } }, rat: { hp: 2 } },
    spells: { slam: { effects: [{ do: "damage", dice: "1d8", stat: "str", save: "str" }] } },
  };
  const edited = (edits: readonly Edit[]) => edits.reduce(changedData, six) as Deep;
  expect(scoresOf(six, "enemies", "ogre")).toEqual({ str: 19, dex: 8 });
  expect(edited(setScore(six, "enemies", "rat", "con", 14)).enemies.rat).toEqual({ hp: 2, stats: { con: 14 } });
  expect(edited(setScore(six, "enemies", "ogre", "dex", null)).enemies.ogre.stats).toEqual({ str: 19 });
  const gone = removeThing(six, [], langs, "stats", "str");
  const left = edited(gone);
  expect(left.enemies.ogre).toEqual({ stats: { dex: 8 } });
  expect(left.classes).toEqual({ guard: { saves: ["dex"] }, monk: {} });
  // The checker says the save is gone.
  expect(left.spells.slam.effects).toEqual([{ do: "damage", dice: "1d8", save: "str" }]);
  expect(gone.every(({ was }) => was !== undefined)).toBe(true);
  const back = gone.map((edit): Edit => ({ ...edit, value: edit.was })).toReversed().reduce(changedData, left);
  expect(back).toEqual(six);
});

it("stats: a new one has its name and short name", () => {
  const made = addThing({}, [], { table: "stats", id: "luck", names: { en: "Luck" }, shorts: { en: " LCK " }, like: undefined });
  expect(made.find(({ file }) => file.includes("en"))?.value).toEqual({ name: "Luck", short: "LCK" });
});

it("checks: a new one is only a target, with no text; deleting one cleans what names it", () => {
  const made = addThing({}, [], { table: "checks", id: "pick", names: { en: "pick" }, like: undefined });
  expect(made).toEqual([{ file: "data/checks.json", path: ["pick"], value: { target: 13 }, was: null }]);
  const checked: GameTables = {
    checks: { sneak: { target: 13, stat: "dex", opposedBy: "spot" }, spot: { target: 13, opposedBy: "sneak" }, force: { target: 13 } },
    classes: { rogue: { checks: { sneak: "expert", force: "proficient" } } },
    races: { elf: { checks: { sneak: "proficient" } } },
    enemies: { rat: { checks: { sneak: 2 } }, bat: { checks: { sneak: 1, spot: 3 } } },
  };
  const edited = (edits: readonly Edit[]) => edits.reduce(changedData, checked) as Deep;
  expect(otherChecks(checked, "sneak")).toEqual(["spot", "force"]);
  expect(blockersOf(checked, "checks", "sneak")).toEqual([]);
  const left = edited(removeThing(checked, [], ["en"], "checks", "sneak"));
  expect(left.checks).toEqual({ spot: { target: 13 }, force: { target: 13 } });
  expect(left.classes.rogue).toEqual({ checks: { force: "proficient" } });
  expect(left.races.elf).toEqual({});
  expect(left.enemies.rat).toEqual({});
  expect(left.enemies.bat).toEqual({ checks: { spot: 3 } });
});

it("enemy types: deleting one clears the type of its enemies; lists change on their own", () => {
  const typed: GameTables = { enemyTypes: { undead: {}, beast: {} }, enemies: { ghoul: { type: "undead", weak: ["fire"] }, rat: { type: "beast" } } };
  const edited = (edits: readonly Edit[]) => edits.reduce(changedData, typed) as Deep;
  expect(enemiesOfType(typed, "undead")).toEqual(["ghoul"]);
  expect(edited(removeThing(typed, [], langs, "enemyTypes", "undead")).enemies.ghoul).toEqual({ weak: ["fire"] });
  expect(defensesOf(typed, "enemies", "ghoul", "weak")).toEqual(["fire"]);
  expect(edited(setDefenses(typed, "enemies", "ghoul", "weak", [])).enemies.ghoul.weak).toBeUndefined();
  expect(edited(setDefenses(typed, "enemyTypes", "beast", "immune", ["fire"])).enemyTypes.beast.immune).toEqual(["fire"]);
});

it("weak and resists say how much by type: a list while every type has the rule's percent", () => {
  const typed: GameTables = { rules: { damage: { weak: 2, resists: 0.5 } }, races: { elf: { resists: ["dark", "cold"] } } };
  const edited = (edits: readonly Edit[]) => edits.reduce(changedData, typed) as Deep;
  const twenty = edited(setPercent(typed, "races", "elf", "resists", "dark", 20));
  expect(twenty.races.elf.resists).toEqual({ dark: 20, cold: 50 });
  expect(defensePercentOf(twenty as GameTables, "races", "elf", "resists", "dark")).toBe(20);
  expect(defensesOf(twenty as GameTables, "races", "elf", "resists")).toEqual(["dark", "cold"]);
  // Back to the rule: a list again.
  expect(edited([...setPercent(typed, "races", "elf", "resists", "dark", 20), ...setPercent(twenty as GameTables, "races", "elf", "resists", "dark", undefined)]).races.elf.resists).toEqual(["dark", "cold"]);
  // Adding a type to a table gives it the rule's percent; taking one out keeps the others'.
  expect(edited(setDefenses(twenty as GameTables, "races", "elf", "resists", ["dark", "cold", "fire"])).races.elf.resists).toEqual({ dark: 20, cold: 50, fire: 50 });
  expect(withoutDamageType(twenty as GameTables, "cold").find(({ path }) => path.join(".") === "elf.resists")?.value).toEqual({ dark: 20 });
});

it("a group of damage types sorts them, deals none, and lets them go when it goes", () => {
  const grouped: GameTables = { damageTypes: { physical: {}, slashing: { of: "physical" }, piercing: { of: "physical" }, fire: {} } };
  expect(typesInGroup(grouped, "physical")).toEqual(["slashing", "piercing"]);
  expect(groupOf(grouped, "slashing")).toBe("physical");
  expect(dealtTypesIn(grouped)).toEqual(["slashing", "piercing", "fire"]);
  expect(withoutDamageType(grouped, "physical").map(({ path, value }) => [path.join("."), value])).toEqual([
    ["slashing.of", null],
    ["piercing.of", null],
  ]);
});

it("says how much of a type it really takes: its own entries replace its group's", () => {
  const fiend: GameTables = {
    damageTypes: { magical: {}, radiant: { of: "magical" }, fire: { of: "magical" }, physical: {}, slashing: { of: "physical" }, dark: {} },
    enemyTypes: { fiend: { weak: { radiant: 150 }, resists: { magical: 35, physical: 10 } } },
  };
  expect(takenPercentOf(fiend, "enemyTypes", "fiend", "radiant")).toBe(250);
  expect(takenPercentOf(fiend, "enemyTypes", "fiend", "fire")).toBe(65);
  expect(takenPercentOf(fiend, "enemyTypes", "fiend", "magical")).toBe(65);
  expect(takenPercentOf(fiend, "enemyTypes", "fiend", "dark")).toBe(100);
  // A list keeps the rule's: double.
  expect(takenPercentOf({ ...fiend, enemyTypes: { fiend: { weak: ["dark"] } } }, "enemyTypes", "fiend", "dark")).toBe(200);
});

it("several damage types move into a group at once, those that can", () => {
  const grouped: GameTables = { damageTypes: { physical: {}, slashing: { of: "physical" }, piercing: {}, magical: {}, fire: { of: "magical" }, cold: {} } };
  // A group can't go into one, nor into itself; one already there stays.
  expect(movableToGroup(grouped, ["slashing", "piercing", "magical", "physical"], "physical")).toEqual(["piercing"]);
  expect(groupsFor(grouped, ["piercing", "cold"])).toEqual(["physical", "magical"]);
  expect(moveToGroup(grouped, ["piercing", "cold", "fire"], "magical").map(({ path, value }) => [path.join("."), value])).toEqual([
    ["piercing.of", "magical"],
    ["cold.of", "magical"],
  ]);
  expect(moveToGroup(grouped, ["slashing", "piercing"], null).map(({ path, value }) => [path.join("."), value])).toEqual([["slashing.of", null]]);
});

it("extra damage counts as using its type, and loses only that part when the type goes", () => {
  const nature = { damage: "1d4", damageType: "nature" };
  const fire = { damage: "1d6", damageType: "fire" };
  const armed: GameTables = {
    damageTypes: { nature: {}, fire: {} },
    items: { sword: { type: "weapon", damage: "1d8", extraDamage: [nature, fire] } },
    enemies: { wolf: { attack: { damage: "1d6", extraDamage: [nature], or: [{ damage: "1d4", damageType: "fire", extraDamage: [nature] }] } } },
  };
  expect(usersOfDamage(armed, "nature")).toMatchObject({ weapons: ["sword"], enemies: ["wolf"] });
  expect(withoutDamageType(armed, "nature").map(({ path, value }) => [path.join("."), value])).toEqual([
    ["sword.extraDamage", [fire]],
    ["wolf.attack.extraDamage", null],
    ["wolf.attack.or", [{ damage: "1d4", damageType: "fire" }]],
  ]);
});

it("deleting a type of enemy takes out the extra damage only against it", () => {
  const holy = { damage: "1d8", damageType: "holy" };
  const armed: GameTables = {
    enemyTypes: { undead: {}, fiend: {} },
    items: { mace: { type: "weapon", extraDamage: [{ ...holy, against: ["undead"] }] }, club: { type: "weapon", extraDamage: [holy] } },
    spells: { smite: { effects: [{ do: "damage", dice: "2d8", extraDamage: [{ ...holy, against: ["fiend", "undead"] }] }] } },
    enemies: { ghoul: { type: "undead" } },
  };
  const gone = removeThing(armed, [], langs, "enemyTypes", "undead").reduce(changedData, armed) as Deep;
  expect(gone.items).toEqual({ mace: { type: "weapon" }, club: { type: "weapon", extraDamage: [holy] } });
  expect(gone.spells.smite.effects).toEqual([{ do: "damage", dice: "2d8", extraDamage: [{ ...holy, against: ["fiend"] }] }]);
  expect(gone.enemies.ghoul).toEqual({});
});

it("the first row of a table the game doesn't have creates it, with its name", () => {
  const edits = addThing({}, texts, { table: "enemyTypes", id: "undead", names: { en: "Undead" }, like: undefined });
  expect((edits.reduce(changedData, {} as GameTables) as Deep).enemyTypes).toEqual({ undead: {} });
  expect(edits.map(({ file }) => file)).toEqual(["data/enemyTypes.json", "texts/en.json"]);
});

const mech: GameTables = {
  ...data,
  enemies: { ...data.enemies, wight: { hp: 9, mechanics: [{ when: { hpBelow: 0.5 }, cast: "raise", cost: "action" }, { when: { alone: true }, use: "horde" }] } },
  spells: { ...data.spells, raise: { cost: 0, effects: [{ do: "summon", enemies: ["rat"] }] } },
};
const afterMech = (edits: readonly Edit[]) => edits.reduce(changedData, mech) as Deep;

it("mechanics: they count as casting and having, and deleting a spell or skill takes them out", () => {
  expect(castersOf(mech, "raise")).toEqual(["wight"]);
  expect(enemiesWith(mech, "horde")).toEqual(["king", "wight"]);
  expect(afterMech(removeThing(mech, texts, langs, "spells", "raise")).enemies.wight.mechanics).toEqual([{ when: { alone: true }, use: "horde" }]);
  expect(afterMech(removeThing(mech, texts, langs, "skills", "horde")).enemies.wight.mechanics).toEqual([{ when: { hpBelow: 0.5 }, cast: "raise", cost: "action" }]);
  const none = afterMech(removeThing(afterMech(removeThing(mech, texts, langs, "skills", "horde")) as unknown as GameTables, texts, langs, "spells", "raise"));
  expect(none.enemies.wight.mechanics).toBeUndefined();
});

it("mechanics: each field is written only when it says something", () => {
  const [m] = mechanicsOf(mech, "wight");
  const base = m ?? {};
  expect(withCondition(base, "hpBelow", null)).toEqual({ when: {}, cast: "raise", cost: "action" });
  expect(withCondition(base, "mpAtLeast", 3).when).toEqual({ hpBelow: 0.5, mpAtLeast: 3 });
  expect(withCondition(base, "alone", false).when).toEqual({ hpBelow: 0.5 });
  expect(withUses(base, 1)).toEqual(base);
  expect(withUses(base, 3).uses).toBe(3);
  expect(withCost(base, "free").cost).toBeUndefined();
  expect(withCost(base, "bonus").cost).toBe("bonus");
  expect(withPays(base, true).pays).toBe(true);
  expect(withPays(withPays(base, true), false).pays).toBeUndefined();
  expect(triggerOf(withTrigger(base, "use:horde"))).toBe("use:horde");
  expect(withTrigger(base, "use:horde").cast).toBeUndefined();
  expect(newMechanic(mech)).toEqual({ when: {}, cast: "spark" });
  expect(afterMech(setMechanics(mech, "wight", [])).enemies.wight.mechanics).toBeUndefined();
});

it("spells that call others: a deleted enemy leaves them", () => {
  expect(calledBy(mech, "raise", "spells")).toEqual(["rat"]);
  expect(callersOf(mech, "rat", "spells")).toEqual(["raise"]);
  expect(afterMech(setCalled(data, "spark", ["rat"], "spells")).spells.spark).toEqual({ classes: { monk: 1 }, effects: [{ do: "summon", enemies: ["rat"] }] });
  expect(afterMech(removeThing(mech, texts, langs, "enemies", "rat")).spells.raise.effects).toEqual([]);
});

describe("challengeOf", () => {
  it("gives the D&D challenge rating its XP reaches", () => {
    expect([25, 50, 100, 200, 450, 700, 1800, 155000].map(challengeOf)).toEqual(["1/8", "1/4", "1/2", "1", "2", "3", "5", "30"]);
  });
  it("rounds down between ratings and has none without XP", () => {
    expect([0, 20, 60, 300, 999999].map(challengeOf)).toEqual(["0", "0", "1/4", "1", "30"]);
    expect(challengeOf(undefined)).toBeUndefined();
  });
});

it("races and genders: the first one is the default, another can take its place, and the last one takes it away", () => {
  const first = addThing(data, texts, { table: "genders", id: "female", names: { en: "Female" }, like: undefined });
  expect(after(first).game?.defaultGender).toBe("female");
  const withOne = after(first) as GameTables;
  expect(after(addThing(data, texts, { table: "races", id: "elf", names: { en: "Elf" }, like: undefined })).game?.defaultRace).toBe("human");
  expect(after(setDefault(data, "races", "dwarf")).game?.defaultRace).toBe("dwarf");
  expect(isDefault(data, "races", "human")).toBe(true);
  // The default can't go while there are others; the last one goes, and the default with it.
  expect(blockersOf(data, "races", "human")).toEqual([{ why: "default", ids: ["human"] }]);
  expect(blockersOf(withOne, "genders", "female")).toEqual([]);
  const gone = removeThing(withOne, [text("content.byGender.female.classes.guard", "Guardia")], langs, "genders", "female");
  expect(gone.map(({ file, path }) => `${file} ${path.join(".")}`)).toEqual(["texts/en.json content.byGender.female", "data/game.json defaultGender", "data/genders.json female"]);
});

it("a subrace starts empty under its race, takes the default from it, and its race can't go while it has some", () => {
  const edits = addSubrace(data, texts, "human", "highlander", { en: "Highlander" });
  const next = after(edits) as GameTables;
  expect((next.races as Record<string, unknown>).highlander).toEqual({ of: "human" });
  expect(next.game?.defaultRace).toBe("highlander");
  expect(subracesIn(next, "human")).toEqual(["highlander"]);
  expect(raceAbove(next, "highlander")).toBe("human");
  expect(blockersOf(next, "races", "human")).toEqual([{ why: "subraces", ids: ["highlander"] }]);
  // A race that wasn't the default leaves it where it was.
  expect(after(addSubrace(data, texts, "dwarf", "hill", { en: "Hill Dwarf" })).game?.defaultRace).toBe("human");
});

describe("starting items", () => {
  const carrying = { classes: { rogue: { startingItems: { potion: 2 } } }, races: { dwarf: {} } };
  const carryingAfter = (edit: ReturnType<typeof setStartingItem>) => changedData(carrying, edit);

  it("adds one, changes how many, and takes the table out with the last one", () => {
    expect(startingItemsOf(carryingAfter(setStartingItem(carrying, "classes", "rogue", "dagger", 1)), "classes", "rogue")).toEqual([["potion", 2], ["dagger", 1]]);
    expect(startingItemsOf(carryingAfter(setStartingItem(carrying, "classes", "rogue", "potion", 3)), "classes", "rogue")).toEqual([["potion", 3]]);
    expect(setStartingItem(carrying, "classes", "rogue", "potion", 0)).toMatchObject({ file: "data/classes.json", path: ["rogue", "startingItems"], value: null });
    expect(setStartingItem(carrying, "races", "dwarf", "potion", 1)).toMatchObject({ file: "data/races.json", path: ["dwarf", "startingItems"], value: { potion: 1 } });
  });
});

describe("check levels", () => {
  const skilled = { classes: { rogue: { checks: { sneak: "expert", pick: "proficient" } } }, races: { dwarf: {} } };

  it("sets one, changes it, and takes the table out with the last one", () => {
    expect(checkLevelsOf(skilled, "classes", "rogue")).toEqual({ sneak: "expert", pick: "proficient" });
    expect(setCheckLevel(skilled, "classes", "rogue", "spot", "proficient")).toMatchObject({ file: "data/classes.json", path: ["rogue", "checks"], value: { sneak: "expert", pick: "proficient", spot: "proficient" } });
    expect(setCheckLevel(skilled, "classes", "rogue", "sneak", "proficient")).toMatchObject({ value: { pick: "proficient", sneak: "proficient" } });
    expect(setCheckLevel(skilled, "classes", "rogue", "sneak", "none")).toMatchObject({ value: { pick: "proficient" } });
    const last = { classes: { rogue: { checks: { sneak: "expert" } } } };
    expect(setCheckLevel(last, "classes", "rogue", "sneak", "none")).toMatchObject({ path: ["rogue", "checks"], value: null });
    expect(setCheckLevel(skilled, "races", "dwarf", "spot", "expert")).toMatchObject({ file: "data/races.json", path: ["dwarf", "checks"], value: { spot: "expert" } });
  });
});

describe("the blocks of the class rules", () => {
  const rules: GameTables = {
    skills: {
      die: { uses: { stat: "cha" }, effects: [{ do: "roll", dice: "1d6" }] },
      words: { sharesUses: "die", spends: 2, effects: [{ do: "roll", when: "hurt", dice: "1d6" }] },
      hands: { cost: "bonus", effects: [{ do: "heal", dice: "1d4", perLevel: 4, stat: "cha" }] },
      blast: { effects: [{ do: "damage", when: "hit", spell: "beam", stat: "cha" }, { do: "roll", gives: "advantage" }] },
      wild: { effects: [{ do: "shapeshift", forms: { "2": "wolf", "8": "bear" } }] },
      deflect: { effects: [{ do: "lessDamage", dice: "1d10", stat: "dex", types: ["slashing"] }] },
      monk: { effects: [{ do: "armor", base: 10, stats: ["dex", "cha"] }] },
    },
    spells: { beam: {}, hex: { concentration: true, effects: [{ do: "mark", dice: "1d6", damageType: "cold" }] } },
    enemies: { wolf: {}, bear: {} },
    stats: { dex: {}, cha: {} },
    damageTypes: { slashing: {}, cold: {} },
    conditions: { sacred: { attackStat: "cha" } },
    rules: { concentration: { save: "cha" } },
  };
  const edited = (edits: readonly Edit[]) => edits.reduce(changedData, rules) as Deep;
  const choices = { checks: ["sneak"], stats: ["str", "dex", "wis"], conditions: ["prone"], spells: ["beam"], enemies: ["wolf"] };

  it("a new block starts valid", () => {
    expect((["roll", "shapeshift", "moreActions", "armor", "lessDamage"] as const).map((kind) => firstBlock(kind, choices))).toEqual([
      { do: "roll", dice: "1d6" },
      { do: "shapeshift", forms: { "1": "wolf" } },
      { do: "moreActions", count: 1 },
      { do: "armor", base: 10, stats: ["dex", "wis"] },
      { do: "lessDamage", dice: "1d10" },
    ]);
    // Every kind, at every moment it can have in a skill or a spell: the checker finds nothing wrong with it.
    const tables = ["skills", "spells"] as const;
    const all = tables.flatMap((table) => [...usedKinds(table).map((kind) => [table, kind, "use"] as const), ...passiveKinds(table).map(([kind, moment]) => [table, kind, moment] as const)]);
    for (const [table, kind, moment] of all) {
      const block = firstBlock(kind, choices, table, moment);
      expect(kindOf(block), `${table} ${kind}`).toBe(`${kind}.${moment}`);
      expect(Object.values(block).every((value) => value !== undefined), `${table} ${kind}`).toBe(true);
    }
  });

  it("what is cleared leaves no key", () => {
    expect([withField({ do: "heal", stat: "cha", dice: "1d8" }, "stat", ""), withField({ do: "heal", points: true }, "points", false)]).toEqual([{ do: "heal", dice: "1d8" }, { do: "heal" }]);
    expect(withOwnDamage({ do: "moreAttacks", count: 1, damage: "1d6", byLevel: { "5": "1d8" }, damageType: "cold" }, null)).toEqual({ do: "moreAttacks", count: 1 });
    expect([withUse({ perLevel: 1, stat: "cha" }, "stat", null), withUse({ stat: "cha" }, "stat", null), withUse(3, "perLevel", 5)]).toEqual([{ perLevel: 1 }, null, { perLevel: 5 }]);
    expect([levelRows({ "11": "1d10", "5": "1d8" }), fromLevelRows([])]).toEqual([[[5, "1d8"], [11, "1d10"]], null]);
  });

  it("a pool takes the dice out and gets uses", () => {
    const pool = edited(setPool(rules, "hands", 0, true)).skills.hands;
    expect(pool).toEqual({ cost: "bonus", uses: { perLevel: 5 }, effects: [{ do: "heal", points: true }] });
    expect(withPool({ do: "heal", points: true }, false)).toEqual({ do: "heal", dice: "1d8" });
  });

  it("shares another's uses or has its own", () => {
    expect(poolsFor(rules, "hands")).toEqual(["die"]);
    expect(edited(setSharedUses(rules, "words", null)).skills.words).toEqual({ effects: [{ do: "roll", when: "hurt", dice: "1d6" }] });
    expect(edited(setSharedUses(rules, "die", "words")).skills.die).toEqual({ sharesUses: "words", effects: [{ do: "roll", dice: "1d6" }] });
  });

  it("deleting a skill, spell or enemy takes it out of the blocks that name it", () => {
    expect(edited(removeThing(rules, [], langs, "skills", "die")).skills.words).toEqual({ effects: [{ do: "roll", when: "hurt", dice: "1d6" }] });
    expect(edited(removeThing(rules, [], langs, "spells", "beam")).skills.blast.effects).toEqual([{ do: "roll", gives: "advantage" }]);
    expect(edited(removeThing(rules, [], langs, "enemies", "wolf")).skills.wild.effects).toEqual([{ do: "shapeshift", forms: { "8": "bear" } }]);
  });

  it("a hit sent back goes with the skill that pays for it, or the stats of its save", () => {
    expect(firstSendsBack(["str", "wis"])).toEqual({ dice: "2d6", stat: "str", save: "str", dcStat: "wis" });
    const back = { dice: "2d6", stat: "str", save: "dex", dcStat: "wis", spends: "die" };
    const block = { do: "lessDamage", dice: "1d10" };
    const sending = { ...rules, skills: { ...rules.skills, deflect: { cost: "reaction", effects: [{ ...block, sendsBack: back }] } } };
    const { stat: _, ...plain } = back;
    const left = (edits: readonly Edit[]) => (edits.reduce(changedData, sending as GameTables) as Deep).skills.deflect.effects;
    expect(left(removeThing(sending, [], langs, "skills", "die"))).toEqual([block]);
    expect(left(withoutStat(sending, "wis"))).toEqual([block]);
    expect(left(withoutStat(sending, "str"))).toEqual([{ ...block, sendsBack: plain }]);
  });

  it("deleting a stat or a damage type takes it out too", () => {
    const noStat = edited(withoutStat(rules, "cha"));
    expect(noStat.skills.die.uses).toBe(1);
    expect(noStat.skills.hands.effects).toEqual([{ do: "heal", dice: "1d4", perLevel: 4 }]);
    expect(noStat.skills.blast.effects).toEqual([{ do: "roll", gives: "advantage" }]);
    expect(noStat.skills.monk.effects).toEqual([{ do: "armor", base: 10, stats: ["dex"] }]);
    expect([noStat.conditions.sacred, noStat.rules]).toEqual([{}, {}]);
    expect(edited(withoutDamageType(rules, "slashing")).skills.deflect.effects).toBeUndefined();
    const spark = { do: "damage", dice: "1d8", stat: "wis", save: "con", dcStat: "cha" };
    const hurting: GameTables = { ...rules, skills: { spark: { effects: [spark] } } };
    const without = (stat: string) => (withoutStat(hurting, stat).reduce(changedData, hurting) as Deep).skills.spark.effects;
    const { stat: _, ...plain } = spark;
    expect([without("wis"), without("con")]).toEqual([[plain], undefined]);
    const warded: GameTables = { skills: {}, spells: { ward: { effects: [{ do: "armor", when: "hurt", ac: 5, stops: ["darts", "bolt"] }] }, darts: {}, bolt: {} } };
    const noDarts = withoutSpellInBlocks(warded, "darts").reduce(changedData, warded);
    expect((noDarts as Deep).spells.ward.effects).toEqual([{ do: "armor", when: "hurt", ac: 5, stops: ["bolt"] }]);
    expect((withoutSpellInBlocks(noDarts, "bolt").reduce(changedData, noDarts) as Deep).spells.ward.effects).toEqual([{ do: "armor", when: "hurt", ac: 5 }]);
    expect(edited(withoutDamageType(rules, "cold")).spells.hex).toEqual({ concentration: true, effects: [{ do: "mark", dice: "1d6" }] });
  });
});

/** What an effect asks of its skill or spell, "spark". */
const needs = (table: "skills" | "spells", block: BlockData, rows: GameTables = data) => neededBy(rows, table, "spark", block).map(({ path, value }) => [path[1], value]);
const FEW = { checks: ["sneak"], stats: ["str", "con", "wis"], conditions: ["prone"], spells: [], enemies: ["rat"] };
const moved = (block: BlockData, moment: EffectMoment, table: MoveTable = "skills") => withMoment(block, moment, FEW, table);

describe("effects of skills and spells", () => {
  it("a new one works at once in a skill and in a spell", () => {
    expect((["damage", "condition", "heal"] as const).map((kind) => firstBlock(kind, FEW, "spells"))).toEqual([{ do: "damage", dice: "1d8", roll: "attack" }, { do: "condition", condition: "prone", save: "con" }, { do: "heal", to: "ally", dice: "1d8" }]);
    expect(firstBlock("damage", FEW)).toEqual({ do: "damage", dice: "1d8", save: "con", dcStat: "wis" });
    expect([{ do: "mark" }, { do: "armor", when: "hurt" }, { do: "heal" }].map((block) => needs("spells", block))).toEqual([[["concentration", true]], [["reaction", true]], []]);
    const passive: GameTables = { skills: { spark: { cost: "passive" } } };
    expect([{ do: "lessDamage" }, { do: "roll", when: "hurt", dice: "1d6" }, { do: "roll", when: "hurt", gives: "disadvantage" }].map((block) => needs("skills", block, passive))).toEqual([[["cost", "reaction"]], [["cost", "reaction"]], []]);
  });

  it("a condition becomes another only with a save, and on somebody else", () => {
    const sleep = { do: "condition", to: "enemies", condition: "prone", becomes: "asleep", save: "wis" };
    expect(moved(sleep, "hit", "spells")).toEqual({ do: "condition", when: "hit", condition: "prone", becomes: "asleep", save: "wis" });
    expect(withSaves(sleep, [])).toEqual({ do: "condition", to: "enemies", condition: "prone" });
    expect(withTarget(sleep, "self")).toEqual({ do: "condition", to: "self", condition: "prone" });
  });

  it("who runs away when the damage lands has saved from it already", () => {
    const fright = firstBlock("runAway", FEW, "spells");
    expect(fright).toEqual({ do: "runAway", save: "con" });
    expect(moved(fright, "hit", "spells")).toEqual({ do: "runAway", when: "hit" });
    expect(moved({ do: "runAway", when: "hit" }, "use", "spells")).toEqual(fright);
  });

  it("damage changes how it lands, without what only goes with the other ways", () => {
    const burst = { do: "damage", dice: "3d6", save: "wis", onSave: "none" } as const;
    expect(withLanding(burst, "attack", FEW.stats)).toEqual({ do: "damage", dice: "3d6", roll: "attack" });
    expect(withLanding({ do: "damage", dice: "1d4", hits: 3 }, "save", FEW.stats)).toEqual({ do: "damage", dice: "1d4", save: "con" });
    expect([burst, { roll: "attack" }, {}].map(landingOf)).toEqual(["save", "attack", "always"]);
  });

  it("at another moment, an effect keeps what still counts", () => {
    const drain = moved({ do: "heal", dice: "2d4", stat: "main" }, "hit");
    expect(drain).toEqual({ do: "heal", when: "hit", share: 0.5 });
    expect(moved(drain, "use")).toEqual({ do: "heal", dice: "1d8" });
    expect(moved({ do: "heal", stat: "main", temporary: true }, "kill")).toEqual({ do: "heal", when: "kill", stat: "main", temporary: true });
    const burst = { do: "damage", to: "enemies", dice: "3d6", damageType: "cold", save: "con" };
    expect(moved(burst, "turnEnd", "spells")).toEqual({ ...burst, when: "turnEnd" });
    expect(moved({ ...burst, when: "turnEnd" }, "use", "spells")).toEqual(burst);
    expect(moved(burst, "hit")).toEqual({ do: "damage", when: "hit", dice: "3d6", damageType: "cold" });
    expect(moved(burst, "miss")).toEqual({ do: "damage", when: "miss", dice: "3d6" });
    expect(moved({ do: "damage", when: "hit", spell: "spark", stat: "wis" }, "miss")).toEqual({ do: "damage", when: "miss", stat: "wis" });
    expect(moved({ do: "condition", to: "self", condition: "raging" }, "hit")).toEqual({ do: "condition", when: "hit", condition: "raging" });
    expect(moved({ do: "moreAttacks", count: 2 }, "always")).toEqual({ do: "moreAttacks", when: "always", perAction: 2 });
  });

  it("offers the moments that can happen", () => {
    const used = { isUsed: true, isKept: false };
    const heal = { do: "heal", dice: "1d8" };
    expect(momentsFor(heal, [heal], "spells", used)).toEqual(["use"]);
    expect(momentsFor(heal, [heal, { do: "damage", dice: "1d8" }], "spells", used)).toEqual(["use", "hit"]);
    expect(momentsFor({ do: "damage" }, [], "spells", { isUsed: true, isKept: true })).toEqual(["use", "turnEnd"]);
    expect(momentsFor({ do: "damage", when: "hit" }, [], "skills", { isUsed: false, isKept: false })).toEqual(["hit", "miss"]);
    expect(momentsFor({ do: "conceal" }, [], "skills", used)).toEqual([]);
  });

  it("an effect that does one thing or another changes from one to the other", () => {
    expect([{ do: "roll", gives: "advantage" }, { do: "roll", when: "always" }, { do: "heal" }].map(doesOf)).toEqual(["gives", "critFrom", undefined]);
    expect(withDoes({ do: "roll", dice: "1d8", byLevel: { "5": "1d10" } }, "gives")).toEqual({ do: "roll", gives: "advantage" });
    expect(withDoes({ do: "roll", when: "always", critFrom: 18 }, "atLeast")).toEqual({ do: "roll", when: "always", atLeast: 10 });
    expect(withDoes({ do: "lessDamage", dice: "1d10", types: ["cold"] }, "takes")).toEqual({ do: "lessDamage", types: ["cold"], takes: 0.5 });
  });

  it("who it is for, its saves, its dice and the spell it is part of take out what says nothing", () => {
    const sleep = { do: "condition", to: "enemies", condition: "asleep", save: "wis", dcStat: "wis", maxTargets: 2 };
    expect(withTarget(sleep, "enemy")).toEqual({ do: "condition", to: "enemy", condition: "asleep", save: "wis", dcStat: "wis" });
    expect(withTarget(sleep, "self")).toEqual({ do: "condition", to: "self", condition: "asleep" });
    expect(withTarget({ do: "damage", dice: "1d8", roll: "attack" }, "all")).toEqual({ do: "damage", to: "all", dice: "1d8" });
    expect([["str", "con"], ["con"], []].map((saves) => withSaves({ do: "condition", save: "wis", dcStat: "str" }, saves))).toEqual([{ do: "condition", save: ["str", "con"], dcStat: "str" }, { do: "condition", save: "con", dcStat: "str" }, { do: "condition" }]);
    expect(withDice({ do: "damage", dice: "1d6", byLevel: { "5": "1d8" }, stat: "wis" }, null)).toEqual({ do: "damage", stat: "wis" });
    const hit = { do: "damage", when: "hit", dice: "1d6", if: "advantage" };
    expect(withHitSpell(hit, "spark", FEW.stats)).toEqual({ do: "damage", when: "hit", spell: "spark", stat: "str" });
    expect(withHitSpell({ do: "damage", when: "hit", spell: "spark", stat: "wis" }, "", FEW.stats)).toEqual({ do: "damage", when: "hit", dice: "1d6" });
  });

  it("a spell nobody keeps up loses its mark and what hurts each turn", () => {
    const kept: GameTables = { spells: { aura: { concentration: true, repeats: true, effects: [{ do: "damage", dice: "1d8" }, { do: "damage", when: "turnEnd", dice: "1d8" }] } } };
    expect((endKeepingUp(kept, "aura").reduce(changedData, kept) as Deep).spells.aura).toEqual({ effects: [{ do: "damage", dice: "1d8" }] });
  });
});

it("keeps an enemy that a room's spar names", () => {
  const yard = { enemies: { dummy: {}, rat: {} }, rooms: { yard: { spar: { enemies: ["dummy"] } }, hall: { spar: {} } } };
  expect(blockersOf(yard, "enemies", "dummy")).toEqual([{ why: "spars", ids: ["yard"] }]);
  expect(blockersOf(yard, "enemies", "rat")).toEqual([]);
});

it("keeps a class that a reward names", () => {
  const rewards = [{ do: "xp", classes: ["mage"] }];
  const game = { classes: { mage: {}, rogue: {} }, quests: { word: { classes: ["mage"], rewards } }, npcs: { ada: { gives: rewards } }, features: { chest: { rewards } } };
  expect(blockersOf(game, "classes", "mage")).toEqual([
    { why: "quests", ids: ["word"] },
    { why: "gives", ids: ["ada"] },
    { why: "found", ids: ["chest"] },
  ]);
  expect(blockersOf(game, "classes", "rogue")).toEqual([]);
});
