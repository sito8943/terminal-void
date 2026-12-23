import { LANG_NAMES, LOCALES, type LangCode, type Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import { BATTLE_LOGS, DICE_CATEGORIES, nextOf, nextVolume, TEXT_SPEEDS, VOLUME_STEPS, type Preferences, type SettingChange, type TextSpeed, type VolumeChannel } from "../lib/settings";
import type { Effect, Option, ScreenView } from "./types";
import { backOption } from "./utils";

const set = (change: SettingChange): Effect => ({ kind: "setting", change });

/** Each option shows its value; picking it goes to the next one. */
export function settingsView(t: Locale, p: Preferences): ScreenView {
  const texts = t.ui.settings;
  const nextLang = nextOf(Object.keys(LOCALES) as LangCode[], p.lang);
  const shown = DICE_CATEGORIES.filter((c) => p.dice[c]).length;
  const volume = (channel: VolumeChannel, label: string): Option => ({
    label,
    effect: set({ key: "volume", channel, value: nextVolume(VOLUME_STEPS[channel], p.volume[channel]) }),
  });
  return {
    title: t.ui.titles.settings,
    tone: "info",
    lines: [],
    cursorKey: SCREENS.settings,
    options: [
      // In the other language: whoever needs this option may not read this one.
      { label: texts.language(LANG_NAMES[p.lang]), detail: LOCALES[nextLang].ui.settings.switchHere, effect: set({ key: "lang", value: nextLang }) },
      {
        label: texts.textSpeed(p.reducedMotion ? "instant" : p.textSpeed),
        ...(p.reducedMotion && { detail: texts.lessMotion }),
        effect: set({ key: "textSpeed", value: p.reducedMotion ? p.textSpeed : nextOf(Object.keys(TEXT_SPEEDS) as TextSpeed[], p.textSpeed) }),
      },
      { label: texts.dice(shown, DICE_CATEGORIES.length), echo: t.ui.titles.diceDetails, effect: { kind: "go", screen: SCREENS.diceDetails } },
      { label: texts.battleLog(p.battleLog), detail: texts.battleLogDetail, effect: set({ key: "battleLog", value: nextOf(BATTLE_LOGS, p.battleLog) }) },
      { label: texts.sound(p.sound), effect: set({ key: "sound", value: !p.sound }) },
      volume("sfx", texts.sfxVolume(p.volume.sfx)),
      volume("ui", texts.uiVolume(p.volume.ui)),
      {
        label: texts.effects(p.effects && !p.reducedMotion),
        ...(p.reducedMotion && { detail: texts.lessMotion }),
        effect: set({ key: "effects", value: p.reducedMotion ? p.effects : !p.effects }),
      },
      backOption(t, SCREENS.title),
    ],
  };
}
