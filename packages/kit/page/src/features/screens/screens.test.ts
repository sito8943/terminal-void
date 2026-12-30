import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { OPTION_LABELS } from "@terminal-void/web/options";
import { describe, expect, it } from "vitest";
import { OPTION_GROUPS } from "@/lang";
import { FLOWS, SCREENS } from "./constants";
import { atOf, foundIn, missingOf, moveScreens, resetScreens, waysOf } from "./ScreensView/utils";
import { isOn, LABELS_AT, screenOf, screensFor, screensTo, withNameLast } from "./utils";

const GAMES = resolve(import.meta.dirname, "../../../../../../games");

/** The places of the `words` and `story` texts of a game, as paths. */
function placesIn(game: string, lang: string): string[][] {
  const texts = JSON.parse(readFileSync(resolve(GAMES, game, "texts", `${lang}.json`), "utf8")) as Record<string, unknown>;
  const out: string[][] = [];
  const walk = (value: unknown, path: string[]) => {
    if (typeof value === "object" && value !== null && !Array.isArray(value)) Object.entries(value).forEach(([key, inner]) => walk(inner, [...path, key]));
    else out.push(path);
  };
  walk({ words: texts.words, story: texts.story }, []);
  return out;
}

const isLabel = (path: string[]) => LABELS_AT.every((key, i) => path[i] === key);

it("each screen of the app has its background picture in exactly one screen of the map", () => {
  const source = readFileSync(resolve(import.meta.dirname, "../../../../../look/src/screens.ts"), "utf8");
  const ids = [...source.matchAll(/"(\w+)"/g)].map((m) => m[1]);
  expect(SCREENS.flatMap((s) => s.backgrounds).toSorted()).toEqual(ids.toSorted());
});

describe.each([
  ["terminal-void", "en"],
  ["terminal-void", "es"],
  ["drowned-bell", "en"],
])("the texts of %s (%s)", (game, lang) => {
  it("each one is on exactly one screen; a button's label, on each screen with that button", () => {
    const places = placesIn(game, lang);
    expect(places.length).toBeGreaterThan(30);
    const lost = places.filter((path) => {
      const on = SCREENS.filter((screen) => isOn(screen, path)).length;
      return isLabel(path) ? on === 0 : on !== 1;
    }).map((path) => path.join("."));
    expect(lost).toEqual([]);
  });
});

it("every button label of the app is on a screen, and only those", () => {
  const keys = Object.keys(OPTION_LABELS.en);
  const shown = new Set(SCREENS.flatMap(({ labels = [] }) => labels));
  expect(keys.filter((key) => !shown.has(key))).toEqual([]);
  expect([...shown].filter((key) => !keys.includes(key))).toEqual([]);
  expect(Object.keys(OPTION_LABELS.es).toSorted()).toEqual(keys.toSorted());
  const home = SCREENS.find(({ id }) => id === "home");
  expect(home && isOn(home, [...LABELS_AT, "settings"])).toBe(true);
  expect(home && isOn(home, [...LABELS_AT, "fight"])).toBe(false);
});

it("every option of the menus is on a screen", () => {
  const shown = new Set(SCREENS.flatMap(({ options }) => options));
  const options = OPTION_GROUPS.flatMap(([, names]) => Object.keys(names));
  expect(options.filter((id) => !shown.has(id))).toEqual([]);
});

it("screens lead to screens, with options they show, and two never share a place on the map", () => {
  const ids = new Set(SCREENS.map(({ id }) => id));
  expect(ids.size).toBe(SCREENS.length);
  for (const { id, goes, options, flow } of SCREENS) {
    expect(FLOWS).toContain(flow);
    for (const { to, by } of goes) {
      expect(ids.has(to), `${id} → ${to}`).toBe(true);
      if (by !== undefined) expect(options, `${id} by ${by}`).toContain(by);
    }
  }
  const places = SCREENS.map(({ at }) => at.join());
  expect(new Set(places).size).toBe(places.length);
});

it("a text is found by its place, and a place that ends in '.' takes what is under it", () => {
  expect(screenOf(["words", "ui", "titles", "title"])?.id).toBe("home");
  expect(screenOf(["story", "explore.nothing.7"])?.id).toBe("explore");
  expect(screenOf(["story", "boss.appears"])?.id).toBe("bossIntro");
  expect(screenOf(["content", "enemies", "slime", "name"])).toBeUndefined();
  expect(screensTo("battle").map(({ id }) => id)).toEqual(["encounter", "bossIntro"]);
});

const row = (path: string[], en: string, es: string) => ({ path, blanks: [], values: { en, es } });

