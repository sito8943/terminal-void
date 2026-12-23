/** Shown first, in this order. A table the engine adds later is shown after them without being named here. */
export const FIRST_TABLES = ["areas", "scenarios", "rooms", "enemies", "classes", "weapons", "spells", "skills", "items"];

/** Not content: the numbers of the rules get their own part. */
export const RULES_KEY = "rules";

const SCRIPTS = ["studio.js", "dom.js", "labels.js", "menus.js", "overview.js", "saving.js", "texts.js"];

/** Address → file in page/ and its type. */
export const PAGE_FILES = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/studio.css": ["studio.css", "text/css; charset=utf-8"],
  ...Object.fromEntries(SCRIPTS.map((file) => [`/${file}`, [file, "text/javascript; charset=utf-8"]])),
};
