import { useToast } from "@sito/ui";
import { useStudio } from "@/shared/hooks";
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

  return {
    /** How the options that say nothing show. */
    usual: typeof menus?.options?.default === "string" ? menus.options.default : "text",
    setOption: (id: string, value: unknown, label: string) => void change(["options", id], value, menus?.options?.[id] ?? null, label),
    setCamp: (list: string[] | null, label: string) => void change(["campOnly"], list, menus?.campOnly ?? null, label),
    /** Whether a screen of the app shows no picture at all; the field goes when no screen is left. */
    setBlack: (id: string, on: boolean) => {
      const list = (menus?.blackScreens ?? []).filter((one) => one !== id);
      const next = on ? [...list, id] : list;
      void change(["blackScreens"], next.length > 0 ? next : null, menus?.blackScreens ?? null, words.blackScreen);
    },
    /** Whether a new hero is asked the name last; the field goes when it is off. */
    setNameLast: (on: boolean) => void change(["nameLast"], on ? true : null, menus?.nameLast ?? null, words.nameLast),
    setAutoSave: (on: boolean | null) => void change(["autoSave"], on, menus?.autoSave ?? null, words.autoSave),
  };
}

export type MenusActions = ReturnType<typeof useMenus>;
