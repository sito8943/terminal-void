import { isObj, obj } from "../data";
import { warning } from "../report";
import type { Problem } from "../types";
import { wantedTexts } from "./texts";

const isBlank = (value: unknown): boolean => value === undefined || (typeof value === "string" && value.trim() === "") || (Array.isArray(value) && value.length === 0);

/** Every text of a language as its file has it, by place. */
const leaves = (value: unknown, path: string): [string, unknown][] =>
  isObj(value) ? Object.entries(value).flatMap(([key, inner]) => leaves(inner, path === "" ? key : `${path}.${key}`)) : [[path, value]];

/**
 * What some language says and another one doesn't. `texts`: each language as its file has it, so an empty line can be told.
 * Names by gender are left out: a language says only the ones that change. So is what the game doesn't have: it is never shown.
 */
export function untranslated(data: unknown, texts: unknown): Problem[] {
  const wanted = new Set(wantedTexts(data).map((path) => path.join(".")));
  const langs = Object.entries(obj(texts)).map(([lang, words]) => ({ lang, said: new Map(leaves(words, "").filter(([, value]) => !isBlank(value))) }));
  const places = [...new Set(langs.flatMap(({ said }) => [...said.keys()]))].filter((place) => !place.startsWith("content.") || wanted.has(place));
  return langs.flatMap(({ lang, said }) =>
    places
      .filter((place) => !said.has(place))
      .map((place) => {
        const others = langs.filter((other) => other.said.has(place)).map((other) => other.lang);
        return warning(`texts.${lang}.${place}`, `It has no translation in "${lang}": it is only written in ${others.map((other) => `"${other}"`).join(", ")}.`);
      }),
  );
}
