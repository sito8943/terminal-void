import { describe, expect, it } from "vitest";
import { createRng } from "@terminal-void/engine";
import { createEnemy, createGame } from "@/shared/lib/engine";
import { LOCALES } from "@/lang";
import { DEFAULT_SETTINGS, type Preferences } from "@/shared/lib/settings";
import { MAX_HEROES } from "@/shared/lib/session/constants";
import { heroesOf } from "@/shared/lib/session/heroes";
import { sessionView, submitText } from "./session";
import { newHeroSteps } from "@/shared/lib/session/steps";
import type { Session, Turn } from "@/shared/lib/session/types";
import { createSession, fightEnded } from "@/shared/lib/session/utils";

const make = (session: Session, name: string) => type({ ...session, screen: "title" }, "new", "human", "female", "mage", name);

const names = (session: Session) => heroesOf(session).map((h) => `${h.slot} ${h.game.character?.name}`);

const labels = (session: Session) => sessionView(ctx, session).options.map((o) => o.label);

const ctx = { t: LOCALES.en, dice: DEFAULT_SETTINGS.dice, rng: createRng(1) };
const type = (session: Session, ...inputs: string[]): Turn =>
  inputs.reduce<Turn>((turn, text) => submitText(ctx, turn.session, text), { session, entries: [], save: [] });

/** Where the Back of a step of a new hero goes, after typing these answers. */
const backFrom = (...typed: string[]) => sessionView(ctx, type(createSession(createGame()), "new", ...typed).session).options.at(-1)?.effect;

