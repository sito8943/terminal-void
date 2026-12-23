import type { AreaKey } from "@terminal-void/engine";

export interface AreaBackgroundProps {
  area: AreaKey;
}

export interface AreaImage {
  src: string;
  /** Tailwind class: which part stays in view when a phone crops the sides. */
  focus: string;
}
