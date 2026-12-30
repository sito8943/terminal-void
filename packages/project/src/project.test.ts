// The engine's real games are read this way in apps/web/tooling/games.test.ts. Here, a tiny folder in memory.
import { describe, expect, it } from "vitest";
import { applyEdits } from "./edits";
import { readGameFiles, readStudio } from "./files";
import { memoryFolder } from "./folder";
import { readProject } from "./project";

const game = () =>
  memoryFolder({
    "look.json": '{ "id": "glass", "name": "Glass Hill", "defaultLang": "en", "favicon": "icon.svg" }',
    "data/items.json": '{ "rum": { "type": "potion" } }',
    "data/rooms.json": '{ "hall": { "exits": [] } }',
    "texts/en.json": '{ "content": { "items": { "rum": { "name": "Rum" } } } }',
    "pictures/items/rum.webp": "",
    "pictures/items/notes.txt": "",
    "pictures/items/old/rum.png": "",
    "public/icon.svg": "",
    "studio.json": '{ "map": { "hall": [0, 0] } }',
  });

const options = { id: "glass", external: false, icons: {}, studio: undefined, pictureUrl: (file: string) => `/${file}` };
const problemsOf = async (id: string, external: boolean) => (await readProject(game(), { ...options, id, external })).project.problems.map((problem) => problem.where);

describe("reading a game from its folder", () => {
  it("reads each file once, by table and by language", async () => {
    const files = await readGameFiles(game());
    expect(Object.keys(files.data)).toEqual(["items", "rooms"]);
    expect(Object.keys(files.texts)).toEqual(["en"]);
    expect(files.look).toMatchObject({ name: "Glass Hill" });
    expect(files.publicFiles).toEqual(["icon.svg"]);
    expect(files.broken).toEqual([]);
  });

  it("finds a picture by the name of its file, only pictures and not in inner folders", async () => {
    const { pictures } = await readGameFiles(game());
    expect(pictures.items).toEqual({ rum: "pictures/items/rum.webp" });
    expect(pictures.enemies).toEqual({});
  });

  it("names the broken files in order, and still reads the rest", async () => {
    const folder = game();
    folder.contents.set("data/rooms.json", "{,");
    folder.contents.set("data/items.json", "");
    folder.contents.set("texts/es.json", "[");
    const files = await readGameFiles(folder);
    expect(files.broken.map(({ file }) => file)).toEqual(["data/items.json", "data/rooms.json", "texts/es.json"]);
    expect(files.broken[0]?.message).toContain("data/items.json can't be read");
    expect(files.data).toEqual({});
    const { project } = await readProject(folder, options);
    expect(project.problems.slice(0, 3).map(({ where }) => where)).toEqual(["data/items.json", "data/rooms.json", "texts/es.json"]);
    // The look needs every text: without it, the game is named after its folder.
    expect(project.name).toBe("glass");
    folder.contents.delete("texts/es.json");
    expect((await readProject(folder, options)).project.name).toBe("Glass Hill");
  });

  it("says when there is no look.json, and names the game after its folder", async () => {
    const folder = game();
    folder.contents.delete("look.json");
    const { project } = await readProject(folder, options);
    expect(project.problems[0]).toMatchObject({ where: "look.json", message: expect.stringContaining("no such file") });
    expect(project.name).toBe("glass");
    expect(project.editing.menus).toBeNull();
  });

  it("gives the page the address of each picture", async () => {
    const { project, pictures } = await readProject(game(), options);
    expect(pictures.items).toEqual({ rum: "pictures/items/rum.webp" });
    expect(project.editing.pictures.items).toEqual({ rum: "/pictures/items/rum.webp" });
  });

  it("knows a game copied without its own id, unless it is a project of its own", async () => {
    expect(await problemsOf("copy", false)).toContain("look.id");
    expect(await problemsOf("copy", true)).not.toContain("look.id");
    expect(await problemsOf("glass", false)).not.toContain("look.id");
  });
});

describe("where the maker put the rooms and the screens", () => {
  it("is studio.json, or nothing in a new project", async () => {
    expect(await readStudio(game())).toEqual({ map: { hall: [0, 0] } });
    expect(await readStudio(memoryFolder())).toBeUndefined();
  });

  it("throws for a broken studio.json, so the caller can say so", async () => {
    await expect(readStudio(memoryFolder({ "studio.json": "{" }))).rejects.toThrow();
  });
});

it("never writes outside the game's folder", async () => {
  for (const file of ["../x.json", "/etc/x", "a/../../x", "a\\b", ""]) await expect(memoryFolder().write(file, "")).rejects.toThrow("not in the game's folder");
});

describe("the songs of a game", () => {
  it("finds them by the name of their file, and gives the page their addresses and which screen plays each", async () => {
    const folder = game();
    await folder.write("songs/theme.mp3", "");
    await folder.write("songs/notes.txt", "");
    await folder.write("songs/old/inn.mp3", "");
    expect((await readGameFiles(folder)).songs).toEqual({ theme: "songs/theme.mp3" });
    await applyEdits(folder, [{ file: "look.json", path: ["songs"], value: { title: "theme" }, was: null }]);
    const { project, songs } = await readProject(folder, options);
    expect(songs).toEqual({ theme: "songs/theme.mp3" });
    expect(project.editing.songs).toEqual({ theme: "/songs/theme.mp3" });
    expect(project.editing.menus?.songs).toEqual({ title: "theme" });
  });
});
