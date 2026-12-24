import type { ReactNode } from "react";
import { SOUNDS } from "@/shared/lib/effects";
import { CHANNELS, STORAGE_PREFIX } from "./constants";
import { SoundTemplateProvider } from "./soundTemplate";

/** Game sounds. Whether they are on is remembered in this browser. */
export function SoundProvider({ children }: { children: ReactNode }) {
  return (
    <SoundTemplateProvider featureEnabled channels={CHANNELS} includeDefaultChannels={false} eventMap={SOUNDS} storageKeyPrefix={STORAGE_PREFIX}>
      {children}
    </SoundTemplateProvider>
  );
}
