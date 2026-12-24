import type { Editing } from "@/shared/lib/types";

const KEY = "terminal-void-studio:lang";

/** The language picked the last time, in any game. */
export function readLang(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch (error) {
    console.warn("The language kept could not be read.", error);
    return null;
  }
}

/** A browser that keeps nothing only forgets it when the page is closed. */
export function keepLang(lang: string): void {
  try {
    window.localStorage.setItem(KEY, lang);
  } catch (error) {
    console.warn("The language could not be kept.", error);
  }
}

/** The one the maker picked, if this game has it; else the one players start with. */
export const langOf = ({ langs, mainLang }: Pick<Editing, "langs" | "mainLang">, picked: string | null): string | null =>
  [picked, mainLang].find((lang) => lang !== null && langs.includes(lang)) ?? langs[0] ?? null;
