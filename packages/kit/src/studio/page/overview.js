// What the studio only shows: the checker's report and everything in data/.
import { make } from "./dom.js";

const table = (headers, rows) =>
  make(
    "div",
    { className: "scroll" },
    make(
      "table",
      {},
      make("tr", {}, ...headers.map((header) => make("th", { scope: "col" }, header))),
      ...rows.map((cells) => make("tr", {}, ...cells.map((cell) => make("td", {}, cell)))),
    ),
  );

export const countOf = (problems, level) => problems.filter((problem) => problem.level === level).length;

export function checkerView({ problems }) {
  return [
    make("h2", {}, `${countOf(problems, "error")} errors, ${countOf(problems, "warning")} warnings`),
    problems.length === 0
      ? make("p", {}, "No mistakes found.")
      : make("ul", {}, ...problems.map(({ level, where, message }) => make("li", { className: level }, make("strong", {}, `${level} `), make("code", {}, where), ` ${message}`))),
  ];
}

export function dataView({ tables, settings, rules }) {
  const section = (title, ...content) => make("section", {}, make("h2", {}, title), ...content);
  return [
    make("p", { className: "hint" }, "To change these, edit the files in data/. This page follows them."),
    ...tables.map(({ name, columns, rows }) => section(`${name} (${rows.length})`, table(["id", "name", ...columns], rows.map((row) => [row.id, row.name, ...row.cells])))),
    ...(settings.length ? [section("settings", table(["name", "value"], settings))] : []),
    ...(rules.length ? [section("rules", table(["name", "value"], rules))] : []),
  ];
}
