import { inspectGame, memoryFolder, newGameFiles, readGameFiles } from "@terminal-void/project";
import { describe, expect, it } from "vitest";
import { importOf, PACK, type SrdTable } from "./index";
import { attacksIn, enemyOf, hitLineOf } from "./monsters";
import { classLevelOf, spellOf } from "./spells";
import { classOf, raceOf } from "./heroes";
import type { Monster, Spell } from "./source";

const monster = (more: Partial<Monster>): Monster => ({
  index: "cave-thing",
  name: "Cave Thing",
  type: "monstrosity",
  armor_class: [{ value: 13 }],
  hit_points: 30,
  strength: 16,
  dexterity: 12,
  constitution: 14,
  intelligence: 3,
  wisdom: 10,
  charisma: 5,
  damage_resistances: [],
  damage_vulnerabilities: [],
  damage_immunities: [],
  condition_immunities: [],
  challenge_rating: 2,
  xp: 450,
  proficiency_bonus: 2,
  ...more,
});

const bite = { name: "Bite", desc: "Melee Attack Roll: +5, reach 5 ft. Hit: 7 (1d8 + 3) Piercing damage.", attack_bonus: 5, damage: [{ damage_dice: "1d8+3", damage_type: { index: "piercing" } }] };

describe("a monster as an enemy", () => {
  it("counts the attacks Multiattack says, not the ones it may swap", () => {
    expect(attacksIn(undefined)).toBe(1);
    expect(attacksIn({ name: "Multiattack", desc: "The dragon makes three Rend attacks. It can replace one attack with a use of Spellcasting." })).toBe(3);
    expect(attacksIn({ name: "Multiattack", desc: "It makes one Bite attack and two Claw attacks." })).toBe(3);
  });

  it("keeps the SRD's numbers, its first attack, the others to pick from, and says what it leaves out", () => {
    const claw = { ...bite, name: "Claw", desc: "Melee Attack Roll: +5, reach 5 ft. Hit: 5 (1d4 + 3) Slashing damage. If the target is Medium, it has the Prone condition.", damage: [{ damage_dice: "1d4+3", damage_type: { index: "slashing" } }] };
    const breath = { name: "Acid Spit", desc: "Dexterity Saving Throw: DC 12…", dc: { dc_type: { index: "dex" }, dc_value: 12, success_type: "half" } };
    const entry = enemyOf(
      monster({
        actions: [{ name: "Multiattack", desc: "It makes two Claw attacks.", multiattack_type: "actions", actions: [{ action_name: "Claw", count: 2, type: "melee" }] }, bite, claw, breath],
        damage_resistances: ["necrotic"],
        proficiencies: [{ value: 4, proficiency: { index: "skill-stealth" } }, { value: 3, proficiency: { index: "saving-throw-con" } }],
        special_abilities: [{ name: "Pack Tactics", desc: "…" }, { name: "Keen Smell", desc: "…" }],
      }),
    );
    expect(entry?.row).toMatchObject({
      type: "monstrosity",
      resists: ["necrotic"],
      hp: 30,
      ac: 13,
      initiative: 1,
      attack: { bonus: 5, damage: "1d4+3", damageType: "slashing", name: "claw", count: 2, onHit: { condition: "prone", save: "str", dc: 13 }, or: [{ damage: "1d8+3", damageType: "piercing", name: "bite" }] },
      saves: ["con"],
      checks: { sneak: 4 },
      skills: ["pack_tactics"],
      xpReward: 450,
      goldReward: 30,
    });
    expect(entry?.attacks).toEqual({ bite: { name: "Bite", used: "{enemy} bites {target}: {damage} damage." }, claw: { name: "Claw", used: "{enemy} claws {target}: {damage} damage." } });
    expect(entry?.cut).toEqual(["Acid Spit (a saving throw)", "Keen Smell"]);
    expect(entry?.needs).toContainEqual({ table: "damageTypes", id: "necrotic", optional: true });
    expect(entry?.needs).toContainEqual({ table: "conditions", id: "prone", optional: true });
  });

  it("brings damage of another type on top of a hit as extra damage, and says the rest", () => {
    const rend = {
      name: "Rend",
      desc: "Melee Attack Roll: +11, reach 10 ft. Hit: 13 (2d6 + 6) Slashing damage plus 4 (1d8) Acid damage.",
      attack_bonus: 11,
      damage: [{ damage_dice: "2d6+6", damage_type: { index: "slashing" } }, { damage_dice: "1d8", damage_type: { index: "acid" } }],
    };
    const ram = { ...bite, name: "Ram", desc: "Melee Attack Roll: +5. Hit: 6 (1d6 + 3) Bludgeoning damage, or 10 (2d6 + 3) if it moved.", damage: [{ damage_dice: "1d6+3", damage_type: { index: "bludgeoning" } }, { damage_dice: "2d6+3", damage_type: { index: "bludgeoning" } }] };
    const entry = enemyOf(monster({ actions: [rend, ram] }));
    expect(entry?.row.attack).toMatchObject({ damage: "2d6+6", damageType: "slashing", extraDamage: [{ damage: "1d8", damageType: "acid" }] });
    expect(entry?.needs).toContainEqual({ table: "damageTypes", id: "acid" });
    expect(entry?.cut).toContain("Ram: the extra 2d6+3 bludgeoning");
  });

  it("is no enemy without an attack to roll", () => {
    expect(enemyOf(monster({ actions: [] }))).toBeUndefined();
  });
});

