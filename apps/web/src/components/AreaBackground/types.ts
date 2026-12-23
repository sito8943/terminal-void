export interface AreaBackgroundProps {
  area: string;
}

export interface AreaImage {
  src: string;
  /** Tailwind class: which part stays in view when a phone crops the sides. */
  focus: string;
}
