import type { Preferences, SettingChange } from "@/lib/settings";
import { prefersReducedMotion } from "@/lib/utils";
import { useLocale } from "@/providers/LocaleProvider";
import { useSettings } from "@/providers/SettingsProvider";
import { useSound, volumeOf } from "@/providers/SoundProvider";

/** What the settings screen shows and changes, wherever each part is kept. */
export function usePreferences(): { preferences: Preferences; isNew: boolean; change: (change: SettingChange) => void } {
  const { settings, isNew, update } = useSettings();
  const { lang } = useLocale();
  const { soundEnabled, setSoundEnabled, channels, setChannelVolume } = useSound();

  const change = (c: SettingChange) => {
    switch (c.key) {
      case "sound":
        return setSoundEnabled(c.value);
      case "volume":
        return setChannelVolume(c.channel, c.value);
      default:
        return update({ [c.key]: c.value });
    }
  };

  return {
    preferences: {
      ...settings,
      lang,
      sound: soundEnabled,
      volume: { sfx: volumeOf(channels, "sfx"), ui: volumeOf(channels, "ui") },
      reducedMotion: prefersReducedMotion(),
    },
    isNew,
    change,
  };
}
