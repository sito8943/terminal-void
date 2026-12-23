// Draws the snapshot of the game. Everything from the game goes in as text, never as HTML.
const byId = (id) => document.getElementById(id);

const element = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text ?? "", ...props });

const table = (headers, rows) => {
  const head = document.createElement("tr");
  head.append(...headers.map((header) => element("th", header, { scope: "col" })));
  const body = rows.map((cells) => {
    const row = document.createElement("tr");
    row.append(...cells.map((cell) => element("td", cell)));
    return row;
  });
  const node = document.createElement("table");
  node.append(head, ...body);
  const wrap = element("div", "", { className: "scroll" });
  wrap.append(node);
  return wrap;
};

const section = (id, title, ...content) => {
  const node = element("section", "", { id });
  node.append(element("h2", title), ...content);
  return node;
};

function problemList(problems) {
  if (problems.length === 0) return element("p", "No mistakes found.");
  const list = document.createElement("ul");
  list.append(
    ...problems.map(({ level, where, message }) => {
      const item = element("li", "", { className: level });
      item.append(element("strong", `${level} `), element("code", where), ` ${message}`);
      return item;
    }),
  );
  return list;
}

function draw({ name, tables, settings, rules, problems }) {
  document.title = `${name} · Studio`;
  byId("name").textContent = name;
  const count = (level) => problems.filter((problem) => problem.level === level).length;
  const sections = [
    section("problems", `Checker: ${count("error")} errors, ${count("warning")} warnings`, problemList(problems)),
    ...tables.map(({ name: title, columns, rows }) =>
      section(title, `${title} (${rows.length})`, table(["id", "name", ...columns], rows.map((row) => [row.id, row.name, ...row.cells]))),
    ),
    ...(settings.length ? [section("settings", "settings", table(["name", "value"], settings))] : []),
    ...(rules.length ? [section("rules", "rules", table(["name", "value"], rules))] : []),
  ];
  byId("main").replaceChildren(...sections);
  byId("nav").replaceChildren(...sections.map((node) => element("a", node.id, { href: `#${node.id}` })));
}

async function load() {
  try {
    const response = await fetch("api/project");
    const project = await response.json();
    if (!response.ok) throw new Error(project.error);
    draw(project);
    byId("status").textContent = "";
  } catch (error) {
    byId("status").textContent = `Could not read the game: ${error.message}`;
  }
}

byId("open").addEventListener("click", async () => {
  // Opened before asking: a browser only allows it right after the click.
  const tab = window.open("about:blank", "_blank");
  try {
    const response = await fetch("api/play", { method: "POST" });
    const { url, error } = await response.json();
    if (!response.ok) throw new Error(error);
    if (tab) tab.location = url;
    else byId("status").textContent = `The game is at ${url}`;
  } catch (error) {
    tab?.close();
    byId("status").textContent = `Could not start the game: ${error.message}`;
  }
});

new EventSource("api/events").addEventListener("message", load);
await load();
