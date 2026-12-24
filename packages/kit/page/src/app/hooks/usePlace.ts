import { useSyncExternalStore } from "react";
import { onMoved, placeIn, type OpenPlace } from "@/shared/lib/routes";

const pathNow = (): string => window.location.pathname;

/** The part of the studio in the address, and what is open in it. */
export const usePlace = (): OpenPlace => placeIn(useSyncExternalStore(onMoved, pathNow));
