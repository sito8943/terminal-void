import { DICE_CATEGORIES } from "@terminal-void/web/dice";
import { LANG_NAMES, SETTINGS_TEXTS } from "@terminal-void/web/settings";
import { rowAt, type Menus, type Project } from "@/shared/lib";
import type { AppPanel } from "./types";

const KINDS_AT = ["words", "ui", "settings", "kinds"];
const SPEEDS = ["slow", "normal", "fast", "instant"] as const;

/**
 * The panel of the screens whose rows are the app's (its `features/settings/views`), as a new player would see them: the app's words,
 * the game's where it writes its own. None for the other screens.
 */
export function appPanelOf({ editing: { texts, lang, langs } }: Project, menus: Menus, step: string | undefined): AppPanel | undefined {
  const own = lang === "es" ? "es" : "en";
  const { titles, settings: words } = SETTINGS_TEXTS[own];
  const game = (path: readonly string[]): string | undefined => {
    const value = rowAt(texts, [...path]).values[lang ?? ""];
    return typeof value === "string" && value !== "" ? value : undefined;
  };

  if (step === "settings") {
    const offered = langs.filter((id): id is "en" | "es" => id === "en" || id === "es");
    const next = offered[(offered.indexOf(own) + 1) % offered.length] ?? own;
    const autoSave = menus.autoSave === true;
    return {
      title: titles.settings,
      lines: [],
      rows: [
        ...(offered.length > 1 ? [{ label: words.language(LANG_NAMES[own]), detail: SETTINGS_TEXTS[next].settings.switchHere }] : []),
        { label: words.textSpeed("normal") },
        { label: words.dice(DICE_CATEGORIES.length, DICE_CATEGORIES.length) },
        { label: words.battleLog("all"), detail: words.battleLogDetail },
        { label: words.autoSave(autoSave), detail: words.autoSaveDetail },
        { label: words.sound(true) },
        { label: words.sfxVolume(100) },
        { label: words.uiVolume(100) },
        // Only a game with songs has a volume for them.
        ...(Object.keys(menus.songs ?? {}).length > 0 ? [{ label: words.musicVolume(100) }] : []),
        { label: words.effects(true) },
        { label: words.tips(true) },
      ],
    };
  }
  if (step === "diceDetails") {
    return {
      title: titles.diceDetails,
      lines: [],
      rows: [
        { label: words.showAll },
        { label: words.hideAll },
        ...DICE_CATEGORIES.flatMap((kind) => {
          const path = [...KINDS_AT, kind];
          // The game's own name for a kind (some have none of the app's) is pressed to write it.
          const said = game(path);
          const name = said ?? (words.kinds as Readonly<Record<string, string | undefined>>)[kind];
          return name ? [{ label: words.diceKind(name, true), text: said === undefined ? undefined : path }] : [];
        }),
      ],
    };
  }
  if (step === "textSpeed") {
    const speed = words.speeds.normal;
    const at = ["words", "ui", "settings", "firstSpeed"];
    return {
      title: game([...at, "title"]) ?? "",
      lines: [(game([...at, "sample"]) ?? "").replace("{speed}", speed)].filter(Boolean),
      question: words.firstSpeed.hint,
      rows: SPEEDS.map((id) => ({ label: words.speeds[id] })),
    };
  }
  if (step === "autoSave") {
    const { title, story, hint, yes, no } = words.firstAutoSave;
    return { title, lines: [story], question: hint, rows: [{ label: yes }, { label: no }] };
  }
  return undefined;
}
