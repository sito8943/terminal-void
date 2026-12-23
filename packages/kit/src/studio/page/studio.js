// The studio's page: which part is open, and drawing it again when the game's files change.
import { byId, make } from "./dom.js";
import { menusView } from "./menus.js";
import { checkerView, countOf, dataView } from "./overview.js";
import { onHistory, undo } from "./saving.js";
import { hasDrafts, textsView } from "./texts.js";

const VIEWS = {
  texts: ["Texts", textsView],
  menus: ["Menus", menusView],
  data: ["Data", dataView],
  checker: ["Checker", checkerView],
};

let project = null;
let search = "";
let drawing = false;

const place = () => {
  const [view, group] = decodeURIComponent(location.hash.slice(1)).split("/");
  return { view: Object.hasOwn(VIEWS, view) ? view : "texts", group };
};

function say(text, isError = false) {
  byId("status").textContent = text;
  byId("status").className = isError ? "error" : "";
}

function draw() {
  if (!project) return;
  const { view, group } = place();
  const { problems } = project;
  document.title = `${project.name} · Studio`;
  byId("name").textContent = project.name;
  const count = countOf(problems, "error") + countOf(problems, "warning");
  byId("nav").replaceChildren(
    ...Object.entries(VIEWS).map(([id, [name]]) =>
      make("a", { href: `#${id}`, "aria-current": id === view ? "page" : undefined }, name, id === "checker" && count > 0 ? make("span", { className: "count" }, `${count}`) : null),
    ),
  );

  // The maker may be writing: the same field keeps the cursor.
  const active = document.activeElement;
  const key = active?.dataset?.key;
  const cursor = key && "selectionStart" in active ? [active.selectionStart, active.selectionEnd] : null;
  const scroll = window.scrollY;
  const onSearch = (words) => {
    search = words;
    draw();
  };
  const context = { group, search, onSearch, say, isDrawing: () => drawing, refresh: (again) => (again ? load() : draw()) };
  drawing = true;
  byId("main").replaceChildren(...VIEWS[view][1](project, context));
  drawing = false;
  if (key) {
    const field = [...byId("main").querySelectorAll("[data-key]")].find((node) => node.dataset.key === key);
    field?.focus({ preventScroll: true });
    if (cursor && field?.setSelectionRange) field.setSelectionRange(...cursor);
  }
  window.scrollTo(0, scroll);
}

// Only the last answer counts: an older one may come later.
let asked = 0;
async function load() {
  const mine = ++asked;
  try {
    const response = await fetch("api/project");
    const next = await response.json();
    if (!response.ok) throw new Error(next.error);
    if (mine !== asked) return;
    project = next;
    draw();
  } catch (error) {
    say(`Could not read the game: ${error.message}`, true);
  }
}

window.addEventListener("hashchange", () => {
  search = "";
  draw();
  window.scrollTo(0, 0);
});
window.addEventListener("beforeunload", (event) => {
  if (hasDrafts()) event.preventDefault();
});

onHistory((last) => {
  byId("undo").disabled = !last;
  byId("undo").title = last ? `Undo: ${last.label}` : "";
});
byId("undo").addEventListener("click", async () => {
  const result = await undo();
  if (result.ok) say(`Undone: ${result.undone?.label ?? ""}`);
  else say(`Could not undo: ${result.error}`, true);
  await load();
});

byId("open").addEventListener("click", async () => {
  // Opened before asking: a browser only allows it right after the click.
  const tab = window.open("about:blank", "_blank");
  try {
    const response = await fetch("api/play", { method: "POST" });
    const { url, error } = await response.json();
    if (!response.ok) throw new Error(error);
    if (tab) tab.location = url;
    else say(`The game is at ${url}`);
  } catch (error) {
    tab?.close();
    say(`Could not start the game: ${error.message}`, true);
  }
});

new EventSource("api/events").addEventListener("message", load);
await load();
