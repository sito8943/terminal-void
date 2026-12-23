// Changes one value inside a JSON file and leaves the rest as its maker wrote it. The source has to be valid JSON.

const SPACE = /\s*/y;
const STRING = /"(?:[^"\\]|\\.)*"/y;
const WORD = /[^\s,\]}]+/y;

const after = (pattern, source, at) => {
  pattern.lastIndex = at;
  pattern.exec(source);
  return pattern.lastIndex;
};
const skip = (source, at) => after(SPACE, source, at);

/** Where a value starts and ends, and where the members of an object are. */
function scan(source, from) {
  const start = skip(source, from);
  const open = source[start];
  if (open === '"') return { start, end: after(STRING, source, start) };
  if (open !== "{" && open !== "[") return { start, end: after(WORD, source, start) };
  const members = [];
  let at = skip(source, start + 1);
  while (source[at] !== "}" && source[at] !== "]") {
    const keyStart = at;
    let key;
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
function write(value) {
  if (Array.isArray(value)) return `[${value.map(write).join(", ")}]`;
  if (typeof value !== "object" || value === null) return JSON.stringify(value);
  const members = Object.entries(value).map(([key, inner]) => `${JSON.stringify(key)}: ${write(inner)}`);
  return members.length > 0 ? `{ ${members.join(", ")} }` : "{}";
}

/** A list that had one item per line keeps it. */
function rewrite(source, { start, end, members }, value) {
  const first = members?.[0];
  const gap = first ? source.slice(start + 1, first.keyStart) : "";
  if (!Array.isArray(value) || value.length === 0 || !gap.includes("\n")) return write(value);
  const last = source.slice(members.at(-1).value.end, end - 1);
  return `[${value.map((item) => gap + write(item)).join(",")}${last}]`;
}

/** Of two members with the same key, JSON.parse keeps the last one. */
const memberAt = (node, key) => node.members.findLastIndex((member) => member.key === key);

function insert(source, node, key, value, next) {
  const text = `${JSON.stringify(key)}: ${write(value)}`;
  const following = next === undefined ? undefined : node.members[memberAt(node, next)];
  if (following) {
    const at = following.keyStart;
    return `${source.slice(0, at)}${text},${/\s*$/.exec(source.slice(node.start + 1, at))[0] || " "}${source.slice(at)}`;
  }
  const last = node.members.at(-1);
  if (!last) return `${source.slice(0, node.start)}{ ${text} }${source.slice(node.end)}`;
  const gap = /\s*$/.exec(source.slice(node.start + 1, last.keyStart))[0];
  return `${source.slice(0, last.value.end)},${gap}${text}${source.slice(last.value.end)}`;
}

function remove(source, node, index) {
  const { members } = node;
  if (members.length === 1) return `${source.slice(0, node.start)}{}${source.slice(node.end)}`;
  const [from, to] = index === 0 ? [members[0].keyStart, members[1].keyStart] : [members[index - 1].value.end, members[index].value.end];
  return source.slice(0, from) + source.slice(to);
}

/** The value at a place, `undefined` if there is none. */
export const valueAt = (json, path) => path.reduce((value, key) => (typeof value === "object" && value !== null && Object.hasOwn(value, key) ? value[key] : undefined), json);

/** The source with the value at `path` changed, added with what is missing on the way, or taken out (`undefined`). `next`: the key a new one goes before. */
export function setIn(source, path, value, next) {
  let node = scan(source, 0);
  for (const [i, key] of path.entries()) {
    if (!node.isObject) throw new Error(`${path.slice(0, i).join(".") || "The file"} is not a table`);
    const index = memberAt(node, key);
    const isLast = i === path.length - 1;
    if (index < 0) {
      if (value === undefined) return source;
      return insert(source, node, key, path.slice(i + 1).reduceRight((inner, name) => ({ [name]: inner }), value), isLast ? next : undefined);
    }
    if (isLast && value === undefined) return remove(source, node, index);
    node = node.members[index].value;
  }
  return source.slice(0, node.start) + rewrite(source, node, value) + source.slice(node.end);
}
