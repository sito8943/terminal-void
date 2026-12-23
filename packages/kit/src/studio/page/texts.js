// Every text of the game, each language next to the others. A text is saved when the maker leaves it.
import { make, problemNote } from "./dom.js";
import { groupName, groupsOf, LANG_NAMES, placeOf } from "./labels.js";
import { save } from "./saving.js";

/** What is written and not saved yet, by field, so drawing the page again doesn't lose it. `now`: the file's, if it changed meanwhile. */
const drafts = new Map();
export const hasDrafts = () => drafts.size > 0;

const keyOf = (lang, path) => JSON.stringify([lang, ...path]);

/** A list of lines is written one per line; empty ones are left out. */
export const toField = (value) => (Array.isArray(value) ? value.join("\n") : (value ?? ""));
export const fromField = (text, isList) => (isList ? text.split("\n").filter((line) => line.trim() !== "") : text.replace(/\s*\n\s*/g, " "));

const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const problemsOf = (problems, lang, path) => {
  const where = `texts.${lang}.${path.join(".")}`;
  return problems.filter((problem) => problem.where === where || problem.where.startsWith(`${where}.`));
};

/** Whether a row has any of the words the maker looks for. */
export const matches = ({ path, values }, search) => {
  const wanted = search.trim().toLowerCase();
  return [path.join("."), placeOf(path).label, ...Object.values(values).map(toField)].some((text) => text.toLowerCase().includes(wanted));
};

function field(row, lang, { problems, refresh, say, isDrawing }) {
  const { path, values, blanks } = row;
  const key = keyOf(lang, path);
  const isList = Object.values(values).some(Array.isArray);
  const { label, id } = placeOf(path);
  const draft = drafts.get(key);
  const text = draft?.text ?? toField(values[lang]);
  const input = make("textarea", {
    value: text,
    rows: isList ? Math.max(2, text.split("\n").length) : Math.max(1, Math.ceil(text.length / 60)),
    lang,
    spellcheck: true,
    placeholder: "Not written yet",
    "data-key": key,
    "aria-label": [id, label, LANG_NAMES[lang] ?? lang].filter(Boolean).join(", "),
  });

  const store = async () => {
    const kept = drafts.get(key);
    if (!kept || kept.now !== undefined || kept.saving) return;
    const value = fromField(kept.text, isList);
    // Nothing written where there was nothing, or the same as before.
    if (isSame(value, kept.was) || (kept.was === null && value.length === 0)) {
      drafts.delete(key);
      return;
    }
    kept.saving = true;
    const result = await save({ file: `texts/${lang}.json`, path, value, was: kept.was, label: [id, label].filter(Boolean).join(", ") });
    kept.saving = false;
    if (result.ok) {
      values[lang] = value;
      // Written on while it was being saved: that is a new change.
      if (isSame(fromField(kept.text, isList), value)) drafts.delete(key);
      else kept.was = value;
      say(`Saved in texts/${lang}.json`);
    } else {
      if (result.conflict) kept.now = result.now;
      say(result.error, true);
      refresh();
    }
  };
  input.addEventListener("input", () => {
    const kept = drafts.get(key);
    if (kept) kept.text = input.value;
    else drafts.set(key, { text: input.value, was: values[lang] });
  });
  // Drawing the page again also takes the cursor away, and the maker may be in the middle of a word.
  input.addEventListener("blur", () => isDrawing() || store());
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (!isList || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      store();
    }
  });

  const conflict =
    draft?.now === undefined
      ? null
      : make(
          "div",
          { className: "note warning" },
          make("p", {}, `This text also changed in the file. It now says: “${toField(draft.now)}”`),
          make("button", { type: "button", onclick: () => ((draft.was = draft.now), delete draft.now, store().then(refresh)) }, "Save mine"),
          make("button", { type: "button", onclick: () => ((values[lang] = draft.now), drafts.delete(key), refresh()) }, "Keep the file's"),
        );
  const hints = [blanks.length > 0 && `The game fills in: ${blanks.map((blank) => `{${blank}}`).join(", ")}`, isList && "One line of the game per line."].filter(Boolean).join(" ");
  return make("div", { className: "field" }, input, hints ? make("p", { className: "hint" }, hints) : null, conflict, ...problemsOf(problems, lang, path).map(problemNote));
}

function rowNode(row, langs, context) {
  return make("div", { className: "row" }, make("h4", {}, placeOf(row.path).label), make("div", { className: "langs" }, ...langs.map((lang) => field(row, lang, context))));
}

/** Rows of the same room, enemy… under its name. */
function things(rows, langs, context) {
  const byId = Map.groupBy(rows, ({ path }) => placeOf(path).id);
  return [...byId].flatMap(([id, own]) =>
    id === undefined ? own.map((row) => rowNode(row, langs, context)) : [make("section", { className: "thing" }, make("h3", {}, make("code", {}, id)), ...own.map((row) => rowNode(row, langs, context)))],
  );
}

/** `group`: the one in the address. `search`: with words in it, all groups are looked through. */
export function textsView({ editing: { texts, langs }, problems }, { group, search, onSearch, ...rest }) {
  if (langs.length === 0) return [make("p", {}, "The texts can't be read. The checker says which file is broken.")];
  const context = { problems, ...rest };
  const groups = groupsOf(texts);
  const shown = groups.includes(group) ? group : groups[0];
  const wrong = (name) => texts.filter(({ path }) => placeOf(path).group === name && langs.some((lang) => problemsOf(problems, lang, path).length > 0)).length;
  const tabs = make(
    "nav",
    { className: "groups", "aria-label": "Kinds of text" },
    ...groups.map((name) =>
      make("a", { href: `#texts/${name}`, "aria-current": !search && name === shown ? "true" : undefined }, groupName(name), wrong(name) ? make("span", { className: "count" }, `${wrong(name)}`) : null),
    ),
  );
  const box = make("input", { type: "search", value: search, placeholder: "Search all the texts", "aria-label": "Search all the texts", "data-key": "search" });
  box.addEventListener("input", () => onSearch(box.value));
  const heads = make("div", { className: "langs heads" }, ...langs.map((lang) => make("strong", {}, LANG_NAMES[lang] ?? lang)));

  const found = search.trim() ? groups.map((name) => [name, texts.filter((row) => placeOf(row.path).group === name && matches(row, search))]).filter(([, rows]) => rows.length > 0) : [[shown, texts.filter(({ path }) => placeOf(path).group === shown)]];
  return [
    box,
    tabs,
    heads,
    ...found.flatMap(([name, rows]) => [make("h2", {}, groupName(name)), ...things(rows, langs, context)]),
    found.length === 0 ? make("p", {}, "No text has that.") : null,
  ].filter(Boolean);
}