/** One that comes, and why. */
const said = ({ table, entry: { id }, isNeeded, isOptional }: { table: string; entry: { id: string }; isNeeded: boolean; isOptional: boolean }) => `${table}.${id}${isOptional ? " (may stay out)" : isNeeded ? " (needed)" : ""}`;

describe("an attack's hit line", () => {
  it("says what a body does, how a weapon hurts, or that it hits, with blanks for who and how much", () => {
    expect(hitLineOf("Petrifying Bite", "piercing", false)).toBe("{enemy} bites {target}: {damage} damage.");
    expect(hitLineOf("Shortbow", "piercing", true)).toBe("{enemy} shoots {target} with its Shortbow: {damage} damage.");
    expect(hitLineOf("Scimitar", "slashing", false)).toBe("{enemy} slashes {target} with its Scimitar: {damage} damage.");
    expect(hitLineOf("Life Drain", "necrotic", false)).toBe("{enemy}'s Life Drain hits {target}: {damage} damage.");
  });
});

/** A spell of the SRD with only what the reading needs. */
const spell = (changes: Partial<Spell>): Spell => ({ index: "x", name: "X", level: 1, classes: [{ index: "wizard" }], casting_time: "Action", duration: "Instantaneous", concentration: false, description: "", ...changes });

describe("a spell of the SRD", () => {
  it("does damage with an attack roll, or with a save for half, to one enemy or to all of them in its area", () => {
    const bolt = spellOf(spell({ index: "fire-bolt", level: 0, attack_type: "ranged", damage: { damage_type: { index: "fire" }, damage_at_character_level: { "1": "1d10", "5": "2d10" } } }));
    expect(bolt?.row).toEqual({ classes: { wizard: 1 }, cantrip: true, cost: 0, effects: [{ do: "damage", dice: "1d10", damageType: "fire", roll: "attack" }] });
    expect(bolt?.text).toEqual({ name: "X", description: "attack: {dice} damage" });
    const ball = spellOf(spell({ level: 3, damage: { damage_type: { index: "fire" }, damage_at_slot_level: { "3": "8d6" } }, description: "Each creature in a 20-foot-radius Sphere makes a Dexterity saving throw, taking 8d6 Fire damage on a failed save or half as much damage on a successful one." }));
    expect(ball?.row).toMatchObject({ classes: { wizard: 5 }, cost: 5, effects: [{ do: "damage", to: "enemies", dice: "8d6", damageType: "fire", save: "dex" }] });
    expect(ball?.needs).toEqual([{ table: "damageTypes", id: "fire" }]);
  });

  it("leaves a condition on a failed save: the one that hinders most, and says the others", () => {
    const pattern = spellOf(spell({ level: 3, description: "Each creature in a 30-foot Cube must make a Wisdom saving throw. On a failed save, the target has the Charmed condition. While Charmed, it has the Incapacitated condition.", duration: "Concentration, up to 1 minute" }));
    expect(pattern?.row).toMatchObject({ effects: [{ do: "condition", to: "enemies", condition: "incapacitated", save: "wis" }] });
    expect(pattern?.cut).toContain("It also leaves charmed");
    expect(pattern?.needs).toContainEqual({ table: "conditions", id: "incapacitated" });
  });

  it("one to keep up goes on hurting, is cast again for nothing, or leaves a condition; one that hurts once is not kept up", () => {
    const acid = { damage: { damage_type: { index: "acid" }, damage_at_slot_level: { "1": "2d10" } }, description: "It makes a Constitution saving throw, taking half as much damage on a successful one.", concentration: true, duration: "up to 1 minute" };
    const harm = { do: "damage", dice: "2d10", damageType: "acid", save: "con" };
    const beam = spellOf(spell({ index: "moonbeam", ...acid }));
    expect(beam?.row).toMatchObject({ concentration: true, effects: [{ ...harm, to: "enemies" }, { ...harm, to: "enemies", when: "turnEnd" }] });
    expect(beam?.row).not.toHaveProperty("repeats");
    expect(beam?.text).toMatchObject({ description: "{dice} damage to every enemy, half if they save, now and at the end of each of their turns while you keep it up" });
    expect(spellOf(spell({ index: "heat-metal", ...acid }))?.row).toMatchObject({ concentration: true, repeats: true, effects: [harm] });
    const once = spellOf(spell({ index: "mind-spike", ...acid }));
    expect(once?.row).not.toHaveProperty("concentration");
    expect(once?.cut).toContain("It lasts (up to 1 minute): here it hurts once");
    const hold = { description: "It must succeed on a Wisdom saving throw or have the Paralyzed condition." };
    expect(spellOf(spell({ ...hold, concentration: true }))?.row).toMatchObject({ concentration: true });
    expect(spellOf(spell(hold))?.row).not.toHaveProperty("concentration");
  });

  it("its lists name only spells of the pack", () => {
    const kept = PACK.spells.filter(({ row }) => row.concentration === true);
    expect(kept.filter(({ row }) => (row.effects as { when?: string }[]).some(({ when }) => when === "turnEnd"))).toHaveLength(13);
    expect(kept.filter(({ row }) => row.repeats === true)).toHaveLength(6);
  });

  it("is not here when a battle can't cast it: healing, spells for outside battle", () => {
    expect(spellOf(spell({ index: "cure-wounds", description: "A creature you touch regains a number of Hit Points equal to 2d8." }))).toBeUndefined();
    expect(spellOf(spell({ index: "alarm", casting_time: "1 minute" }))).toBeUndefined();
  });

  it("comes to each class at the level it casts it: later for paladins and rangers", () => {
    expect([0, 1, 3, 5].map((level) => classLevelOf(level, "wizard"))).toEqual([1, 1, 5, 9]);
    expect([1, 2, 5].map((level) => classLevelOf(level, "paladin"))).toEqual([1, 5, 17]);
  });
});

