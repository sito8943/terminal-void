import { useSyncExternalStore } from "react";
import { WORDS } from "../lang";
import type { ViewId } from "../lib";

const listen = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};

const isView = (name: string | undefined): name is ViewId => name !== undefined && Object.hasOwn(WORDS.views, name);

/** The part of the studio in the address: `#texts/rooms`. */
export function usePlace(): { view: ViewId; group: string | undefined } {
  const [view, group] = useSyncExternalStore(listen, () => window.location.hash).slice(1).split("/");
  return { view: isView(view) ? view : "texts", group };
}