describe("session", () => {
  it("creates a hero from typed text and asks to save", () => {
    const turn = type(createSession(createGame()), "new", "dwarf", "female", "warrior", "Ada");
    expect(turn.session).toMatchObject({ screen: "menu", game: { character: { name: "Ada", race: "dwarf", hp: 14, stats: { id: "warrior" } } } });
    expect(turn.save).toEqual([1]);
    expect(turn.entries[0]).toMatchObject({ type: "echo" });
  });

  it("asks for the race, says what it adds, and the classes already count it", () => {
    const race = type(createSession(createGame()), "new").session;
    expect(sessionView(ctx, race).options.map((o) => [o.label, o.detail])).toEqual([
      ["Human", "No bonus"],
      ["Dwarf", "+2 CON, +1 HP per level, resists poison"],
      ["Elf", "+2 DEX, never paralyzed"],
      ["Orc", "+2 STR"],
      ["Back", undefined],
    ]);
    const labelsOf = (name: string) => sessionView(ctx, type(race, name, "female").session).options.map((o) => o.label);
    expect(labelsOf("human")[0]).toMatch(/Warrior +HP 12 /);
    expect(labelsOf("dwarf")[0]).toMatch(/Warrior +HP 14 /);
  });

  it("each step goes back to the one before, and the first to the title", () => {
    expect(backFrom()).toEqual({ kind: "go", screen: "title" });
    expect(backFrom("elf")).toEqual({ kind: "go", screen: "race" });
    expect(backFrom("elf", "female")).toEqual({ kind: "go", screen: "gender" });
    expect(backFrom("elf", "female", "mage")).toEqual({ kind: "go", screen: "class" });
  });

  it("asks for the gender after the race, each with its portrait of that race", () => {
    const { session } = type(createSession(createGame()), "new", "elf");
    const { options } = sessionView(ctx, session);
    expect(options.map((o) => o.label)).toEqual(["Female", "Male", "Back"]);
    expect(options.map((o) => o.portrait)).toEqual([expect.stringContaining("elf_female"), expect.stringContaining("elf_male"), undefined]);
    const made = type(session, "female", "mage", "Ada").session;
    expect(made.game.character).toMatchObject({ race: "elf", gender: "female" });
    const sheet = sessionView(ctx, { ...made, screen: "character" });
    expect(sheet.lines).toContain("Gender: Female");
    expect(sheet.portrait).toContain("elf_female");
  });

  it("in Spanish, the names of the class and the race go with the gender", () => {
    const es = { ...ctx, t: LOCALES.es };
    const lines = (gender: string) => {
      const { session } = type(createSession(createGame()), "new", "elf", gender, "mage", "Ada");
      return sessionView(es, { ...session, screen: "character" }).lines;
    };
    expect(lines("female")).toEqual(expect.arrayContaining(["Raza: Elfa", "Clase: Maga"]));
    expect(lines("male")).toEqual(expect.arrayContaining(["Raza: Elfo", "Clase: Mago"]));
  });

  it("asks only what the game has, and the name first or last, as it says", () => {
    const table = { a: { id: "a" } };
    expect(newHeroSteps({ races: table, genders: table }, { nameLast: true })).toEqual(["race", "gender", "class", "name"]);
    expect(newHeroSteps({ races: table, genders: table }, {})).toEqual(["name", "race", "gender", "class"]);
    expect(newHeroSteps({}, {})).toEqual(["name", "class"]);
  });

  it("a hero kept without a race reads as human", () => {
    const { session } = type(createSession(createGame()), "new", "human", "female", "mage", "Ada");
    const { race: _, ...character } = session.game.character!;
    expect(sessionView(ctx, { ...session, screen: "character", game: { ...session.game, character } }).lines).toContain("Race: Human");
  });

  it("an unknown command or a bad name changes nothing and says why", () => {
    const start = createSession(createGame());
    const unknown = type(start, "dance");
    expect(unknown.session).toBe(start);
    expect(unknown.entries).toMatchObject([{ text: "> dance" }, { key: "invalidChoice" }]);
    const naming = type(start, "new", "elf", "female", "mage").session;
    expect(type(naming, " ").session).toBe(naming);
    expect(sessionView(ctx, naming).prompt).toBe("name");
  });

  it("settings open from the title, only where there are any, and a change leaves no trace in the history", () => {
    const preferences: Preferences = { ...DEFAULT_SETTINGS, lang: "en", sound: true, volume: { sfx: 100, ui: 100, music: 60 }, reducedMotion: false };
    const start = createSession(createGame());
    expect(sessionView(ctx, start).options.map((o) => o.label)).not.toContain("Settings");
    const { session } = submitText({ ...ctx, preferences }, start, "settings");
    expect(session.screen).toBe("settings");
    const turn = submitText({ ...ctx, preferences }, session, "sound");
    expect(turn).toEqual({ session, entries: [], save: [], setting: { key: "sound", value: false } });
  });

  it("the hero saves in camp, not on the way", () => {
    const hero = type(createSession(createGame()), "new", "human", "female", "warrior", "Ada").session;
    expect(type(hero, "save").save).toEqual([]);
    expect(type(hero, "make camp", "save").save).toEqual([1]);
  });

  it("saves when a fight ends, only if the player asked for it", () => {
    const hero = type(createSession(createGame()), "new", "human", "female", "warrior", "Ada").session;
    const goblin = { ...createEnemy("goblin"), hp: 1 };
    const start = (autoSave: boolean) => {
      const preferences: Preferences = { ...DEFAULT_SETTINGS, autoSave, lang: "en", sound: true, volume: { sfx: 100, ui: 100, music: 60 }, reducedMotion: false };
      const fighting = { ...ctx, rng: createRng(1), preferences };
      const saves: { over: boolean; save: number[] }[] = [];
      let session: Session = { ...hero, game: { ...hero.game, phase: { kind: "encounter", enemies: [goblin] } } };
      for (let i = 0; i < 20 && (i === 0 || session.game.phase.kind === "battle"); i++) {
        const turn = submitText(fighting, session, i === 0 ? "fight" : i % 2 ? "attack goblin" : "end turn");
        session = turn.session;
        saves.push({ over: session.game.phase.kind === "explore", save: turn.save });
      }
      expect(saves.at(-1)?.over).toBe(true);
      return saves;
    };
    const on = start(true);
    expect(on.at(-1)?.save).toEqual([1]);
    expect(on.slice(0, -1).flatMap((s) => s.save)).toEqual([]);
    expect(start(false).flatMap((s) => s.save)).toEqual([]);
  });

  it("a fight lost before the first turn also ends; sneaking past one is not a fight", () => {
    const met = { ...createGame(), phase: { kind: "encounter" as const, enemies: [createEnemy("goblin")] } };
    expect(fightEnded(met, createGame(), [{ key: "battle.defeat.2", params: { room: { ref: "room", id: "edge_of_void" } }, tone: "bad" }])).toBe(true);
    expect(fightEnded(met, createGame(), [])).toBe(false);
  });

  describe("several heroes", () => {
    const ada = make(createSession(createGame()), "Ada").session;

    it("the title only lists heroes when there are any", () => {
      expect(labels(createSession(createGame()))).toEqual(["Start Game", "How to play", "Credits"]);
      expect(labels({ ...ada, screen: "title" })).toEqual(["Continue Game", "Heroes", "New Game", "How to play", "Credits"]);
    });

    it("a new hero takes its own slot, starts clean, and the one before is kept as it was", () => {
      const played = { ...ada, game: { ...ada.game, searched: ["x"], character: { ...ada.game.character!, gold: 77 } } };
      const turn = make(played, "Bob");
      expect(names(turn.session)).toEqual(["1 Ada", "2 Bob"]);
      expect(turn.save).toEqual([1, 2]);
      expect(turn.session.others[1]).toBe(played.game);
      expect(turn.session.game).toMatchObject({ character: { name: "Bob" }, searched: [] });
      expect(turn.session.game.log).toHaveLength(ada.game.log.length);
    });

    it("changes hero from the list, and saves the one before", () => {
      const both = make(ada, "Bob").session;
      const list = type({ ...both, screen: "title" }, "heroes").session;
      expect(sessionView(ctx, list).options[0]).toMatchObject({ label: "Ada", detail: "Human Mage, level 1 · Edge of the Void" });
      const turn = type(list, "ada");
      expect(turn.session).toMatchObject({ screen: "menu", slot: 1, game: { character: { name: "Ada" } } });
      expect(turn.save).toEqual([2]);
      expect(names(turn.session)).toEqual(["1 Ada", "2 Bob"]);
      expect(type(list, "bob")).toMatchObject({ save: [], session: { screen: "menu", slot: 2 } });
    });

    it("asks before deleting; the next hero takes the place of the current one", () => {
      const list = type({ ...make(ada, "Bob").session, screen: "title" }, "heroes").session;
      const asked = type(list, "delete", "bob");
      expect(asked).toMatchObject({ save: [], session: { screen: "confirmDelete" } });
      expect(sessionView(ctx, asked.session)).toMatchObject({ startAt: 1 });
      expect(names(type(asked.session, "no").session)).toEqual(["1 Ada", "2 Bob"]);
      const gone = type(asked.session, "yes");
      expect(gone).toMatchObject({ save: [2], session: { screen: "heroes", slot: 1, game: { character: { name: "Ada" } } } });
      const none = type(gone.session, "delete", "ada", "yes");
      expect(none).toMatchObject({ save: [1], session: { screen: "title", others: {}, game: { character: null } } });
    });

    it("there is room for six, and a deleted one leaves theirs", () => {
      const full = ["Bob", "Cid", "Dan", "Eve", "Fay"].reduce((s, name) => make(s, name).session, ada);
      const refused = type({ ...full, screen: "title" }, "new");
      expect(refused).toMatchObject({ save: [], session: { screen: "heroes" }, entries: [{}, { key: "heroesFull", params: { max: MAX_HEROES } }] });
      const room = type(refused.session, "delete", "cid", "yes").session;
      expect(names(make(room, "Gus").session)).toContain("3 Gus");
    });
  });
});