describe("a class and a species of the SRD", () => {
  it("a class: its hit die and saves, armor from its training, the stats it fights with, and a weapon to start with", () => {
    const fighter = classOf({ index: "fighter", name: "Fighter", hit_die: 10, saving_throws: [{ index: "str" }, { index: "con" }], proficiencies: [{ index: "all-armor" }, { index: "shields" }] });
    expect(fighter?.row).toEqual({ hitDie: 10, armor: [[1, 16], [5, 18]], armorStatMax: 0, saves: ["str", "con"], mainStat: "str", stats: { str: 16, dex: 12, con: 14, int: 8, wis: 13, cha: 10 } });
    expect(fighter?.game).toEqual([{ path: ["starterWeapons", "fighter"], value: "greatsword" }]);
    expect(fighter?.needs).toContainEqual({ table: "items", id: "greatsword" });
    expect(fighter?.needs).toContainEqual({ table: "skills", id: "second_wind", optional: true });
    expect(fighter?.cut).toContain("Shields");
  });

  it("a species: what the engine can do of it", () => {
    expect(raceOf({ index: "dwarf", name: "Dwarf" })).toMatchObject({ row: { resists: ["poison"], hpPerLevel: 1 }, needs: [{ table: "damageTypes", id: "poison" }] });
    expect(raceOf({ index: "elf", name: "Elf" })?.row).toEqual({ conditionImmunities: ["asleep"] });
    expect(raceOf({ index: "kobold", name: "Kobold" })).toBeUndefined();
  });

  it("a class brings its skills, and its spells keep it", () => {
    const { entries } = importOf(PACK, { ids: {}, attacks: [], checks: ["sneak"] }, [{ table: "classes", id: "wizard" }, { table: "spells", id: "fireball" }, { table: "classes", id: "rogue" }]);
    expect(entries.find(({ entry }) => entry.id === "fireball")?.entry.row.classes).toEqual({ wizard: 5 });
    expect(entries.find(({ entry }) => entry.id === "sneak_attack")?.entry.row.classes).toEqual({ rogue: 1 });
    expect(entries.find(({ entry }) => entry.id === "extra_attack")).toBeUndefined();
  });
});

