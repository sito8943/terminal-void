import type { Message } from "@terminal-void/engine";
import type { GameLanguages, GameTexts } from "@terminal-void/look";
import { describe, expect, it } from "vitest";
import { LOOK } from "@/shared/lib/game";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { parseSettings } from "@/shared/lib/settings/utils";
import { settingsView } from "@/features/settings";
import { GENERIC_LOCALES, LOCALES } from "@/lang/constants";
import { localesOf, offeredLangs } from "@/lang/join";
import { detectLang, formatMessage } from "@/lang/utils";

const base = LOOK.texts.es!;

/** A made-up game, only in Spanish. */
const texts: GameTexts = {
  ...base,
  story: { ...base.story, "game.waiting": () => "El mar te esperaba." },
  words: { ...base.words, ui: { ...base.words.ui, titles: { title: "Bienvenido al Mar" } } },
};
const SEA: GameLanguages = { defaultLang: "es", texts: { es: texts } };

describe("the app's texts and the game's", () => {
  const t = localesOf(GENERIC_LOCALES, SEA).es;

  it("are joined into one locale", () => {
    expect(t.ui.titles.title).toBe("Bienvenido al Mar");
    expect(t.ui.titles.inventory).toBe("Inventario");
    expect(t.ui.settings.kinds).toMatchObject({ check: "Pruebas", explore: "Exploración" });
    expect(t.content).toBe(texts.content);
    expect(formatMessage(t, { key: "game.waiting", params: {}, tone: "story" }, DEFAULT_SETTINGS.dice)).toBe("El mar te esperaba.");
  });

  it("a game's button label writes over the app's, and the others stay", () => {
    const named: GameTexts = { ...texts, words: { ...texts.words, ui: { ...texts.words.ui, options: { makeCamp: "Encender fuego" } } } };
    const own = localesOf(GENERIC_LOCALES, { defaultLang: "es", texts: { es: named } }).es;
    expect(own.ui.options.makeCamp).toBe("Encender fuego");
    expect(own.ui.options.breakCamp).toBe(t.ui.options.breakCamp);
  });

  it("a condition's line is the game's; without one, the app's, with the game's name", () => {
    const own: GameTexts = {
      ...texts,
      content: { ...texts.content, conditions: { burning: { name: "En llamas", description: "Arde.", gain: ({ target }) => `¡${target} prende fuego!` }, poisoned: { name: "Envenenado", description: "" } } },
    };
    const lang = localesOf(GENERIC_LOCALES, { defaultLang: "es", texts: { es: own } }).es;
    const line = (key: "battle.condition.gain" | "battle.condition.end", condition: string) =>
      formatMessage(lang, { key, params: { target: "Ada", condition, roll: 3, bonus: 1, dc: 12 }, tone: "bad" }, { ...DEFAULT_SETTINGS.dice, attack: false });
    expect(line("battle.condition.gain", "burning")).toBe("¡Ada prende fuego!");
    expect(line("battle.condition.gain", "poisoned")).toBe("¡Ada queda envenenado!");
    expect(line("battle.condition.end", "prone")).toBe("Ada se levanta.");
    expect(line("battle.condition.end", "dazed")).toBe("Ada ya no está dazed.");
  });

  it("the line of an enemy that calls others is the game's", () => {
    const raises: Message = {
      key: "boss.raises",
      params: { enemy: { ref: "enemy", id: "wight" }, skill: { ref: "spell", id: "raise_the_dead" }, enemies: [{ ref: "enemy", id: "skeleton" }] },
      tone: "error",
    };
    expect(formatMessage(LOCALES.en, raises, DEFAULT_SETTINGS.dice)).toBe("Wight raises the dead: Skeleton!");
    expect(formatMessage(LOCALES.es, raises, DEFAULT_SETTINGS.dice)).toBe("Tumulario levanta a los muertos: ¡Esqueleto!");
    // Old logs named it as a skill, before it became a spell.
    const old = { ...raises, params: { ...raises.params, skill: { ref: "skill" as const, id: "raise_the_dead" } } };
    expect(formatMessage(LOCALES.en, old, DEFAULT_SETTINGS.dice)).toBe("Wight raises the dead: Skeleton!");
  });

  it("a hit says the damage its target really took, and why", () => {
    const quiet = { ...DEFAULT_SETTINGS.dice, attack: false, damage: false };
    const ghoul = { ref: "enemy", id: "ghoul" } as const;
    const dark = { ref: "damageType", id: "dark" } as const;
    const hit = (extra: object): Message => ({ key: "battle.hit", params: { attacker: "Ada", target: ghoul, damage: 4, plus: 0, roll: 15, other: 0, advantage: 0, bonus: 4, ac: 12, dice: "1d8", diceRoll: 8, ...extra }, tone: "info" }) as Message;
    expect(formatMessage(LOCALES.en, hit({}), quiet)).toBe("Ada hits Ghoul for 4 damage.");
    expect(formatMessage(LOCALES.en, hit({ defense: "resists", damageType: dark }), quiet)).toBe("Ada hits Ghoul for 4 damage (resists dark).");
    expect(formatMessage(LOCALES.es, hit({ defense: "absorbs", damageType: dark, damage: 0, healed: 8 }), quiet)).toMatch(/: 0 de daño \(absorbe oscuro y recupera 8 PV\)\.$/);
  });
});

describe("a game in one language", () => {
  const offered = offeredLangs(GENERIC_LOCALES, SEA);

  it("offers only that one, and any other reads as it", () => {
    expect(offered).toEqual(["es"]);
    const locales = localesOf(GENERIC_LOCALES, SEA);
    expect(locales.en.ui.titles.title).toBe("Bienvenido al Mar");
    expect(locales.en.ui.titles.inventory).toBe("Inventario");
  });

  it("falls back to it from the browser's and the stored language", () => {
    expect(detectLang(["en-US", "fr"], offered, SEA.defaultLang)).toBe("es");
    expect(parseSettings(JSON.stringify({ lang: "en" }), offered).lang).toBeNull();
    expect(parseSettings(JSON.stringify({ lang: "es" }), offered).lang).toBe("es");
  });

  it("hides the language option", () => {
    const view = settingsView(LOCALES.es, { ...DEFAULT_SETTINGS, lang: "es", sound: true, volume: { sfx: 100, ui: 100, music: 60 }, reducedMotion: false }, offered);
    expect(view.options.map((o) => o.effect)).not.toContainEqual(expect.objectContaining({ change: expect.objectContaining({ key: "lang" }) }));
    expect(view.options[0]?.label).toBe("Velocidad: normal");
  });
});
