import { useToast } from "@sito/ui";
import type { BoxLook } from "@terminal-void/look";
import { useStudio } from "@/shared/hooks";
import { layoutEdit } from "@/features/screens/ScreenBuilder/utils";
import { WORDS } from "@/lang";
import { LOOK_FILE, type Menus } from "@/shared/lib";

/** What a maker can change of how the menus look. Each change is saved at once in look.json. */
export function useMenus(menus: Menus | null) {
  const { save, reload } = useStudio();
  const toast = useToast();
  const words = WORDS.menus;

  const change = async (path: string[], value: unknown, was: unknown, label: string) => {
    if (!menus) return;
    const result = await save({ edits: [{ file: LOOK_FILE, path, value, was }], label });
    if (result.ok) return;
    toast({ color: "error", message: result.conflict ? words.changed(result.error) : result.error });
    if (result.conflict) reload();
  };

  const setLayout = (key: "corner" | "button", value: unknown, label: string) => {
    const edit = layoutEdit(menus?.layout ?? null, key, value);
    if (edit) void change(edit.path, edit.value, edit.was, label);
  };

  /** Puts a screen in a list of screens or takes it out; the field goes when no screen is left. */
  const setListed = (field: "blackScreens" | "shadeMenuOnly", id: string, on: boolean, label: string) => {
    const list = (menus?.[field] ?? []).filter((one) => one !== id);
    const next = on ? [...list, id] : list;
    void change([field], next.length > 0 ? next : null, menus?.[field] ?? null, label);
  };

  return {
    /** How the corners' boxes or their buttons look; `null`: as the game has them. */
    setBox: (part: "corner" | "button", box: BoxLook | null, label: string) => setLayout(part, box, label),
    /** How the options that say nothing show. */
    usual: typeof menus?.options?.default === "string" ? menus.options.default : "text",
    setOption: (id: string, value: unknown, label: string) => void change(["options", id], value, menus?.options?.[id] ?? null, label),
    setCamp: (list: string[] | null, label: string) => void change(["campOnly"], list, menus?.campOnly ?? null, label),
    setHidden: (list: string[] | null, label: string) => void change(["hiddenOptions"], list, menus?.hiddenOptions ?? null, label),
    /** Whether a screen of the app shows no picture at all. */
    setBlack: (id: string, on: boolean) => setListed("blackScreens", id, on, words.blackScreen),
    /** Whether a screen of the app is shaded only behind its menu. */
    setShade: (id: string, on: boolean) => setListed("shadeMenuOnly", id, on, words.shadeMenuOnly),
    /** The song of a screen or group (`null`: none); the field goes when no screen has one. */
    /** The song of a whole screen: written on `keys`; every part in `parts` loses its own. `null` takes it away. */
    setPageSong: (keys: readonly string[], parts: readonly string[], id: string | null) => {
      const others = Object.fromEntries(Object.entries(menus?.songs ?? {}).filter(([key]) => !keys.includes(key) && !parts.includes(key)));
      const next = id === null ? others : { ...others, ...Object.fromEntries(keys.map((key) => [key, id])) };
      void change(["songs"], Object.keys(next).length > 0 ? next : null, menus?.songs ?? null, words.song);
    },
    /** Whether a new hero is asked the name last; the field goes when it is off. */
    setAutoSave: (on: boolean | null) => void change(["autoSave"], on, menus?.autoSave ?? null, words.autoSave),
  };
}

export type MenusActions = ReturnType<typeof useMenus>;
