import { WORDS } from "../lang/words";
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

/** Opens another address without loading the page again. */
export function goTo(address: string): void {
  if (address === window.location.pathname) return;
  window.history.pushState(null, "", address);
  window.dispatchEvent(new Event(MOVED));
}

export function onMoved(listener: () => void): () => void {
  const events = [MOVED, "popstate"];
  events.forEach((name) => window.addEventListener(name, listener));
  return () => events.forEach((name) => window.removeEventListener(name, listener));
}
