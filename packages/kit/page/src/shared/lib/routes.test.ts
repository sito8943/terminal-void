import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { addressOf, canGoBack, canGoForward, goBack, goForward, goTo, guardLeaving, placeIn, upFrom } from "./routes";

it("each part of the studio, and what is open in it, has its address", () => {
  expect(addressOf("enemies")).toBe("/enemies");
  expect(addressOf("map", "old_mill")).toBe("/map/old_mill");
  expect(placeIn(addressOf("items", "50% / off"))).toEqual({ view: "items", item: "50% / off" });
  expect(placeIn("/screens/")).toEqual({ view: "screens", item: undefined });
});

it("an address nobody has opens the first part", () => {
  for (const path of ["/", "/nothing/here", "/constructor"]) expect(placeIn(path)).toEqual({ view: "map", item: undefined });
  expect(placeIn("/map/%")).toEqual({ view: "map", item: undefined });
});

it("from a thing it goes up to its list, and from a part nowhere", () => {
  expect(upFrom("/enemies/slime")).toBe("/enemies");
  expect(upFrom("/map/old_mill")).toBe("/map");
  expect(upFrom("/enemies")).toBeUndefined();
  // The map is inside Explore; an address nobody has is the map.
  expect(upFrom("/map")).toBe("/screens/explore");
  expect(upFrom("/nothing/here")).toBe("/screens/explore");
});

/** A browser's history, as little as the studio asks of it. */
function fakeBrowser() {
  const entries: { state: unknown; path: string }[] = [{ state: null, path: "/map" }];
  let at = 0;
  const listeners = new Map<string, Set<() => void>>();
  const fire = (name: string) => listeners.get(name)?.forEach((listener) => listener());
  const window = {
    location: {
      get pathname() {
        return entries[at].path;
      },
    },
    history: {
      get state() {
        return entries[at].state;
      },
      pushState: (state: unknown, _: string, path: string) => {
        entries.splice(at + 1, entries.length, { state, path });
        at += 1;
      },
      back: () => {
        at -= 1;
        fire("popstate");
      },
      forward: () => {
        at += 1;
        fire("popstate");
      },
    },
    addEventListener: (name: string, listener: () => void) => listeners.set(name, (listeners.get(name) ?? new Set()).add(listener)),
    removeEventListener: (name: string, listener: () => void) => listeners.get(name)?.delete(listener),
    dispatchEvent: (event: Event) => fire(event.type),
  };
  return window;
}

beforeEach(() => {
  vi.stubGlobal("window", fakeBrowser());
});
afterEach(() => vi.unstubAllGlobals());

it("the history knows if there is a place before and after this one", () => {
  expect([canGoBack(), canGoForward()]).toEqual([false, false]);
  goTo("/enemies");
  goTo("/enemies/slime");
  expect([canGoBack(), canGoForward()]).toEqual([true, false]);
  goBack();
  goBack();
  expect([window.location.pathname, canGoBack(), canGoForward()]).toEqual(["/map", false, true]);
  goBack();
  expect(window.location.pathname).toBe("/map");
  goForward();
  expect([window.location.pathname, canGoBack(), canGoForward()]).toEqual(["/enemies", true, true]);
});

it("a new place drops those that were ahead", () => {
  goTo("/enemies");
  goTo("/items");
  goBack();
  goTo("/races");
  expect(canGoForward()).toBe(false);
  expect(canGoBack()).toBe(true);
});

it("the back of the browser asks the guard, and stays where it was if it says no", () => {
  goTo("/enemies");
  const stop = guardLeaving(() => false);
  goBack();
  expect(window.location.pathname).toBe("/enemies");
  stop();
  goBack();
  expect(window.location.pathname).toBe("/map");
});

it("an answer that comes later (the desktop app's confirm) waits for it", async () => {
  goTo("/enemies");
  let answer = Promise.resolve(false);
  const stop = guardLeaving(() => answer);
  goTo("/items");
  await answer;
  expect(window.location.pathname).toBe("/enemies");
  answer = Promise.resolve(true);
  goTo("/items");
  await answer;
  expect(window.location.pathname).toBe("/items");
  stop();
});

it("the back of the browser waits for a later answer, and goes only on yes", async () => {
  goTo("/enemies");
  let answer = Promise.resolve(false);
  const stop = guardLeaving(() => answer);
  goBack();
  await answer;
  expect(window.location.pathname).toBe("/enemies");
  answer = Promise.resolve(true);
  goBack();
  await answer;
  await Promise.resolve();
  expect(window.location.pathname).toBe("/map");
  stop();
});
