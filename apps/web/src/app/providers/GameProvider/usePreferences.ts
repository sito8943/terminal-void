import type { Preferences, SettingChange } from "@/shared/lib/settings";
import { prefersReducedMotion } from "@/shared/lib/utils";
import { useLocale } from "@/shared/providers/LocaleProvider";
import { useSettings } from "@/shared/providers/SettingsProvider";
import { useSound, volumeOf } from "@/shared/providers/SoundProvider";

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
      volume: { sfx: volumeOf(channels, "sfx"), ui: volumeOf(channels, "ui"), music: volumeOf(channels, "music") },
      reducedMotion: prefersReducedMotion(),
    },
    isNew,
    change,
  };
}
