// Everything from the game goes in as text, never as HTML.
export const byId = (id) => document.getElementById(id);

/** `props` are properties of the element; `data-…` and `aria-…` ones, and `for`, are attributes. */
export function make(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (/^(data|aria)-|^for$/.test(name)) node.setAttribute(name, value);
    else node[name] = value;
  }
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}

export function picker(props, choices, chosen, onPick) {
  const node = make("select", props, ...choices.map(([value, text]) => make("option", { value, selected: value === chosen }, text)));
  node.addEventListener("change", () => onPick(node.value));
  return node;
}

export function tick(props, text, onTick) {
  const box = make("input", { type: "checkbox", ...props });
  box.addEventListener("change", () => onTick(box.checked));
  return make("label", { className: "tick" }, box, text);
}

export const problemNote = ({ level, message }) => make("p", { className: `note ${level}` }, make("strong", {}, level === "error" ? "Error: " : "Warning: "), message);

const SVG = "http://www.w3.org/2000/svg";
/** An icon of 16×16 squares: "#" is painted. */
export function drawing(rows) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", rows.flatMap((row, y) => [...String(row).matchAll(/#+/g)].map((run) => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`)).join(""));
  svg.append(path);
  return svg;
}
