import { describe, expect, it } from "vitest";
import { type GameState } from "@terminal-void/engine";
import type { CampOption } from "@terminal-void/look";
import { createCharacter, createGame } from "@/shared/lib/engine";
import { LOCALES } from "@/lang";
import { menuView } from "./menuView";
import { matchCommand } from "@/shared/views/utils";

const icons = (...rest: [] | [readonly CampOption[]]) => menuView(LOCALES.en, at("edge_of_void"), ...rest).options.map((o) => o.icon);

const at = (room: string, classKey: string = "warrior", searched: string[] = []): GameState => ({
  ...createGame(), character: createCharacter("Ada", classKey), room, searched,
});

describe("menuView", () => {
  it("leaves out what the game keeps for the camp, and nothing if it says so", () => {
    expect(icons([])).toEqual(["walk", "camp", "map", "character", "inventory", "shop", "log", "help", "save", "mainMenu"]);
    expect(icons(["save", "log"])).toEqual(["walk", "camp", "map", "character", "inventory", "shop", "help", "mainMenu"]);
    expect(icons()).toEqual(["walk", "camp", "map", "shop", "help", "mainMenu"]);
  });

  it("a way with a direction says it, and can be typed by the direction or by its room", () => {
    const view = menuView(LOCALES.en, at("cache_shrine"), [], [], false, [], (to) => (to === "deep_net_gate" ? undefined : "left"));
    const [left, other] = view.options;
    expect(left).toMatchObject({ icon: "goLeft", label: expect.stringMatching(/^Left · /) });
    const place = left!.label.slice("Left · ".length);
    expect(matchCommand(view, "left")).toBe(left);
    expect(matchCommand(view, `walk to ${place}`)?.effect).toEqual(left!.effect);
    expect(other?.label).toMatch(/^(Walk to|Left · )/);
  });

  it("keeps what else a way with a direction is", () => {
    const view = menuView(LOCALES.es, at("cache_shrine"), [], [], false, [], () => "up");
    expect(view.options.filter((o) => o.icon === "goUp").map((o) => [o.label.split(" · ")[0], o.mark])).toEqual([["Subir", undefined], ["Subir", "leave"]]);
  });

  it("leaves out what the game hides", () => {
    const view = menuView(LOCALES.en, at("edge_of_void"), [], [], false, ["log"]);
    expect(view.options.map((o) => o.icon)).toEqual(["walk", "camp", "map", "character", "inventory", "shop", "help", "save", "mainMenu"]);
    expect(matchCommand(view, "log")).toBeUndefined();
  });

  it("offers the chest with this hero's chance and risk", () => {
    const view = menuView(LOCALES.en, at("heap_wastes"));
    expect(view.lines).toContain("There is a locked chest here.");
    expect(matchCommand(view, "force")).toMatchObject({
      detail: "75% chance. Gold or a potion; each failure costs up to 4 HP",
      effect: { kind: "action", action: { type: "tryFeature" } },
    });
  });

  it("or its lock is picked: the rogue is best at it", () => {
    const view = menuView(LOCALES.en, at("heap_wastes", "rogue"));
    expect(matchCommand(view, "pick")).toMatchObject({
      label: "Pick the lock (DEX)",
      detail: "75% chance. Gold or a potion; each failure costs up to 4 HP",
      effect: { kind: "action", action: { type: "tryFeature", check: "pick" } },
    });
    expect(matchCommand(view, "force")?.detail).toMatch(/^35% chance/);
    expect(matchCommand(menuView(LOCALES.es, at("heap_wastes", "rogue")), "abrir")?.label).toBe("Abrir la cerradura con ganzúa (DES)");
    expect(matchCommand(view, "force")?.label).toBe("Force the chest (STR)");
  });

  it("the inscription promises MP to the mage and XP to the rest", () => {
    expect(matchCommand(menuView(LOCALES.en, at("cache_shrine", "mage")), "decipher")?.detail).toBe("75% chance, one try. Gives MP");
    expect(matchCommand(menuView(LOCALES.es, at("cache_shrine")), "descifrar")?.detail).toBe("35% de éxito, un solo intento. Da XP");
  });

  it("warns about the boss behind the next door until it is defeated", () => {
    const door = at("core_dump");
    expect(menuView(LOCALES.en, door).lines.at(-1)).toMatch(/Something powerful waits/);
    const won = { ...door, character: { ...door.character!, defeatedEnemies: ["wight"] } };
    expect(menuView(LOCALES.en, won).lines.join()).not.toMatch(/Something powerful/);
  });

  it("tells the levels of another area before walking into it", () => {
    const exits = menuView(LOCALES.en, at("cache_shrine")).options.filter((o) => o.label.startsWith("Walk"));
    expect(exits.map((o) => o.detail)).toEqual([undefined, "Deep Net: levels 3–6"]);
  });

  it("each way out has its icon: a room, another area, or a boss until it is defeated", () => {
    const walkIcons = (game: ReturnType<typeof at>) => menuView(LOCALES.en, game).options.filter((o) => o.label.startsWith("Walk")).map((o) => o.icon);
    expect(walkIcons(at("cache_shrine"))).toEqual(["walk", "leave"]);
    const door = at("core_dump");
    expect(walkIcons(door)).toContain("boss");
    expect(walkIcons({ ...door, character: { ...door.character!, defeatedEnemies: ["wight"] } })).not.toContain("boss");
  });

  it("nothing once used up, or in other rooms", () => {
    expect(matchCommand(menuView(LOCALES.en, at("heap_wastes", "warrior", ["heap_wastes"])), "force")).toBeUndefined();
    const plain = menuView(LOCALES.en, at("prompt_plaza"));
    expect(plain.lines).toHaveLength(3);
    expect(plain.lines[2]).toMatch(/HP \d+\/\d+ .*Armor/);
    expect(matchCommand(plain, "force")).toBeUndefined();
  });

  it("one option per NPC in the room, with its name, and a typed command that finds it", () => {
    const withNpcs = { ...LOCALES.en, content: { ...LOCALES.en.content, npcs: { clerk: { name: "Mara" } } } };
    const view = menuView(withNpcs, at("edge_of_void"), [], ["clerk", "guard"]);
    expect(view.options.map((o) => o.label).slice(0, 3)).toEqual([expect.stringMatching(/^Walk to/), "Talk to Mara", "Talk to guard"]);
    expect(matchCommand(view, "talk to mara")).toMatchObject({ icon: "heroes", effect: { kind: "action", action: { type: "talk", npc: "clerk" } } });
    expect(menuView(LOCALES.es, at("edge_of_void"), [], ["clerk"]).options.some((o) => o.label === "Hablar con clerk")).toBe(true);
    expect(menuView(withNpcs, at("edge_of_void")).options.some((o) => o.label.startsWith("Talk"))).toBe(false);
  });

  it("offers sparring where the room has it, after who there is to talk to; typed 'spar' (en) or 'combate' (es) does it", () => {
    const game = at("edge_of_void");
    expect(menuView(LOCALES.en, game, [], [], false).options.map((o) => o.label)).not.toContain("Spar");
    const en = menuView(LOCALES.en, game, [], [], true);
    expect(en.options.map((o) => o.label).slice(0, 3)).toEqual([expect.stringMatching(/^Walk/), "Spar", "Make camp"]);
    expect(matchCommand(en, "spar")).toMatchObject({ icon: "spar", effect: { kind: "action", action: { type: "spar" } } });
    expect(matchCommand(menuView(LOCALES.es, game, [], [], true), "combate")).toMatchObject({ label: "Combate de práctica", effect: { action: { type: "spar" } } });
  });

  it("a standing offer puts its answer first; both can be typed", () => {
    const offered = { ...at("edge_of_void"), offer: { npc: "clerk", quest: "rats" } };
    const en = menuView(LOCALES.en, offered);
    expect(en.options.map((o) => o.label).slice(0, 3)).toEqual(["Accept", "Not now", expect.stringMatching(/^Walk/)]);
    expect(en.options.map((o) => o.icon).slice(0, 2)).toEqual(["accept", "decline"]);
    expect(matchCommand(en, "accept")?.effect).toEqual({ kind: "action", action: { type: "acceptQuest" } });
    expect(matchCommand(en, "decline")?.effect).toEqual({ kind: "action", action: { type: "declineQuest" } });
    expect(matchCommand(en, "not now")?.effect).toEqual({ kind: "action", action: { type: "declineQuest" } });
    const es = menuView(LOCALES.es, offered);
    expect(matchCommand(es, "aceptar")?.label).toBe("Aceptar");
    expect(matchCommand(es, "rechazar")?.effect).toEqual({ kind: "action", action: { type: "declineQuest" } });
    expect(menuView(LOCALES.en, at("edge_of_void")).options.map((o) => o.label)).not.toContain("Accept");
  });
});
