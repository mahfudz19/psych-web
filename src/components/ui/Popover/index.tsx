import { useRef, useEffect, type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import {
  TOP_LAYER_ANIMATION_DURATION,
  TOP_LAYER_PANEL_CLASSES,
  scheduleTopLayerOpen,
} from "../../utility/topLayerAnimation";

export type AnchorPosition =
  | "top"
  | "top-start"
  | "top-end"
  | "bottom"
  | "bottom-start"
  | "bottom-end"
  | "left"
  | "left-start"
  | "left-end"
  | "right"
  | "right-start"
  | "right-end";

export interface PopoverProps {
  trigger: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  anchor?: AnchorPosition;
  gap?: number;
  followWidthAnchor?: boolean;
  onlyShowUpOrDown?: boolean;
  onlyShowCenterBody?: boolean;
  showBackDropColor?: boolean;
  interaction?: "click" | "focus";
  classNames?: {
    trigger?: string;
    popover?: string;
  };
}

export const getTransformOrigin = (anchor: AnchorPosition) => {
  switch (anchor) {
    case "top":
      return "bottom center";
    case "top-start":
      return "bottom left";
    case "top-end":
      return "bottom right";
    case "bottom":
      return "top center";
    case "bottom-start":
      return "top left";
    case "bottom-end":
      return "top right";
    case "left":
      return "center right";
    case "left-start":
      return "top right";
    case "left-end":
      return "bottom right";
    case "right":
      return "center left";
    case "right-start":
      return "top left";
    case "right-end":
      return "bottom left";
    default:
      return "bottom center";
  }
};

const calculatePosition = (
  anchor: AnchorPosition,
  anchorRect: DOMRect,
  popoverWidth: number,
  popoverHeight: number,
  gap = 8,
  onlyShowUpOrDown?: boolean,
  onlyShowCenterBody?: boolean,
) => {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let top: number | undefined;
  let left = 0;
  let bottom: number | undefined;
  let maxHeight: number | undefined;
  let transformOrigin: string | undefined = getTransformOrigin(anchor);

  if (onlyShowCenterBody) {
    let l = (viewportWidth - popoverWidth) / 2;
    let t = (viewportHeight - popoverHeight) / 2;

    if (l < 10) l = 10;
    else if (l + popoverWidth > viewportWidth)
      l = viewportWidth - popoverWidth - 10;

    if (t < 10) t = 10;
    else if (t + popoverHeight > viewportHeight)
      t = viewportHeight - popoverHeight - 10;

    return { top: t, left: l, transformOrigin: "center center" };
  }

  if (onlyShowUpOrDown) {
    const spaceBelow = viewportHeight - anchorRect.bottom;
    const spaceAbove = anchorRect.top;

    if (spaceBelow >= popoverHeight || spaceBelow >= spaceAbove) {
      top = anchorRect.bottom + gap;
      transformOrigin = getTransformOrigin("bottom");
      if (popoverHeight > spaceBelow) maxHeight = spaceBelow - gap;
    } else {
      transformOrigin = getTransformOrigin("top");
      top = anchorRect.top - popoverHeight - gap;
      if (popoverHeight > spaceAbove) maxHeight = spaceAbove - gap;
    }

    left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;

    if (left < 10) left = 10;
    else if (left + popoverWidth > viewportWidth - 10)
      left = viewportWidth - popoverWidth - 10;

    return { top, left, maxHeight, transformOrigin, bottom };
  }

  switch (anchor) {
    case "top":
      top = anchorRect.top - popoverHeight - gap;
      left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
      break;
    case "top-start":
      top = anchorRect.top - popoverHeight - gap;
      left = anchorRect.left;
      break;
    case "top-end":
      top = anchorRect.top - popoverHeight - gap;
      left = anchorRect.right - popoverWidth;
      break;
    case "bottom":
      top = anchorRect.bottom + gap;
      left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
      break;
    case "bottom-start":
      top = anchorRect.bottom + gap;
      left = anchorRect.left;
      break;
    case "bottom-end":
      top = anchorRect.bottom + gap;
      left = anchorRect.right - popoverWidth;
      break;
    case "left":
      top = anchorRect.top + anchorRect.height / 2 - popoverHeight / 2;
      left = anchorRect.left - popoverWidth - gap;
      break;
    case "left-start":
      top = anchorRect.top;
      left = anchorRect.left - popoverWidth - gap;
      break;
    case "left-end":
      top = anchorRect.bottom - popoverHeight;
      left = anchorRect.left - popoverWidth - gap;
      break;
    case "right":
      top = anchorRect.top + anchorRect.height / 2 - popoverHeight / 2;
      left = anchorRect.right + gap;
      break;
    case "right-start":
      top = anchorRect.top;
      left = anchorRect.right + gap;
      break;
    case "right-end":
      top = anchorRect.bottom - popoverHeight;
      left = anchorRect.right + gap;
      break;
    default:
      top = anchorRect.bottom + gap;
      left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
  }

  if (left < 10) left = 10;
  else if (left + popoverWidth > viewportWidth - 10)
    left = viewportWidth - popoverWidth - 10;

  if (top < 10) top = 10;
  else if (top + popoverHeight > viewportHeight - 10)
    top = viewportHeight - popoverHeight - 10;

  return { top, left, maxHeight, transformOrigin, bottom };
};

export default function Popover({
  trigger,
  children,
  anchor = "bottom",
  gap = 8,
  followWidthAnchor = false,
  onlyShowUpOrDown = false,
  onlyShowCenterBody = false,
  showBackDropColor = false,
  interaction = "click",
  classNames,
}: PopoverProps) {
  const isOpenRef = useRef(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const openRafRef = useRef<number | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewportAbortRef = useRef<AbortController | null>(null);

  const updatePosition = () => {
    const triggerEl = triggerRef.current;
    const dialogEl = dialogRef.current;
    const innerEl = innerRef.current;
    if (!triggerEl || !dialogEl || !innerEl) return;

    if (followWidthAnchor) {
      dialogEl.style.width = `${triggerEl.offsetWidth}px`;
    }

    const anchorRect = triggerEl.getBoundingClientRect();
    const popoverWidth = innerEl.offsetWidth;
    const popoverHeight = innerEl.offsetHeight;

    const pos = calculatePosition(
      anchor,
      anchorRect,
      popoverWidth,
      popoverHeight,
      gap,
      onlyShowUpOrDown,
      onlyShowCenterBody,
    );

    // Posisi top/left diterapkan di level dialog
    dialogEl.style.inset = "auto";
    dialogEl.style.margin = "0";
    dialogEl.style.left = `${pos.left}px`;
    dialogEl.style.top = typeof pos.top === "number" ? `${pos.top}px` : "auto";
    dialogEl.style.bottom =
      typeof pos.bottom === "number" ? `${pos.bottom}px` : "auto";
    dialogEl.style.maxHeight =
      typeof pos.maxHeight === "number" ? `${pos.maxHeight}px` : "none";
    if (pos.transformOrigin)
      innerEl.style.transformOrigin = pos.transformOrigin;
  };

  const openPopover = () => {
    const triggerEl = triggerRef.current;
    const dialog = dialogRef.current;
    const inner = innerRef.current;
    if (!triggerEl || !triggerEl.isConnected || !dialog || !inner) return;

    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }

    isOpenRef.current = true;
    if (!dialog.open) dialog.showModal();
    updatePosition();
    scheduleTopLayerOpen(inner, openRafRef, () => {
      if (dialog.open) dialog.setAttribute("data-state", "open");
    });

    if (!viewportAbortRef.current) {
      const controller = new AbortController();
      viewportAbortRef.current = controller;
      window.addEventListener("scroll", updatePosition, {
        capture: true,
        signal: controller.signal,
      });
      window.addEventListener("resize", updatePosition, {
        signal: controller.signal,
      });
    }
  };

  const closePopover = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (openRafRef.current !== null) {
      cancelAnimationFrame(openRafRef.current);
      openRafRef.current = null;
    }

    dialog.removeAttribute("data-state");

    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(
      () => {
        if (dialog.open) dialog.close();
        isOpenRef.current = false;
        viewportAbortRef.current?.abort();
        viewportAbortRef.current = null;
        closeTimeoutRef.current = null;
      },
      showBackDropColor ? 300 : TOP_LAYER_ANIMATION_DURATION,
    );
  };

  const togglePopover = () => {
    if (isOpenRef.current && !closeTimeoutRef.current) closePopover();
    else openPopover();
  };

  useEffect(() => {
    return () => {
      if (openRafRef.current !== null) cancelAnimationFrame(openRafRef.current);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
      viewportAbortRef.current?.abort();
    };
  }, []);

  return (
    <>
      <div
        ref={triggerRef}
        className={twMerge("inline-block", classNames?.trigger)}
        onClick={interaction === "click" ? togglePopover : undefined}
        onMouseEnter={interaction === "focus" ? openPopover : undefined}
        onMouseLeave={interaction === "focus" ? closePopover : undefined}
      >
        {trigger}
      </div>

      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closePopover();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) closePopover();
        }}
        className={twMerge(
          "fixed inset-auto m-0 max-w-none max-h-none p-0 border-0 bg-transparent overflow-visible",
          showBackDropColor
            ? "backdrop:bg-black/50 backdrop:transition-opacity backdrop:duration-300 backdrop:opacity-0 data-[state=open]:backdrop:opacity-100"
            : "backdrop:bg-transparent",
          classNames?.popover,
        )}
      >
        <div
          ref={innerRef}
          className={twMerge(
            TOP_LAYER_PANEL_CLASSES,
            "[[data-state=open]>&]:pointer-events-auto",
          )}
        >
          <div className="bg-bg-paper border border-divider rounded-3xl p-2 shadow-xl">
            {typeof children === "function" ? children(closePopover) : children}
          </div>
        </div>
      </dialog>
    </>
  );
}
