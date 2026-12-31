import { describe, expect, it } from "vitest";
import { game, look } from "../test/helpers";
import { checkLook } from "./check";
import { checkFiles } from "./files";
import { wantedTexts } from "./texts";

const check = (changes: Record<string, unknown>, data: Record<string, unknown> = {}) => checkLook(game(data), look(changes));

/** The problems of the texts of an enemy "rat". */
const about = (rat: unknown) => check({ "texts.en.content.enemies.rat": rat }, { "enemies.rat": {} }).filter(({ where }) => where.startsWith("texts.en.content.enemies.rat"));

describe("checkLook", () => {
  it("finds nothing in a valid look", () => {
    expect(check({})).toEqual([]);
  });

  it.each<[string, Record<string, unknown>, string]>([
    ["a missing name", { "texts.en.content.enemies.rat": undefined }, "texts.en.content.enemies.rat"],
    ["a throwable without its description", { "texts.en.content.items.flask.description": undefined }, "texts.en.content.items.flask.description"],
    ["a missing damage type name", { "texts.en.content.damageTypes.fire": undefined }, "texts.en.content.damageTypes.fire"],
    ["a missing enemy type name", { "texts.en.content.enemyTypes.vermin": undefined }, "texts.en.content.enemyTypes.vermin"],
    ["a missing description", { "texts.en.content.rooms.gate.description": undefined }, "texts.en.content.rooms.gate.description"],
    ["a text where a line goes", { "texts.en.content.spells.spark.description": "x" }, "texts.en.content.spells.spark.description"],
    ["the option of another check", { "texts.en.content.features.well.options": undefined }, "texts.en.content.features.well.options.spot"],
    ["missing words of a reward", { "texts.en.content.features.well.xp": undefined }, "texts.en.content.features.well.xp"],
    ["a skill that calls others without its line", { "texts.en.content.skills.swarm.used": undefined }, "texts.en.content.skills.swarm.used"],
    ["a part of a language", { "texts.en.story": undefined }, "texts.en.story"],
    ["a second language that isn't whole", { "texts.es": { content: {}, story: {}, words: {} } }, "texts.es.content.enemies.rat"],
    ["a default language without texts", { defaultLang: "es" }, "look.defaultLang"],
    ["an id with capitals", { id: "Tiny Game" }, "look.id"],
    ["a color that isn't hex", { "colors.fg": "white" }, "look.colors.fg"],
    ["a missing color", { "colors.dice": undefined }, "look.colors.dice"],
  ])("error: %s", (_, changes, where) => {
    expect(check(changes)).toContainEqual({ level: "error", where, message: expect.any(String) });
  });

  it("NPCs: warns without lines or a name, and about texts and pictures of unknown ones", () => {
    const data = { npcs: { clerk: { room: "gate" } } };
    const mine = (changes: Record<string, unknown>) => check(changes, data).filter(({ where }) => where.includes("npcs"));
    const words = { name: "Mara", lines: ["Hello."] };
    expect(mine({ "texts.en.content.npcs": { clerk: words } })).toEqual([]);
    expect(mine({ "texts.en.content.npcs": { clerk: { name: "Mara" } } })).toEqual([{ level: "warning", where: "texts.en.content.npcs.clerk.lines", message: expect.any(String) }]);
    expect(mine({ "texts.en.content.npcs": { clerk: { lines: ["Hi"] } } })).toEqual([{ level: "warning", where: "texts.en.content.npcs.clerk.name", message: expect.any(String) }]);
    expect(mine({ "texts.en.content.npcs": { clerk: { lines: ["Hi", " "] , name: "M"} } })).toContainEqual({ level: "error", where: "texts.en.content.npcs.clerk.lines[1]", message: expect.any(String) });
    expect(mine({ "texts.en.content.npcs": { clerk: words, ghost: words }, "pictures.npcs": { ghost: { src: "x.webp" } } }).map((p) => p.where)).toEqual(["texts.en.content.npcs.ghost", "pictures.npcs.ghost"]);
    // The dictionary can name it
    const dictionary = { ...data, names: { any: { any: ["Sam"] } } };
    expect(checkLook(game(dictionary), look({ "texts.en.content.npcs": { clerk: { lines: ["Hi"] } } })).filter(({ where }) => where.endsWith("clerk.name"))).toEqual([]);
  });

  it("quests: warns without a name or offer lines, which must be a list", () => {
    const data = { npcs: { clerk: { room: "gate", quests: ["rats"] } }, quests: { rats: { objectives: [{ go: "hall" }] } } };
    const mine = (texts: unknown) => check({ "texts.en.content.quests": texts, "texts.en.content.npcs": { clerk: { name: "Mara", lines: ["Hi"] } } }, data).filter(({ where }) => where.includes("quests"));
    const words = { name: "Rats", offer: ["Listen.", "Rats!"], talk: { clerk: "Well?" } };
    expect(mine({ rats: words })).toEqual([]);
    expect(mine({ rats: { name: "Rats", offer: [] } })).toEqual([{ level: "warning", where: "texts.en.content.quests.rats.offer", message: expect.any(String) }]);
    expect(mine({}).map((p) => [p.level, p.where])).toEqual([["warning", "texts.en.content.quests.rats.name"], ["warning", "texts.en.content.quests.rats.offer"]]);
    expect(mine({ rats: { ...words, offer: "Rats!" } })).toContainEqual({ level: "error", where: "texts.en.content.quests.rats.offer", message: expect.any(String) });
    expect(mine({ rats: words, ghost: words }).map((p) => p.where)).toEqual(["texts.en.content.quests.ghost"]);
  });

  it("asks for the name and the short name of each stat", () => {
    const data = { stats: { str: {} } };
    expect(check({}, data)).toContainEqual({ level: "error", where: "texts.en.content.stats.str", message: expect.any(String) });
    expect(check({ "texts.en.content.stats": { str: { name: "Strength" } } }, data)).toContainEqual({ level: "error", where: "texts.en.content.stats.str.short", message: expect.any(String) });
    expect(check({ "texts.en.content.stats": { str: { name: "Strength", short: "STR" } } }, data)).toEqual([]);
  });

  it("takes an enemy's name alone or with a description, which must be a text", () => {
    expect(about("Rat")).toEqual([]);
    expect(about({ name: "Rat", description: "Small beast. It fights with Bite." })).toEqual([]);
    expect(about({ description: "Small beast." })).toContainEqual({ level: "error", where: "texts.en.content.enemies.rat.name", message: expect.any(String) });
    expect(about({ name: "Rat", description: 3 })).toContainEqual({ level: "error", where: "texts.en.content.enemies.rat.description", message: expect.any(String) });
  });

  it("an attack's name can come with its hit line, a line with blanks", () => {
    const named = { "enemies.rat.attack.name": "bite" };
    expect(check({ "texts.en.content.attacks": { bite: { name: "Bite", used: () => "Rat bites." } } }, named)).toEqual([]);
    expect(check({ "texts.en.content.attacks": { bite: { name: "Bite", used: "Rat bites." } } }, named)).toContainEqual({ level: "error", where: "texts.en.content.attacks.bite.used", message: expect.any(String) });
  });

  it("asks for the name of each attack of the enemies, and warns of names no attack uses", () => {
    const named = { "enemies.rat.attack.name": "bite" };
    expect(check({}, named)).toContainEqual({ level: "error", where: "texts.en.content.attacks.bite", message: expect.any(String) });
    expect(check({ "texts.en.content.attacks": { bite: "Bite" } }, named)).toEqual([]);
    expect(check({ "texts.en.content.attacks": { claw: "Claw" } })).toContainEqual({ level: "warning", where: "texts.en.content.attacks.claw", message: expect.any(String) });
    expect(wantedTexts(game(named))).toContainEqual(["content", "attacks", "bite"]);
  });

  it("asks for the line of a spell that calls others, as for a skill", () => {
    const howl = { id: "howl", cost: 0, effects: [{ do: "summon", enemies: ["rat"] }] };
    const data = { "spells.howl": howl, "enemies.queen.mechanics": [{ when: { alone: true }, cast: "howl" }] };
    const named = { name: "Howl", description: () => "" };
    expect(check({ "texts.en.content.spells.howl": named }, data)).toContainEqual({ level: "error", where: "texts.en.content.spells.howl.used", message: expect.any(String) });
    expect(check({ "texts.en.content.spells.howl": { ...named, used: () => "" } }, data)).toEqual([]);
    expect(wantedTexts(game(data)).map((path) => path.join("."))).toContain("content.spells.howl.used");
  });

  it.each<[string, Record<string, unknown>, string]>([
    ["an enemy without a picture", { "pictures.enemies.rat": undefined }, "pictures.enemies.rat"],
    ["an area without a picture", { "pictures.areas.cellar": undefined }, "pictures.areas.cellar"],
    ["a damage type of a spell without an element", { "damageElements.fire": undefined }, "damageElements.fire"],
    ["an element for no damage type", { "damageElements.acid": "force" }, "damageElements.acid"],
    ["a text for nothing", { "texts.en.content.enemies.bat": "Bat" }, "texts.en.content.enemies.bat"],
    ["a picture for nothing", { "pictures.enemies.bat": { src: "b.svg" } }, "pictures.enemies.bat"],
    ["a color hard to read", { "colors.dim": "#222" }, "look.colors.dim"],
    ["a battle order for no class", { battleOrder: { bard: ["spells"] } }, "battleOrder.bard"],
    ["a move that doesn't exist", { battleOrder: { witch: ["spells", "dance"] } }, "battleOrder.witch[1]"],
    ["a move written twice", { battleOrder: { witch: ["spells", "attack", "spells"] } }, "battleOrder.witch[2]"],
    ["a battle order that isn't a list", { battleOrder: { witch: "spells" } }, "battleOrder.witch"],
    ["a battle order that isn't a table", { battleOrder: ["spells"] }, "battleOrder"],
  ])("warning: %s", (_, changes, where) => {
    expect(check(changes)).toEqual([{ level: "warning", where, message: expect.any(String) }]);
  });

  it("portraits: none is fine, one missing or for nothing is not", () => {
    const data = { races: { elf: { id: "elf" }, orc: { id: "orc" } }, defaultRace: "elf" };
    const names = { "texts.en.content.races": { elf: "Elf", orc: "Orc" } };
    const src = { src: "p.svg" };
    expect(check(names, data)).toEqual([]);
    expect(check({ ...names, "pictures.races": { elf: src, orc: src } }, data)).toEqual([]);
    expect(check({ ...names, "pictures.races": { elf: src, elv: src } }, data).map((p) => p.where)).toEqual(["pictures.races.orc", "pictures.races.elv"]);
  });

  it("classes have portraits like races, and any item may have a picture", () => {
    const src = { src: "p.svg" };
    expect(check({ "pictures.classes": { knight: src, witch: src }, "pictures.items": { crown: src } })).toEqual([]);
    expect(check({ "pictures.classes": { knight: src }, "pictures.items": { crwn: src } }).map((p) => p.where)).toEqual(["pictures.classes.witch", "pictures.items.crwn"]);
  });

  it("any enemy type may have a picture, of one the game has", () => {
    const src = { src: "p.svg" };
    expect(check({ "pictures.enemyTypes": { vermin: src } }).map((p) => p.where)).not.toContain("pictures.enemyTypes.vermin");
    expect(check({ "pictures.enemyTypes": { undaed: src } }).map((p) => p.where)).toContain("pictures.enemyTypes.undaed");
  });

  it("any condition may have a picture, of one the game has (the built-in ones without a table)", () => {
    const src = { src: "p.svg" };
    expect(check({ "pictures.conditions": { prone: src } }).map((p) => p.where)).not.toContain("pictures.conditions.prone");
    expect(check({ "pictures.conditions": { proen: src } }).map((p) => p.where)).toContain("pictures.conditions.proen");
  });

  it("any option may have a picture as its icon, of one there is", () => {
    const src = { src: "i.svg" };
    expect(check({ "pictures.icons": { map: src } }).map((p) => p.where)).not.toContain("pictures.icons.map");
    expect(check({ "pictures.icons": { mapa: src } }).map((p) => p.where)).toContain("pictures.icons.mapa");
  });

  it("any scenario may have a picture, of one the game has", () => {
    const src = { src: "p.svg" };
    expect(check({ "pictures.scenarios": { damp: src } }).map((p) => p.where)).not.toContain("pictures.scenarios.damp");
    expect(check({ "pictures.scenarios": { dmap: src } }).map((p) => p.where)).toContain("pictures.scenarios.dmap");
  });

  it("any screen of the app may have a picture, and the checker suggests the right id", () => {
    const src = { src: "p.svg" };
    expect(check({ "pictures.screens": { shop: src } }).map((p) => p.where)).not.toContain("pictures.screens.shop");
    expect(check({ "pictures.screens": { shpo: src } }).map((p) => p.where)).toContain("pictures.screens.shpo");
  });

  it("newHero, the picture shared by the steps of a new hero, is not an unknown id", () => {
    expect(check({ "pictures.screens": { newHero: { src: "p.svg" } } }).map((p) => p.where)).not.toContain("pictures.screens.newHero");
  });

  it("black screens are ids of the app's screens", () => {
    expect(check({ blackScreens: ["shop", "inventory"] })).toEqual([]);
    expect(check({ blackScreens: ["shpo"] }).map((p) => p.where)).toEqual(["blackScreens[0]"]);
    expect(check({ shadeMenuOnly: ["title"] })).toEqual([]);
    expect(check({ shadeMenuOnly: ["titel"] }).map((p) => p.where)).toEqual(["shadeMenuOnly[0]"]);
    expect(check({ blackScreens: "shop" }).map((p) => p.where)).toEqual(["blackScreens"]);
  });

  it("any damage type may have a picture, of one the game has", () => {
    const src = { src: "p.svg" };
    expect(check({ "pictures.damageTypes": { fire: src } }).map((p) => p.where)).not.toContain("pictures.damageTypes.fire");
    expect(check({ "pictures.damageTypes": { fier: src } }).map((p) => p.where)).toContain("pictures.damageTypes.fier");
  });

  it("any skill or spell may have a picture, of one the game has", () => {
    const src = { src: "p.svg" };
    expect(check({ "pictures.skills": { swarm: src }, "pictures.spells": { spark: src } })).toEqual([]);
    expect(check({ "pictures.skills": { swrm: src }, "pictures.spells": { sprak: src } }).map((p) => p.where)).toEqual(["pictures.skills.swrm", "pictures.spells.sprak"]);
  });

  it("portraits by gender: one for each, or one of the race for all", () => {
    const data = { races: { elf: { id: "elf" }, orc: { id: "orc" } }, defaultRace: "elf", genders: { female: { id: "female" }, male: { id: "male" } }, defaultGender: "male" };
    const names = { "texts.en.content.races": { elf: "Elf", orc: "Orc" }, "texts.en.content.genders": { female: "Female", male: "Male" } };
    const src = { src: "p.svg" };
    expect(check({ ...names, "pictures.races": { elf_female: src, elf_male: src, orc: src } }, data)).toEqual([]);
    expect(check({ ...names, "pictures.races": { elf_female: src, orc: src } }, data).map((p) => p.where)).toEqual(["pictures.races.elf_male"]);
    const says = (byGender: unknown) => check({ ...names, "texts.en.content.byGender": byGender }, data).map((p) => p.where.replace("texts.en.content.byGender.", ""));
    expect(says({ female: { races: { elf: "Elfess" } } })).toEqual([]);
    expect(says({ femal: {}, female: { race: {}, races: { elv: "Elfess", orc: 3 } } })).toEqual(["femal", "female.race", "female.races.orc", "female.races.elv"]);
  });

  it("portraits only for races a hero can be of: not an unplayable one, nor one whose subraces are picked instead", () => {
    const races = { elf: { id: "elf" }, wood: { id: "wood", of: "elf" }, orc: { id: "orc", playable: false }, human: { id: "human" } };
    const data = { races, defaultRace: "human", genders: { female: { id: "female" }, male: { id: "male" } }, defaultGender: "male" };
    const names = { "texts.en.content.races": { elf: "Elf", wood: "Wood Elf", orc: "Orc", human: "Human" }, "texts.en.content.genders": { female: "Female", male: "Male" } };
    const src = { src: "p.svg" };
    expect(check({ ...names, "pictures.races": { wood: src, human: src } }, data)).toEqual([]);
    expect(check({ ...names, "pictures.races": { human: src } }, data).map((p) => p.where)).toEqual(["pictures.races.wood_female", "pictures.races.wood_male"]);
  });

  it("says what is wrong with a battle order", () => {
    expect(check({ battleOrder: { witch: ["spells", "attack"] } })).toEqual([]);
    const messages = check({ battleOrder: { wich: ["spels", "flee", "flee"] } }).map((p) => p.message);
    expect(messages).toEqual([
      'The game has no such class, so it is never used. Did you mean "witch"?',
      expect.stringMatching(/^No battle move is called "spels", so it is skipped\. .*"spells"/),
      '"flee" is already in the list: only the first time counts. Remove this one.',
    ]);
  });

  it("says what is wrong with how the options are shown", () => {
    const drawing = Array<string>(16).fill("#".repeat(16));
    expect(check({ options: { default: "both", save: "icon", camp: { icon: drawing }, log: { show: "icon", icon: drawing } } })).toEqual([]);
    const wrong = (options: unknown) => check({ options }).map((p) => `${p.where}: ${p.message}`);
    expect(wrong({ sav: "icon" })).toEqual([expect.stringMatching(/^options\.sav: No option is called "sav".*"save"/)]);
    expect(wrong({ save: "big" })).toEqual(['options.save: It has to be one of "text", "both", "icon".']);
    expect(wrong({ walk: "icon", potion: { show: "icon" } })).toEqual([expect.stringMatching(/^options\.walk: The text .* changes/), expect.stringMatching(/^options\.potion/)]);
    expect(wrong({ default: "icon" })).toEqual([expect.stringMatching(/^options\.default: Every option/)]);
    expect(wrong({ camp: { icon: ["##"] } })).toEqual([expect.stringMatching(/^options\.camp\.icon: An icon is a list of 16/)]);
    expect(wrong({ walk: { wide: true } })).toEqual([]);
    expect(wrong({ walk: { wide: "yes" } })).toEqual(["options.walk.wide: It has to be true or false."]);
    expect(wrong({ size: 28, quests: { size: 12 }, accept: "both", decline: { size: 64 }, spar: { show: "icon" } })).toEqual([]);
    expect(wrong({ size: "big" })).toEqual([expect.stringMatching(/^options\.size: An icon's size .* 12 to 64/)]);
    expect(wrong({ map: { size: 200 } })).toEqual([expect.stringMatching(/^options\.map\.size:/)]);
    expect(wrong("both")).toEqual([expect.stringMatching(/^options: It is not a table/)]);
  });

  it("says which options can't be kept for the camp", () => {
    expect(check({ campOnly: ["save", "log", "inventory", "character"], autoSave: true })).toEqual([]);
    expect(check({ campOnly: ["sav", "shop"] }).map((p) => p.where)).toEqual(["campOnly[0]", "campOnly[1]"]);
    expect(check({ campOnly: "save", autoSave: "yes" }).map((p) => p.where)).toEqual(["campOnly", "autoSave"]);
  });

  it("says which options can't be hidden", () => {
    expect(check({ hiddenOptions: ["log"] })).toEqual([]);
    expect(check({ hiddenOptions: ["lgo", "save"] }).map((p) => p.where)).toEqual(["hiddenOptions[0]", "hiddenOptions[1]"]);
    expect(check({ hiddenOptions: "log" }).map((p) => p.where)).toEqual(["hiddenOptions"]);
  });

  it("says what is wrong in the layout of the corners", () => {
    expect(check({ layout: { corner: { background: "#1a1208cc", radius: 8 }, button: { background: "#3A2A10", radius: 0 } } })).toEqual([]);
    const where = (layout: unknown) => check({ layout }).map((p) => p.where);
    expect(where("corners")).toEqual(["layout"]);
    expect(where({ desktop: { topRight: ["map"] } })).toEqual(["layout.desktop"]);
    expect(where({ corner: { background: "#fff", radius: 65, color: "#000000" }, button: 4 })).toEqual(["layout.corner.background", "layout.corner.radius", "layout.corner.color", "layout.button"]);
    expect(where({ button: { radius: "6" } })).toEqual(["layout.button.radius"]);
  });

  it("asks for the names of the races, when there are any", () => {
    const data = { races: { elf: { id: "elf" } }, defaultRace: "elf" };
    expect(check({}, data).map((p) => p.where)).toEqual(["texts.en.content.races.elf"]);
    expect(check({ "texts.en.content.races": { elf: "Elf" } }, data)).toEqual([]);
  });

  it("never throws", () => {
    for (const value of [undefined, null, 7, "x", []]) {
      for (const key of Object.keys(look())) expect(() => check({ [key]: value })).not.toThrow();
    }
    expect(() => checkLook(game(), null as never)).not.toThrow();
    for (const value of [null, 7, [1], { witch: null }, { witch: [null, {}] }]) {
      expect(() => check({ battleOrder: value })).not.toThrow();
      expect(() => check({ options: value })).not.toThrow();
      expect(() => check({ campOnly: value })).not.toThrow();
      expect(() => check({ hiddenOptions: value })).not.toThrow();
      expect(() => check({ layout: value })).not.toThrow();
      expect(() => check({ layout: { phone: value, corner: value, button: { radius: value } } })).not.toThrow();
    }
  });
});

describe("checkFiles", () => {
  it("asks for the files the page names", () => {
    expect(checkFiles(look(), () => true)).toEqual([]);
    const withFont = look({ font: { family: "Mono", file: "fonts/mono.woff2" } });
    expect(checkFiles(withFont, (file) => file === "icon.svg").map((p) => p.where)).toEqual(["look.font.file"]);
    expect(checkFiles(look(), () => false).map((p) => p.where)).toEqual(["look.icons.page.src", "look.icons.app[0].src"]);
  });
});

it("lists every text the data needs, and the look of the tests has them", () => {
  const paths = wantedTexts(game()).map((path) => path.join("."));
  expect(paths).toContain("content.enemies.rat");
  expect(new Set(paths).size).toBe(paths.length);
  const missing = check({ "texts.en.content": {} });
  // Without any text, the checker complains about the same things.
  const found = missing.map(({ where }) => where.replace("texts.en.", "")).filter((where) => where.startsWith("content."));
  expect(found.filter((where) => !paths.some((path) => path === where || path.startsWith(`${where}.`)))).toEqual([]);
  expect(paths.filter((path) => !found.some((where) => path === where || path.startsWith(`${where}.`)))).toEqual([]);
});
