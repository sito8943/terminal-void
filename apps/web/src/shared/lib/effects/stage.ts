import { ELEMENT_COLORS } from "./constants";
import { shatter } from "./shatter";
import type { SceneEffect } from "./types";
import { enemyTag } from "./utils";

/** Plays what happened on the page. `screen`: everything, to shake it. `column`: the text, which glows. */
export function playScenes(screen: HTMLElement, column: HTMLElement, scenes: readonly SceneEffect[]): void {
  // Several blows at once are one bigger shake.
  const damage = scenes.reduce((sum, s) => sum + (s.kind === "hurt" ? s.damage : 0), 0);
  if (scenes.some((s) => s.kind === "hurt")) {
    shake(screen, Math.min(3 + damage / 3, 14));
    glow(column, "var(--color-bad)", 450);
  }
  for (const scene of scenes) {
    switch (scene.kind) {
      case "strike": {
        const picture = pictureOf(screen, scene.target);
        if (picture) flash(picture, scene.element ? ELEMENT_COLORS[scene.element] : "var(--color-fg)", scene.critical);
        if (scene.critical) shake(screen, 4);
        break;
      }
      case "dodge":
        pictureOf(screen, scene.target)?.animate(
          [{ transform: "none" }, { transform: "translateX(18px) skewX(-6deg)", offset: 0.35 }, { transform: "none" }],
          { duration: 320, easing: "ease-out" },
        );
        break;
      case "fall": {
        const picture = pictureOf(screen, scene.target);
        if (picture) shatter(picture);
        break;
      }
      case "glow":
        glow(column, `var(--color-${scene.color})`, 900);
        break;
      case "blackout":
        // The lights dim for a moment, never to black: the screen stays readable.
        screen.animate([{ filter: "none" }, { filter: "brightness(0.4)", offset: 0.3 }, { filter: "brightness(0.4)", offset: 0.6 }, { filter: "none" }], {
          duration: 1000,
        });
        break;
      case "powerOff":
        // Like an old monitor: a line, a dot, and back on where the hero wakes up.
        screen.animate(
          [
            { transform: "none", filter: "none" },
            { transform: "scale(1, 0.006)", filter: "brightness(4)", offset: 0.25 },
            { transform: "scale(0, 0.006)", filter: "brightness(6)", offset: 0.45 },
            { transform: "scale(0, 0.006)", filter: "brightness(6)", offset: 0.65 },
            { transform: "none", filter: "none" },
          ],
          { duration: 1100, easing: "ease-in-out" },
        );
        break;
      case "hurt":
        break; // all together, above
    }
  }
}

const pictureOf = (screen: HTMLElement, target: { id: string; number?: number }): HTMLImageElement | null =>
  screen.querySelector(`img[data-enemy="${enemyTag(target)}"]`);

function shake(element: HTMLElement, pixels: number): void {
  const steps = [0, -1, 0.9, -0.7, 0.5, -0.3, 0.1, 0];
  element.animate(
    steps.map((step, i) => ({ transform: `translate(${step * pixels}px, ${(i % 2 ? 0.4 : -0.4) * step * pixels}px)` })),
    { duration: 380 },
  );
}

function flash(picture: HTMLElement, color: string, strong: boolean): void {
  const bright = `brightness(${strong ? 4 : 2.4}) drop-shadow(0 0 ${strong ? 18 : 10}px ${color})`;
  picture.animate(
    [{ filter: "none", transform: "none" }, { filter: bright, transform: `translateX(${strong ? 10 : 5}px)`, offset: 0.2 }, { filter: "none", transform: "none" }],
    { duration: strong ? 480 : 300 },
  );
}

function glow(column: HTMLElement, color: string, duration: number): void {
  column.animate([{ boxShadow: `inset 0 0 0 0 ${color}` }, { boxShadow: `inset 0 0 70px 0 ${color}`, offset: 0.3 }, { boxShadow: `inset 0 0 0 0 ${color}` }], {
    duration,
  });
}
