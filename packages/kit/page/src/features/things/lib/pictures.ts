import type { PictureKind } from "@/shared/lib";

/** What the file picker offers: the kinds of picture a game can have. */
export const PICTURE_ACCEPT = ".webp,.png,.svg,.jpg,.jpeg,.gif,.avif,image/webp,image/png,image/svg+xml,image/jpeg,image/gif,image/avif";

/** An option's icon: a drawing, or a picture that may be see-through. */
export const ICON_ACCEPT = ".svg,.png,.webp,image/svg+xml,image/png,image/webp";

/** The longest side, in pixels, a picture of each kind needs: the game never shows it bigger. */
export const PICTURE_MAX: Readonly<Record<PictureKind, number>> = {
  areas: 1344,
  scenarios: 1344,
  screens: 1344,
  // Shown small: this is plenty for any screen.
  icons: 128,
  enemies: 512,
  npcs: 320,
  // Quests have no pictures: this is only so that every table has a size.
  quests: 320,
  races: 320,
  classes: 320,
  genders: 256,
  items: 256,
  skills: 256,
  spells: 256,
  stats: 256,
  checks: 256,
  damageTypes: 256,
  enemyTypes: 256,
  conditions: 256,
};

/** How good the webp is, from 0 to 1. */
const QUALITY = 0.85;

/** Drawings keep their lines at any size, and a gif may move: they stay as they are. */
const KEEP = /\.(svg|gif)$/i;

/** Its size once it fits in `max` by `max`, never made bigger. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** `rat.webp` of `rat.PNG`. */
export const asWebp = (name: string): string => `${name.replace(/\.[^./]+$/, "")}.webp`;

/** The picture made as small as the game shows it, as a webp; the file itself when that is not smaller, or when the browser can't. */
export async function shrinkPicture(file: File, kind: PictureKind): Promise<File> {
  if (KEEP.test(file.name)) return file;
  try {
    const image = await createImageBitmap(file);
    const { width, height } = fitWithin(image.width, image.height, PICTURE_MAX[kind]);
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);
    image.close();
    const blob = await canvas.convertToBlob({ type: "image/webp", quality: QUALITY });
    // A browser without webp gives a png back.
    if (blob.type !== "image/webp" || blob.size >= file.size) return file;
    return new File([blob], asWebp(file.name), { type: "image/webp" });
  } catch {
    return file;
  }
}
