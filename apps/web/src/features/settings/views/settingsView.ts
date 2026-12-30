import { LANG_NAMES, LANGS, LOCALES, type LangCode, type Locale } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import { BATTLE_LOGS, DICE_CATEGORIES, HAS_SONGS, nextOf, nextVolume, TEXT_SPEEDS, VOLUME_STEPS, type Preferences, type SettingChange, type TextSpeed, type VolumeChannel } from "@/shared/lib/settings";
import type { Effect, Option, ScreenView } from "@/shared/views/types";
import { backOption } from "@/shared/views/utils";

const set = (change: SettingChange): Effect => ({ kind: "setting", change });

/** Each option shows its value; picking it goes to the next one. `langs`: the ones the game offers. */
export function settingsView(t: Locale, p: Preferences, langs: readonly LangCode[] = LANGS): ScreenView {
  const texts = t.ui.settings;
  const nextLang = nextOf(langs, p.lang);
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
      ...(langs.length > 1
        ? [{ label: texts.language(LANG_NAMES[p.lang]), detail: LOCALES[nextLang].ui.settings.switchHere, effect: set({ key: "lang", value: nextLang }) }]
        : []),
      {
        label: texts.textSpeed(p.reducedMotion ? "instant" : p.textSpeed),
        ...(p.reducedMotion && { detail: texts.lessMotion }),
        effect: set({ key: "textSpeed", value: p.reducedMotion ? p.textSpeed : nextOf(Object.keys(TEXT_SPEEDS) as TextSpeed[], p.textSpeed) }),
      },
      { label: texts.dice(shown, DICE_CATEGORIES.length), echo: t.ui.titles.diceDetails, effect: { kind: "go", screen: SCREENS.diceDetails } },
      { label: texts.battleLog(p.battleLog), detail: texts.battleLogDetail, effect: set({ key: "battleLog", value: nextOf(BATTLE_LOGS, p.battleLog) }) },
      { label: texts.autoSave(p.autoSave), detail: texts.autoSaveDetail, effect: set({ key: "autoSave", value: !p.autoSave }) },
      { label: texts.sound(p.sound), effect: set({ key: "sound", value: !p.sound }) },
      volume("sfx", texts.sfxVolume(p.volume.sfx)),
      volume("ui", texts.uiVolume(p.volume.ui)),
      ...(HAS_SONGS ? [volume("music", texts.musicVolume(p.volume.music))] : []),
      {
        label: texts.effects(p.effects && !p.reducedMotion),
        ...(p.reducedMotion && { detail: texts.lessMotion }),
        effect: set({ key: "effects", value: p.reducedMotion ? p.effects : !p.effects }),
      },
      { label: texts.tips(p.tips), effect: set({ key: "tips", value: !p.tips }) },
      backOption(t, SCREENS.title),
    ],
  };
}
