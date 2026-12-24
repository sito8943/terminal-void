/** True on devices with a mouse/trackpad (not touch-only). */
export const hasFinePointer = (): boolean => window.matchMedia?.("(pointer: fine)").matches === true;
