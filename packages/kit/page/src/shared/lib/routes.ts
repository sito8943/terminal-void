import { WORDS } from "@/lang/words";
import type { ViewId } from "./types";

export interface OpenPlace {
  view: ViewId;
  item: string | undefined;
}

const HOME: ViewId = "map";
const MOVED = "studio:moved";

const isView = (name: string | undefined): name is ViewId => name !== undefined && Object.hasOwn(WORDS.views, name);

/** The address of a part of the studio, with something open in it: `/map/old_mill`. */
export const addressOf = (view: ViewId, item?: string): string => (item === undefined ? `/${view}` : `/${view}/${encodeURIComponent(item)}`);

/** An address nobody has is the first part. */
export function placeIn(path: string): OpenPlace {
  const [, view, item] = path.split("/");
  if (!isView(view)) return { view: HOME, item: undefined };
  try {
    return { view, item: item ? decodeURIComponent(item) : undefined };
  } catch {
    // Not written well: nothing has that id.
    return { view, item: undefined };
  }
}

/** Whether the maker agrees to leave. The desktop app's `window.confirm` answers later. */
export type LeaveAnswer = boolean | Promise<boolean>;

/** While set, leaving the place asks it first: false stays. */
let leaveGuard: (() => LeaveAnswer) | undefined;
/** Set while going back the maker already agreed to: the guard isn't asked twice. */
let agreed = false;

/** Runs `go` when nothing holds the maker here, or once they agree to leave. */
export function whenMayLeave(go: () => void): void {
  const answer = leaveGuard === undefined || leaveGuard();
  if (answer === true) go();
  else if (answer !== false) void answer.then((yes) => yes && go());
}

/** Asks `check` before leaving this place, also with the browser's back. Returns how to stop. */
export function guardLeaving(check: () => LeaveAnswer): () => void {
  const here = window.location.pathname;
  leaveGuard = check;
  // The browser has already gone back: the place comes back, and goes again only if the maker agrees.
  const back = () => {
    if (window.location.pathname === here) return;
    if (agreed) {
      agreed = false;
      return;
    }
    const answer = check();
    if (answer === true) return;
    push(here);
    if (answer === false) return;
    void answer.then((yes) => {
      if (!yes || window.location.pathname !== here) return;
      agreed = true;
      window.history.back();
    });
  };
  window.addEventListener("popstate", back);
  return () => {
    window.removeEventListener("popstate", back);
    if (leaveGuard === check) leaveGuard = undefined;
  };
}

/** Where this entry sits in the browser's history, and the furthest one this page opened. */
const indexNow = (): number => {
  const index = (window.history.state as { index?: unknown } | null)?.index;
  return typeof index === "number" ? index : 0;
};
let highest = 0;

/** Adds an entry after this one (the ones that could go forward are gone) and shows it. */
function push(address: string): void {
  const index = indexNow() + 1;
  highest = index;
  window.history.pushState({ index }, "", address);
  window.dispatchEvent(new Event(MOVED));
}

/** Opens another address without loading the page again. */
export function goTo(address: string): void {
  if (address === window.location.pathname) return;
  whenMayLeave(() => push(address));
}

/** Whether the browser has an entry before / after this one that this page opened. A reload forgets the ones after. */
export const canGoBack = (): boolean => indexNow() > 0;
export const canGoForward = (): boolean => indexNow() < highest;

/** The browser's back and forward: leaving a place that holds the maker still asks first (`guardLeaving`). */
export const goBack = (): void => {
  if (canGoBack()) window.history.back();
};
export const goForward = (): void => {
  if (canGoForward()) window.history.forward();
};

/** The address one level up: from a thing to its list; nothing from a part. */
/** Parts opened from inside another one, like a flow inside a flow: the map is what Explore shows. */
export const INSIDE: Partial<Record<ViewId, OpenPlace>> = { map: { view: "screens", item: "explore" } };

export function upFrom(path: string): string | undefined {
  const { view, item } = placeIn(path);
  const outside = INSIDE[view];
  if (item === undefined) return outside && addressOf(outside.view, outside.item);
  return addressOf(view);
}

/** The tab open in this place, after `#`: a reload opens it again. */
export function tabInAddress(): string | undefined {
  try {
    return decodeURIComponent(window.location.hash.slice(1)) || undefined;
  } catch {
    // Not written well: no tab has that name.
    return undefined;
  }
}

/** Writes the open tab after `#`, in this same entry of the history: changing tabs isn't a step back. */
export function setTabInAddress(tab: string): void {
  const address = `${window.location.pathname}#${encodeURIComponent(tab)}`;
  if (address !== `${window.location.pathname}${window.location.hash}`) window.history.replaceState(window.history.state, "", address);
}

export function onMoved(listener: () => void): () => void {
  const events = [MOVED, "popstate"];
  events.forEach((name) => window.addEventListener(name, listener));
  return () => events.forEach((name) => window.removeEventListener(name, listener));
}

/** Whether a key goes to what is being written. */
export const isWriting = (target: EventTarget | null): boolean => target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
