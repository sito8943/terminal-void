import { useEffect, useState, type RefObject } from "react";
import { DRAG_SLACK } from "./constants";
import type { Point, Size, View } from "./types";
import { clampView, zoomAt } from "./utils";

/** Safari's and WKWebView's pinch of a trackpad, which isn't in the DOM's types. */
interface GestureEvent extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

const FIT: View = { zoom: 1, x: 0, y: 0 };

/**
 * Zoom and pan of what stands in a place: Ctrl or ⌘ with the wheel and pinches zoom around the pointer; once it is bigger than its place,
 * the wheel, one finger, the middle button and Space with a drag move it.
 */
export function useZoom(ref: RefObject<HTMLElement | null>, base: Size) {
  const [view, setView] = useState(FIT);
  const { width, height } = base;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const size = () => ({ width: element.clientWidth, height: element.clientHeight });
    const content = { width, height };
    const pointOf = ({ clientX, clientY }: { clientX: number; clientY: number }): Point => {
      const box = element.getBoundingClientRect();
      return { x: clientX - box.left - box.width / 2, y: clientY - box.top - box.height / 2 };
    };
    const zoomBy = (factor: number, point: Point) => setView((now) => zoomAt(now, now.zoom * factor, point, content, size()));
    const panBy = (x: number, y: number) => setView((now) => clampView({ ...now, x: now.x + x, y: now.y + y }, content, size()));
    // Read from the page: the listeners outlive the renders.
    const isBigger = () => element.dataset.bigger === "true";

    const wheel = (event: WheelEvent) => {
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        zoomBy(Math.exp(-Math.max(-30, Math.min(30, event.deltaY * unit)) / 100), pointOf(event));
      } else if (isBigger()) {
        event.preventDefault();
        panBy(-event.deltaX * unit, -event.deltaY * unit);
      }
    };

    const fingers = new Map<number, Point>();
    let drag: { id: number; from: Point; hasMoved: boolean } | undefined;
    let wasDragged = false;
    let isSpace = false;
    let isOver = false;
    const down = (event: PointerEvent) => {
      wasDragged = false;
      const point = pointOf(event);
      if (event.pointerType === "touch") fingers.set(event.pointerId, point);
      const isPan = event.button === 1 || (event.button === 0 && isSpace) || (event.pointerType === "touch" && isBigger());
      if (!isPan) return;
      // A finger may still be a tap: only the others are a drag from the start.
      if (event.pointerType !== "touch") {
        event.preventDefault();
        element.setPointerCapture(event.pointerId);
        wasDragged = true;
      }
      drag = { id: event.pointerId, from: point, hasMoved: false };
    };
    const move = (event: PointerEvent) => {
      const point = pointOf(event);
      const last = fingers.get(event.pointerId);
      if (last && fingers.size === 2) {
        const [other] = [...fingers].filter(([id]) => id !== event.pointerId).map(([, at]) => at);
        fingers.set(event.pointerId, point);
        if (!other) return;
        const apart = Math.hypot(last.x - other.x, last.y - other.y);
        wasDragged = true;
        if (apart > 0) zoomBy(Math.hypot(point.x - other.x, point.y - other.y) / apart, { x: (point.x + other.x) / 2, y: (point.y + other.y) / 2 });
        panBy((point.x - last.x) / 2, (point.y - last.y) / 2);
        return;
      }
      if (drag?.id !== event.pointerId) return;
      const x = point.x - drag.from.x;
      const y = point.y - drag.from.y;
      if (!drag.hasMoved && Math.hypot(x, y) < DRAG_SLACK) return;
      wasDragged = true;
      drag = { id: drag.id, from: point, hasMoved: true };
      panBy(x, y);
    };
    const up = (event: PointerEvent) => {
      fingers.delete(event.pointerId);
      if (drag?.id === event.pointerId) drag = undefined;
    };
    // The end of a drag is not a press of what is under it.
    const click = (event: MouseEvent) => {
      if (!wasDragged || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
      wasDragged = false;
    };

    const key = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      const isDown = event.type === "keydown";
      const writes = event.target instanceof HTMLElement && event.target.closest("input, textarea, select");
      // Only over the preview, so Space keeps pressing buttons everywhere else.
      // Nor when it presses a button reached with the keyboard.
      const presses = event.target instanceof HTMLElement && event.target.matches("button:focus-visible");
      if (writes || (isDown && (!isOver || presses))) return;
      if (isDown || isSpace) event.preventDefault();
      isSpace = isDown;
      element.classList.toggle("layout-stage--grab", isSpace);
    };
    const enter = () => (isOver = true);
    const leave = () => (isOver = false);

    let pinchedFrom: number | undefined;
    const gesture = (event: Event) => {
      event.preventDefault();
      // On a touch screen the two fingers already say it.
      if (fingers.size > 0) return;
      const { scale, clientX, clientY } = event as GestureEvent;
      const point = pointOf({ clientX, clientY });
      const isStart = event.type === "gesturestart";
      setView((now) => {
        if (isStart || pinchedFrom === undefined) pinchedFrom = now.zoom;
        return zoomAt(now, pinchedFrom * scale, point, content, size());
      });
    };

    // A part reached with the keyboard is brought into sight.
    const focus = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLElement) || !target.matches(":focus-visible") || !isBigger() || !target.closest(".layout-frame")) return;
      const part = target.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      if (part.left >= box.left && part.right <= box.right && part.top >= box.top && part.bottom <= box.bottom) return;
      panBy(box.left + box.width / 2 - (part.left + part.width / 2), box.top + box.height / 2 - (part.top + part.height / 2));
    };

    element.addEventListener("wheel", wheel, { passive: false });
    element.addEventListener("pointerdown", down, true);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);
    element.addEventListener("click", click, true);
    element.addEventListener("pointerenter", enter);
    element.addEventListener("pointerleave", leave);
    element.addEventListener("focusin", focus);
    element.addEventListener("gesturestart", gesture);
    element.addEventListener("gesturechange", gesture);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      element.removeEventListener("wheel", wheel);
      element.removeEventListener("pointerdown", down, true);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
      element.removeEventListener("click", click, true);
      element.removeEventListener("pointerenter", enter);
      element.removeEventListener("pointerleave", leave);
      element.removeEventListener("focusin", focus);
      element.removeEventListener("gesturestart", gesture);
      element.removeEventListener("gesturechange", gesture);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [ref, width, height]);

  /** Zooms from the middle of the place, for the buttons. */
  const zoomTo = (zoom: (now: number) => number) => {
    const element = ref.current;
    if (element) setView((now) => zoomAt(now, zoom(now.zoom), { x: 0, y: 0 }, base, { width: element.clientWidth, height: element.clientHeight }));
  };
  return { view, zoomTo, fit: () => setView(FIT) };
}
