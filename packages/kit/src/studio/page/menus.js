// How the menus of the game look: which options show an icon, which ones are only in camp, and auto-save.
import { drawing, make, picker, problemNote, tick } from "./dom.js";
import { OPTION_GROUPS } from "./labels.js";
import { save } from "./saving.js";

const FILE = "look.json";
const SHOWS = { text: "Text", both: "Icon and text", icon: "Only the icon" };

const isTable = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** An option as the file has it, in parts. */
export const partsOf = (value) => (isTable(value) ? value : value === undefined || value === null ? {} : { show: value });

/** The shortest way to write an option, `null` when it says nothing of its own. */
export function optionValue(parts) {
  const { show, ...rest } = Object.fromEntries(Object.entries(parts).filter(([, value]) => value !== undefined && value !== false));
  if (Object.keys(rest).length === 0) return show ?? null;
  return show === undefined ? rest : { show, ...rest };
}

/** In the order the game lists them; an empty list is not written. */
export function campList(list, id, on, order) {
  const chosen = order.filter((option) => (option === id ? on : list.includes(option)));
  return chosen.length > 0 ? chosen : null;
}

const problemsAt = (problems, where) => problems.filter((problem) => problem.where === where || problem.where.startsWith(`${where}.`) || problem.where.startsWith(`${where}[`));

export function menusView({ editing: { menus }, problems }, { refresh, say }) {
  if (!menus) return [make("p", {}, "look.json can't be read. The checker says what is wrong.")];
  const { icons, keepText, campOptions, colors } = menus;
  const options = isTable(menus.options) ? menus.options : {};
  const camp = Array.isArray(menus.campOnly) ? menus.campOnly : [];
  const usual = options.default ?? "text";

  /** `apply`: the same change here, so the page doesn't wait for the file to be read again. */
  const change = async (path, value, was, label, apply) => {
    const result = await save({ file: FILE, path, value, was, label });
    if (result.ok) apply();
    say(result.ok ? `Saved in ${FILE}` : result.conflict ? `${result.error}. This is what it says now: choose again.` : result.error, !result.ok);
    refresh(result.conflict);
  };
  const setOption = (id, value, label) =>
    change(["options", id], value, options[id] ?? null, label, () => {
      const next = { ...options, [id]: value };
      if (value === null) delete next[id];
      menus.options = next;
    });
  const setLook = (key, value, label) => change([key], value, menus[key], label, () => (menus[key] = value));

  const row = (id, name) => {
    const parts = partsOf(options[id]);
    const show = parts.show ?? usual;
    const set = (more) => setOption(id, optionValue({ ...parts, ...more }), name);
    const choices = Object.entries(SHOWS).filter(([way]) => way !== "icon" || !keepText.includes(id) || parts.show === "icon");
    const icon = Array.isArray(parts.icon) ? parts.icon : (icons[id] ?? []);
    const sample = make("span", { className: `sample ${show}`, title: name }, show === "text" ? null : drawing(icon), show === "icon" ? null : name);
    return make(
      "div",
      { className: "option" },
      make("div", { className: "stage" }, sample),
      make("strong", {}, name),
      picker({ "aria-label": `${name}: how it shows`, "data-key": `show-${id}` }, [["", `Like the rest (${SHOWS[usual] ?? usual})`], ...choices], parts.show ?? "", (way) => set({ show: way || undefined })),
      tick({ checked: parts.wide === true, disabled: show === "icon", "data-key": `wide-${id}` }, "Full width on a phone", (wide) => set({ wide })),
      campOptions.includes(id)
        ? tick({ checked: camp.includes(id), "data-key": `camp-${id}` }, "Only in camp", (on) => setLook("campOnly", campList(camp, id, on, campOptions), `${name}, only in camp`))
        : null,
      keepText.includes(id) ? make("p", { className: "hint" }, "Its text changes, so players need to read it: it can't be only an icon.") : null,
      ...problemsAt(problems, `options.${id}`).map(problemNote),
    );
  };

  const known = OPTION_GROUPS.flatMap(([, names]) => Object.keys(names));
  // One the engine adds later still shows.
  const others = Object.keys(icons).filter((id) => !known.includes(id));
  const groups = [...OPTION_GROUPS, ...(others.length > 0 ? [["Others", Object.fromEntries(others.map((id) => [id, id]))]] : [])];
  const node = make(
    "div",
    { className: "menus" },
    make("h2", {}, "For the whole game"),
    make(
      "label",
      { className: "setting" },
      "Options show",
      picker({ "data-key": "default" }, Object.entries(SHOWS).filter(([way]) => way !== "icon" || usual === "icon"), usual, (way) => setOption("default", way, "Options show")),
    ),
    make(
      "label",
      { className: "setting" },
      "Auto-save after each battle",
      picker(
        { "data-key": "autoSave" },
        [
          ["", "Off, and new players aren't asked"],
          ["true", "Ask new players, with “on” first"],
          ["false", "Ask new players, with “off” first"],
        ],
        menus.autoSave === null ? "" : String(menus.autoSave),
        (answer) => setLook("autoSave", answer === "" ? null : answer === "true", "Auto-save"),
      ),
    ),
    ...["options.default", "campOnly", "autoSave"].flatMap((where) => problemsAt(problems, where)).map(problemNote),
    ...groups.flatMap(([title, names]) => [make("h2", {}, title), ...Object.entries(names).filter(([id]) => Object.hasOwn(icons, id)).map(([id, name]) => row(id, name))]),
  );
  for (const token of ["bg", "accent"]) if (typeof colors[token] === "string") node.style.setProperty(`--game-${token}`, colors[token]);
  return [node];
}
