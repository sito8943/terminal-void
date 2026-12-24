// The web app, as the play window loads it (vite.config.ts). Typed here: the web app checks its own files.
declare module "virtual:web-app" {
  export function mountGame(element: HTMLElement): unknown;
}