it("a search finds screens by their name, then the texts of the screens, in any language", () => {
  const texts = [row(["words", "ui", "titles", "title"], "Welcome", "Bienvenido"), row(["story", "camp.made"], "The fire crackles", "El fuego cruje"), row(["content", "enemies", "wolf", "name"], "Camp wolf", "Lobo")];
  expect(foundIn(texts, "camp").map(({ screen, row: found }) => [screen, found?.path.join(".")])).toEqual([
    ["camp", undefined],
    ["camp", "story.camp.made"],
  ]);
  expect(foundIn(texts, "bienvenido").map(({ screen }) => screen)).toEqual(["home"]);
  expect(foundIn(texts, "  ")).toEqual([]);
});

it("the texts of things with no page of their own are on a screen", () => {
  expect(screenOf(["content", "titles", "wraith_slayer"])?.id).toBe("ending");
  expect(screenOf(["content", "genders", "female"])?.id).toBe("gender");
  expect(screenOf(["content", "byGender", "female", "classes", "mage"])?.id).toBe("gender");
  expect(screenOf(["content", "features", "chest", "option"])?.id).toBe("explore");
});

/** The way from Speed back to Home shows, with the screens where `places` puts them. */
const forward = (places: never) => waysOf(null, places, "simple", undefined).some(({ id }) => id === "speed home");

it("a moved screen is kept in columns and rows, next to those moved before, and all go back at once", () => {
  const home = SCREENS.find(({ id }) => id === "home");
  if (!home) throw new Error("no home screen");
  expect(atOf(home, null)).toEqual(home.at);
  const saved = { credits: [3, 0], gone: [9, 9], broken: "x" } as never;
  const edit = moveScreens(saved, "simple", [{ id: "home", position: { x: 520, y: 95 } }]);
  expect(edit).toMatchObject({ file: "studio.json", path: ["screens"], value: { credits: [3, 0], home: [2, 0.5] }, was: saved });
  expect(atOf(home, edit.value as never)).toEqual([2, 0.5]);
  expect(resetScreens(saved)).toMatchObject({ path: ["screens"], value: null, was: saved });
  // A way that went forward goes back once its screen is moved past the one it leads to: it shows only when one of them is open.
  expect(forward(null)).toBe(true);
  expect(forward({ speed: [5, 1] } as never)).toBe(false);
});

it("counts, by language, the texts of a screen nobody wrote yet that the checker asks for", () => {
  const texts = [row(["story", "camp.made"], "The fire crackles", ""), row(["story", "camp.rest"], "", ""), row(["story", "camp.free"], "", "")];
  const problems = [
    { level: "error" as const, where: "texts.es.story.camp.made", message: "missing" },
    { level: "error" as const, where: "texts.en.story.camp.rest", message: "missing" },
    { level: "error" as const, where: "texts.es.story.camp.rest", message: "missing" },
  ];
  const project = { problems, editing: { langs: ["en", "es"] } } as never;
  expect(missingOf(project, texts)).toEqual({ en: 1, es: 2 });
  expect(missingOf({ problems: [], editing: { langs: ["en", "es"] } } as never, texts)).toEqual({});
});

const goes = (screens: readonly { id: string; goes: readonly { to: string }[] }[], id: string) => screens.find((screen) => screen.id === id)?.goes.map(({ to }) => to);
const homeNew = (screens: typeof SCREENS) => screens.find(({ id }) => id === "home")?.goes.find(({ by }) => by === "newGame")?.to;
const column = (screens: typeof SCREENS, id: string) => screens.find((screen) => screen.id === id)?.at[0];

describe("the name asked last", () => {
  it("is the screens as they are when off", () => {
    expect(withNameLast(SCREENS, null)).toBe(SCREENS);
    expect(screensFor(false)).toBe(SCREENS);
    expect(homeNew(SCREENS)).toBe("name");
    expect(goes(SCREENS, "name")).toEqual(["race"]);
    expect(goes(SCREENS, "class")).toEqual(["explore"]);
  });

  it("goes Home, race, subrace, gender, class, name, Explore when on", () => {
    const last = withNameLast(SCREENS, true);
    expect(homeNew(last)).toBe("race");
    expect(goes(last, "class")).toEqual(["name"]);
    expect(goes(last, "name")).toEqual(["explore"]);
    expect(goes(last, "race")).toEqual(["subrace", "gender"]);
    expect(["race", "gender", "class", "name"].map((id) => column(last, id))).toEqual([3, 4, 5, 6]);
    expect(column(last, "subrace")).toBe(3);
    expect(screensFor(true)).toBe(screensFor(true));
    // Nothing else moves, and no two share a place.
    expect(last.filter(({ flow }) => flow !== "hero").map(({ at }) => at)).toEqual(SCREENS.filter(({ flow }) => flow !== "hero").map(({ at }) => at));
    const places = last.map(({ at }) => at.join());
    expect(new Set(places).size).toBe(places.length);
    expect(last.map(({ id }) => id)).toEqual(SCREENS.map(({ id }) => id));
  });
});
