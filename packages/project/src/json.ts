// Changes one value inside a JSON file and leaves the rest as its maker wrote it. The source has to be valid JSON.

import type { Member, Node, Path } from "./types";

const SPACE = /\s*/y;
const STRING = /"(?:[^"\\]|\\.)*"/y;
const WORD = /[^\s,\]}]+/y;

const after = (pattern: RegExp, source: string, at: number) => {
  pattern.lastIndex = at;
  pattern.exec(source);
  return pattern.lastIndex;
};
const skip = (source: string, at: number) => after(SPACE, source, at);

/** Where a value starts and ends, and where the members of an object are. */
function scan(source: string, from: number): Node {
  const start = skip(source, from);
  const open = source[start];
  if (open === '"') return { start, end: after(STRING, source, start), isObject: false, members: [] };
  if (open !== "{" && open !== "[") return { start, end: after(WORD, source, start), isObject: false, members: [] };
  const members: Member[] = [];
  let at = skip(source, start + 1);
  while (source[at] !== "}" && source[at] !== "]") {
    const keyStart = at;
    let key: string | undefined;
    if (open === "{") {
      const keyEnd = after(STRING, source, at);
      key = JSON.parse(source.slice(at, keyEnd));
      at = skip(source, keyEnd) + 1;
    }
    const value = scan(source, at);
    members.push({ key, keyStart, value });
    at = skip(source, value.end);
    if (source[at] === ",") at = skip(source, at + 1);
  }
  return { start, end: at + 1, isObject: open === "{", members };
}

/** On one line, like the starter's files. */
function write(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(write).join(", ")}]`;
  if (typeof value !== "object" || value === null) return JSON.stringify(value);
  const members = Object.entries(value).map(([key, inner]) => `${JSON.stringify(key)}: ${write(inner)}`);
  return members.length > 0 ? `{ ${members.join(", ")} }` : "{}";
}

/** A list that had one item per line keeps it. */
function rewrite(source: string, { start, end, members }: Node, value: unknown) {
  const first = members[0];
  const gap = first ? source.slice(start + 1, first.keyStart) : "";
  if (!Array.isArray(value) || value.length === 0 || !gap.includes("\n")) return write(value);
  const last = source.slice(members.at(-1)?.value.end, end - 1);
  return `[${value.map((item) => gap + write(item)).join(",")}${last}]`;
}

/** The white space a text ends with. */
const spaceEnd = (text: string) => /\s*$/.exec(text)?.[0] ?? "";

/** Of two members with the same key, JSON.parse keeps the last one. */
const memberAt = (node: Node, key: string) => node.members.findLastIndex((member) => member.key === key);

function insert(source: string, node: Node, key: string, value: unknown, next: string | undefined) {
  const text = `${JSON.stringify(key)}: ${write(value)}`;
  const following = next === undefined ? undefined : node.members[memberAt(node, next)];
  if (following) {
    const at = following.keyStart;
    return `${source.slice(0, at)}${text},${spaceEnd(source.slice(node.start + 1, at)) || " "}${source.slice(at)}`;
  }
  const last = node.members.at(-1);
  if (!last) return `${source.slice(0, node.start)}{ ${text} }${source.slice(node.end)}`;
  const gap = spaceEnd(source.slice(node.start + 1, last.keyStart));
  return `${source.slice(0, last.value.end)},${gap}${text}${source.slice(last.value.end)}`;
}

function remove(source: string, node: Node, index: number) {
  const { members } = node;
  if (members.length === 1) return `${source.slice(0, node.start)}{}${source.slice(node.end)}`;
  const [from, to] = index === 0 ? [members[0]?.keyStart, members[1]?.keyStart] : [members[index - 1]?.value.end, members[index]?.value.end];
  return source.slice(0, from) + source.slice(to);
}

/** The value at a place, `undefined` if there is none. */
// The own members of anything that is an object, a list too.
export const valueAt = (json: unknown, path: Path): unknown =>
  path.reduce<unknown>((value, key) => (typeof value === "object" && value !== null && Object.hasOwn(value, key) ? (value as Record<string, unknown>)[key] : undefined), json);

/** The same JSON value: what JSON.parse gives can be compared this way. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}

export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The source with the value at `path` changed, added with what is missing on the way, or taken out (`undefined`). `next`: the key a new one goes before. */
export function setIn(source: string, path: Path, value: unknown, next?: string): string {
  let node = scan(source, 0);
  for (const [i, key] of path.entries()) {
    if (!node.isObject) throw new Error(`${path.slice(0, i).join(".") || "The file"} is not a table`);
    const index = memberAt(node, key);
    const member = node.members[index];
    const isLast = i === path.length - 1;
    if (!member) {
      if (value === undefined) return source;
      return insert(source, node, key, path.slice(i + 1).reduceRight((inner, name) => ({ [name]: inner }), value), isLast ? next : undefined);
    }
    if (isLast && value === undefined) return remove(source, node, index);
    node = member.value;
  }
  return source.slice(0, node.start) + rewrite(source, node, value) + source.slice(node.end);
}
