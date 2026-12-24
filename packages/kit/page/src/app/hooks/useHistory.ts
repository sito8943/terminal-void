import { useSyncExternalStore } from "react";
import { canGoBack, canGoForward, onMoved } from "@/shared/lib/routes";

/** Whether the browser has somewhere to go back to and forward to, from here. */
export function useHistory(): { canBack: boolean; canForward: boolean } {
  return { canBack: useSyncExternalStore(onMoved, canGoBack), canForward: useSyncExternalStore(onMoved, canGoForward) };
}
