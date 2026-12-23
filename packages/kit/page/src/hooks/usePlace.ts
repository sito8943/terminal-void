import { useSyncExternalStore } from "react";
import { WORDS } from "../lang";
import type { ViewId } from "../lib";

const listen = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};

const isView = (name: string | undefined): name is ViewId => name !== undefined && Object.hasOwn(WORDS.views, name);

/** The address of a part of the studio, with something open in it: `#map/old_mill`. */
export const addressOf = (view: ViewId, item?: string): string => (item === undefined ? `#${view}` : `#${view}/${item}`);

/** The part of the studio in the address. */
export function usePlace(): { view: ViewId; item: string | undefined } {
  const [view, item] = useSyncExternalStore(listen, () => window.location.hash).slice(1).split("/");
  return { view: isView(view) ? view : "map", item };
}
