const COLUMNS = 18;
const DURATION_MS = 750;

/** Breaks a picture into falling blocks. The picture stays hidden: the enemy is gone. */
export function shatter(picture: HTMLImageElement): void {
  const parent = picture.parentElement;
  const { naturalWidth, naturalHeight, offsetWidth, offsetHeight } = picture;
  const scale = Math.min(offsetWidth / naturalWidth, offsetHeight / naturalHeight);
  picture.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: "forwards" });

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!parent || !context || !Number.isFinite(scale) || scale <= 0) return;

  // The same place where `object-contain object-bottom` draws it, with room around for the blocks to fly.
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  const room = width / 2;
  const density = window.devicePixelRatio || 1;
  canvas.width = (width + room * 2) * density;
  canvas.height = (height + room) * density;
  canvas.style.cssText = `position:absolute;pointer-events:none;width:${width + room * 2}px;height:${height + room}px;left:${
    picture.offsetLeft + (offsetWidth - width) / 2 - room
  }px;top:${picture.offsetTop + offsetHeight - height - room}px`;
  parent.append(canvas);
  context.scale(density, density);

  const size = width / COLUMNS;
  const source = size / scale;
  const blocks = Array.from({ length: COLUMNS * Math.ceil(height / size) }, (_, i) => {
    const column = i % COLUMNS;
    const row = Math.floor(i / COLUMNS);
    return { column, row, vx: (column / COLUMNS - 0.5 + (Math.random() - 0.5) * 0.6) * width, vy: -Math.random() * height * 0.5 };
  });

  const start = performance.now();
  const draw = (now: number) => {
    const t = Math.min((now - start) / DURATION_MS, 1);
    context.clearRect(0, 0, width + room * 2, height + room);
    context.globalAlpha = 1 - t * t;
    for (const { column, row, vx, vy } of blocks) {
      const x = room + column * size + vx * t;
      const y = room + row * size + vy * t + height * 0.9 * t * t;
      context.drawImage(picture, column * source, row * source, source, source, x, y, size, size);
    }
    if (t < 1 && canvas.isConnected) requestAnimationFrame(draw);
    else canvas.remove();
  };
  requestAnimationFrame(draw);
}
