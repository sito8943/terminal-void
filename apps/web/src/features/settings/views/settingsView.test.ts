import { describe, expect, it } from "vitest";
import { LOCALES } from "@/lang";
import { allDice, DEFAULT_SETTINGS, TEXT_SPEEDS, type Preferences, type SettingChange, type TextSpeed } from "@/shared/lib/settings";
import { createGame } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import { autoSaveView } from "./autoSaveView";
import { diceDetailsView } from "./diceDetailsView";
import { logView } from "@/features/history";
import { textSpeedView } from "./textSpeedView";
import { settingsView } from "./settingsView";
import type { ScreenView } from "@/shared/views/types";
import { matchCommand } from "@/shared/views/utils";

const lines = (log: ReturnType<typeof started | typeof fled>[], fights: "all" | "last") =>
  logView(LOCALES.en, { ...createGame(), log }, base.dice, fights).lines;

const started = (enemy: string) => ({ key: "log.started", params: { hero: "Ada", enemy }, tone: "info" }) as const;

const fled = (enemy: string) => ({ key: "log.fled", params: { hero: "Ada", enemy }, tone: "info" }) as const;

const base: Preferences = { ...DEFAULT_SETTINGS, lang: "en", sound: true, volume: { sfx: 100, ui: 100, music: 60 }, reducedMotion: false };
const view = (p: Partial<Preferences> = {}) => settingsView(LOCALES.en, { ...base, ...p });
const labels = (v: ScreenView) => v.options.map((o) => o.label);

/** The change made by typing `command`. */
const change = (v: ScreenView, command: string): SettingChange | null => {
  const effect = matchCommand(v, command)?.effect;
  return effect?.kind === "setting" ? effect.change : null;
};

describe("settingsView", () => {
  it("shows the value of each setting", () => {
    expect(labels(view({ textSpeed: "fast", effects: false, volume: { sfx: 60, ui: 0, music: 60 }, dice: { ...base.dice, attack: false } }))).toEqual([
      "Language: English", "Text speed: fast", "Dice details: 8 of 9", "Battle log: all", "Auto-save: on", "Sound: on",
      "Effects volume: 60%", "Typing and menus: off", "Screen effects: off", "Tips: on", "Back",
    ]);
  });

  it("picking one goes to its next value", () => {
    expect(change(view(), "language")).toEqual({ key: "lang", value: "es" });
    expect(change(view({ textSpeed: "instant" }), "text")).toEqual({ key: "textSpeed", value: "slow" });
    expect(change(view(), "battle log")).toEqual({ key: "battleLog", value: "last" });
    expect(change(view({ battleLog: "last" }), "battle log")).toEqual({ key: "battleLog", value: "all" });
    expect(change(view(), "auto")).toEqual({ key: "autoSave", value: false });
    expect(change(view(), "sound")).toEqual({ key: "sound", value: false });
    expect(change(view(), "effects")).toEqual({ key: "volume", channel: "sfx", value: 20 });
    expect(change(view(), "typing")).toEqual({ key: "volume", channel: "ui", value: 0 });
    expect(change(view(), "screen")).toEqual({ key: "effects", value: false });
  });

  it("offers the other language in that language", () => {
    expect(view().options[0]?.detail).toBe("Cambiar a español");
  });

  it("the device's reduced motion wins, and keeps what the player chose", () => {
    const v = view({ reducedMotion: true, textSpeed: "slow" });
    expect(labels(v)).toEqual(expect.arrayContaining(["Text speed: instant", "Screen effects: off"]));
    expect(change(v, "text")).toEqual({ key: "textSpeed", value: "slow" });
    expect(change(v, "screen")).toEqual({ key: "effects", value: true });
  });
});

it("labels fit in one line on a narrow phone, or their value would be cut off", () => {
  const speeds = Object.keys(TEXT_SPEEDS) as TextSpeed[];
  for (const t of Object.values(LOCALES)) {
    const numbered = (v: ScreenView) => labels(v).map((label, i) => `[${i + 1}] ${label}`);
    const all = [true, false].flatMap((on) => [
      ...speeds.flatMap((textSpeed) => numbered(settingsView(t, { ...base, textSpeed, sound: on, effects: on, autoSave: on, dice: allDice(on) }))),
      ...numbered(settingsView(t, { ...base, battleLog: "last", volume: { sfx: 20, ui: 0, music: 60 }, dice: { ...allDice(on), attack: !on } })),
      ...numbered(diceDetailsView(t, allDice(on))),
    ]);
    expect(all.filter((label) => label.length > 26)).toEqual([]);
  }
});

describe("diceDetailsView", () => {
  it("shows and hides all of them, or one", () => {
    const v = diceDetailsView(LOCALES.en, base.dice);
    expect(change(v, "hide all")).toEqual({ key: "dice", value: allDice(false) });
    expect(change(v, "damage")).toEqual({ key: "dice", value: { ...base.dice, damage: false } });
    expect(labels(diceDetailsView(LOCALES.en, { ...base.dice, damage: false }))).toContain("Damage: hidden");
  });
});

describe("logView", () => {
  it("shows every fight kept, or only the last one", () => {
    const log = [started("Orc"), fled("Orc"), started("Wolf"), fled("Wolf")];
    expect(lines(log, "all")).toHaveLength(4);
    expect(lines(log, "last")).toEqual(lines(log.slice(2), "all"));
  });

  it("shows what is left when the start of the last fight is no longer kept, and says when it is empty", () => {
    expect(lines([fled("Orc")], "last")).toHaveLength(1);
    expect(lines([], "last")).toEqual(["The log is empty."]);
  });
});

it("first time: highlighting a speed previews it, and picking it saves it and goes on to the title", () => {
  const v = textSpeedView(LOCALES.en, "fast");
  expect(labels(v)).toEqual(["Slow", "Normal", "Fast", "Instant"]);
  expect(v.lines[0]).toContain("(Fast)");
  expect(v.options[v.startAt ?? 0]?.label).toBe("Fast");
  expect(v.options[0]?.preview).toEqual({ lines: [expect.stringContaining("(Slow)")], speed: "slow" });
  expect(matchCommand(v, "slow")?.effect).toEqual({ kind: "setting", change: { key: "textSpeed", value: "slow" }, next: SCREENS.autoSave });
  expect(textSpeedView(LOCALES.en, "fast", false).options[0]?.effect).toMatchObject({ next: SCREENS.title });
});

it("then asks about auto-save, on unless they say no", () => {
  const v = autoSaveView(LOCALES.en, base.autoSave);
  expect(v.options[v.startAt ?? 0]?.label).toBe("Yes");
  expect(matchCommand(v, "no")?.effect).toEqual({ kind: "setting", change: { key: "autoSave", value: false }, next: SCREENS.title });
});
