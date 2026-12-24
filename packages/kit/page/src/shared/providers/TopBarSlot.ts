import { createContext } from "react";

/** A place in the top bar that a page fills with its own buttons (a page's Save and Discard): `null` until it is drawn. */
export const TopBarSlot = createContext<HTMLElement | null>(null);