describe("the pack", () => {
  it("gives each enemy a description of what it is and how it fights", () => {
    expect(PACK.enemies.find(({ id }) => id === "troll")?.text).toEqual({ name: "Troll", description: "Large giant. It fights with Rend, three times a turn. Its wounds close every turn." });
    for (const { text } of PACK.enemies) expect(text).toMatchObject({ description: expect.stringMatching(/^[A-Z].*It fights with .+\.$/) });
  });

  it("gives damage and enemy types a name and what they are", () => {
    expect(PACK.damageTypes.find(({ id }) => id === "fire")?.text).toEqual({ name: "Fire", description: "Flames, unbearable heat." });
    expect(PACK.enemyTypes.find(({ id }) => id === "undead")?.text).toEqual({ name: "Undead", description: "The dead, risen again. They never sleep." });
    for (const { text } of [...PACK.damageTypes, ...PACK.enemyTypes]) expect(text).toMatchObject({ description: expect.stringMatching(/\.$/) });
  });

  it("brings battle lines for conditions", () => {
    for (const { text } of PACK.conditions) expect(text).toMatchObject({ gain: expect.stringContaining("{target}"), resist: expect.stringContaining("{target}"), end: expect.stringContaining("{target}"), stays: expect.stringContaining("{target}") });
  });
  it("brings what an entry needs, once, and nothing the game has", () => {
    const { entries, attacks } = importOf(PACK, { ids: { stats: ["str", "dex", "con", "int", "wis", "cha"] }, attacks: ["bite"], checks: ["sneak"] }, [
      { table: "enemies", id: "wolf" },
      { table: "enemies", id: "wolf" },
    ]);
    expect(entries.map(said)).toEqual(["enemyTypes.beast (needed)", "damageTypes.physical (may stay out)", "damageTypes.piercing (needed)", "skills.pack_tactics (may stay out)", "conditions.prone (may stay out)", "enemies.wolf"]);
    expect(attacks).toEqual({});
  });

  it("Shield brings the spell it stops, or lets it through when that one stays out", () => {
    const have = { ids: { damageTypes: ["force"] }, attacks: [], checks: [] };
    const shieldOf = (leftOut: string[]) => importOf(PACK, have, [{ table: "spells", id: "shield" }], leftOut).entries.map(({ entry: { id, row } }) => [id, row.effects]);
    expect(shieldOf([]).map(([id]) => id)).toEqual(["magic_missile", "shield"]);
    expect(shieldOf([])[1]?.[1]).toEqual([{ do: "armor", when: "hurt", ac: 5, stops: ["magic_missile"] }]);
    expect(shieldOf(["spells magic_missile"])).toEqual([["shield", [{ do: "armor", when: "hurt", ac: 5 }]]]);
  });

  it("what an entry can go without stays out when unticked, and the entry stops naming it", () => {
    const have = { ids: { stats: ["str", "dex", "con", "int", "wis", "cha"] }, attacks: [], checks: [] };
    const { entries, leftOut } = importOf(PACK, have, [{ table: "enemies", id: "wolf" }], ["conditions prone", "skills pack_tactics", "damageTypes physical"]);
    expect(entries.map(({ table, entry: { id } }) => `${table}.${id}`)).toEqual(["enemyTypes.beast", "damageTypes.piercing", "enemies.wolf"]);
    expect(leftOut.map(({ table, entry: { id } }) => `${table}.${id}`)).toEqual(["damageTypes.physical", "skills.pack_tactics", "conditions.prone"]);
    // Its damage type comes in no group.
    expect(entries.find(({ entry: { id } }) => id === "piercing")?.entry.row).toEqual({});
    const wolf = entries.at(-1)?.entry;
    expect(wolf?.row).not.toHaveProperty("skills");
    expect(wolf?.row.attack).not.toHaveProperty("onHit");
    expect(wolf?.cut).toContain("Its prone (conditions): left out");
    // A condition brings no stats: a game without them has its own saves.
    const paralyzed = importOf(PACK, { ids: {}, attacks: [], checks: [] }, [{ table: "conditions", id: "paralyzed" }]);
    expect(paralyzed.entries.map(({ table, entry: { id } }) => `${table}.${id}`)).toEqual(["conditions.paralyzed"]);
  });

  it("all of it, in an empty game, checks with nothing wrong in what it brings", async () => {
    const files = newGameFiles({ id: "srd-all", name: "All of it" });
    const tables: readonly SrdTable[] = ["stats", "damageTypes", "enemyTypes", "conditions", "items", "enemies", "skills", "spells", "classes", "races"];
    const { entries, attacks } = importOf(PACK, { ids: {}, attacks: [], checks: [] }, tables.flatMap((table) => PACK[table].map(({ id }) => ({ table, id }))));
    const texts = JSON.parse(files["texts/en.json"] ?? "{}") as { content: Record<string, Record<string, unknown>> };
    for (const table of tables) {
      // The studio adds the engine's own Asleep with a game's first conditions.
      const asleep = table === "conditions" ? { asleep: { attacksAgainst: "advantage", skipsTurn: true, ends: ["damage", "save", { turns: 3 }] } } : {};
      const rows = { ...asleep, ...Object.fromEntries(entries.filter((one) => one.table === table).map(({ entry }) => [entry.id, entry.row])) };
      files[`data/${table}.json`] = JSON.stringify(rows);
      texts.content[table] = { ...(table === "conditions" ? { asleep: { name: "Asleep", description: "It sleeps." } } : {}), ...Object.fromEntries(entries.filter((one) => one.table === table).map(({ entry }) => [entry.id, entry.text])) };
    }
    texts.content.attacks = { ...attacks };
    // What the studio sets in game.json: the starter weapons, and the first race as the one heroes have.
    const game = JSON.parse(files["data/game.json"] ?? "{}") as Record<string, unknown>;
    const weapons = Object.fromEntries(entries.flatMap(({ entry }) => (entry.game ?? []).map(({ path, value }) => [path[1], value])));
    files["data/game.json"] = JSON.stringify({ ...game, starterWeapons: { ...(game.starterWeapons as object), ...weapons }, defaultRace: "human" });
    files["texts/en.json"] = JSON.stringify(texts);
    const { problems } = inspectGame(await readGameFiles(memoryFolder(files)), { id: "srd-all", external: true });
    const errors = problems.filter(({ level }) => level === "error").map(({ where, message }) => `${where}: ${message}`);
    // What an empty game lacks anyway: its checks (Hide needs sneak), a room, a potion.
    expect(errors.filter((line) => !/^(checks\.|startRoom|potionItem)/.test(line) && !line.includes('no check "sneak"'))).toEqual([]);
    expect(entries.length).toBeGreaterThan(400);
  });
});
