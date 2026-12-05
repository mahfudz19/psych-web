import type { RefObject } from "react";

export const TOP_LAYER_ANIMATION_DURATION = 200;

export const TOP_LAYER_TRANSITION_CLASSES =
  "transition-[opacity,scale,transform] duration-200 opacity-0 scale-50 pointer-events-none";

export const TOP_LAYER_PANEL_CLASSES = `${TOP_LAYER_TRANSITION_CLASSES} [[data-state=open]>&]:opacity-100 [[data-state=open]>&]:scale-100`;

export function scheduleTopLayerOpen(
  innerEl: HTMLElement | null,
  rafRef: RefObject<number | null>,
  onReady: () => void,
) {
  if (rafRef.current !== null) {
    cancelAnimationFrame(rafRef.current);
  }
  if (innerEl) {
    // Flush initial hidden style (opacity-0 scale-50) at final position before starting transition
    void innerEl.offsetWidth;
  }
  rafRef.current = requestAnimationFrame(() => {
    rafRef.current = requestAnimationFrame(() => {
      onReady();
      rafRef.current = null;
    });
  });
}
