import { useRef, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { twMerge } from "tailwind-merge";
import {
  TOP_LAYER_ANIMATION_DURATION,
  TOP_LAYER_PANEL_CLASSES,
  scheduleTopLayerOpen,
} from "../../utility/topLayerAnimation";

export type TooltipPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "left-top"
  | "left-center"
  | "left-bottom"
  | "right-top"
  | "right-center"
  | "right-bottom";

export interface TooltipProps {
  children: ReactNode;
  title: ReactNode | ((close: () => void) => ReactNode);
  position?: TooltipPosition;
  interaction?: "hover" | "click";
  interactive?: boolean;
  arrow?: boolean;
  delay?: number;
  disabled?: boolean;
  classNames?: { children?: string; tooltip?: string; arrow?: string };
}

export const getTransformOrigin = (pos: TooltipPosition): string => {
  const map: Record<TooltipPosition, string> = {
    "top-left": "bottom left",
    "top-center": "bottom center",
    "top-right": "bottom right",
    "bottom-left": "top left",
    "bottom-center": "top center",
    "bottom-right": "top right",
    "left-top": "top right",
    "left-center": "center right",
    "left-bottom": "bottom right",
    "right-top": "top left",
    "right-center": "center left",
    "right-bottom": "bottom left",
  };
  return map[pos] || "bottom center";
};

export default function Tooltip({
  title,
  children,
  position = "top-center",
  interaction = "hover",
  interactive = false,
  arrow = false,
  delay = 150,
  disabled = false,
  classNames,
}: TooltipProps) {
  const isOpenRef = useRef(false);
  const isClosingRef = useRef(false);

  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openRafRef = useRef<number | null>(null);
  const activeAbortRef = useRef<AbortController | null>(null);

  const clearTimers = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openRafRef.current !== null) {
      cancelAnimationFrame(openRafRef.current);
      openRafRef.current = null;
    }
  };

  const updatePosition = () => {
    const triggerEl = triggerRef.current;
    const tooltipEl = tooltipRef.current;
    const innerEl = innerRef.current;
    if (!triggerEl || !tooltipEl || !innerEl) return;

    const tRect = triggerEl.getBoundingClientRect();

    const pWidth = innerEl.offsetWidth;
    const pHeight = innerEl.offsetHeight;
    const gap = 8;

    let top = 0;
    let left = 0;

    switch (position) {
      case "top-left":
        top = tRect.top - pHeight - gap;
        left = tRect.left;
        break;
      case "top-center":
        top = tRect.top - pHeight - gap;
        left = tRect.left + tRect.width / 2 - pWidth / 2;
        break;
      case "top-right":
        top = tRect.top - pHeight - gap;
        left = tRect.right - pWidth;
        break;
      case "bottom-left":
        top = tRect.bottom + gap;
        left = tRect.left;
        break;
      case "bottom-center":
        top = tRect.bottom + gap;
        left = tRect.left + tRect.width / 2 - pWidth / 2;
        break;
      case "bottom-right":
        top = tRect.bottom + gap;
        left = tRect.right - pWidth;
        break;
      case "left-top":
        top = tRect.top;
        left = tRect.left - pWidth - gap;
        break;
      case "left-center":
        top = tRect.top + tRect.height / 2 - pHeight / 2;
        left = tRect.left - pWidth - gap;
        break;
      case "left-bottom":
        top = tRect.bottom - pHeight;
        left = tRect.left - pWidth - gap;
        break;
      case "right-top":
        top = tRect.top;
        left = tRect.right + gap;
        break;
      case "right-center":
        top = tRect.top + tRect.height / 2 - pHeight / 2;
        left = tRect.right + gap;
        break;
      case "right-bottom":
        top = tRect.bottom - pHeight;
        left = tRect.right + gap;
        break;
    }

    if (left < 16) left = 16;
    if (left + pWidth > window.innerWidth - 16) {
      left = window.innerWidth - pWidth - 16;
    }
    if (top < 16) top = 16;
    if (top + pHeight > window.innerHeight - 16) {
      top = window.innerHeight - pHeight - 16;
    }

    tooltipEl.style.margin = "0";
    tooltipEl.style.inset = "auto";
    tooltipEl.style.top = `${top}px`;
    tooltipEl.style.left = `${left}px`;

    innerEl.style.transformOrigin = getTransformOrigin(position);

    const arrowEl = arrowRef.current;
    if (arrow && arrowEl) {
      const arrowSize = 10;
      if (position.startsWith("top") || position.startsWith("bottom")) {
        const minX = Math.min(12, Math.max(4, pWidth / 2 - arrowSize / 2));
        const maxX = Math.max(minX, pWidth - minX - arrowSize);
        const rawX = tRect.left + tRect.width / 2 - left - arrowSize / 2;
        arrowEl.style.left = `${Math.min(Math.max(rawX, minX), maxX)}px`;
        arrowEl.style.top = "";
      } else {
        const minY = Math.min(12, Math.max(4, pHeight / 2 - arrowSize / 2));
        const maxY = Math.max(minY, pHeight - minY - arrowSize);
        const rawY = tRect.top + tRect.height / 2 - top - arrowSize / 2;
        arrowEl.style.top = `${Math.min(Math.max(rawY, minY), maxY)}px`;
        arrowEl.style.left = "";
      }
    }
  };

  const openTooltip = (immediate = false) => {
    if (disabled) return;
    clearTimers();

    const executeOpen = () => {
      const triggerEl = triggerRef.current;
      const tooltip = tooltipRef.current;
      const inner = innerRef.current;
      if (!triggerEl || !triggerEl.isConnected || !tooltip || !inner) return;

      isOpenRef.current = true;
      isClosingRef.current = false;

      try {
        if (
          typeof tooltip.showPopover === "function" &&
          !tooltip.matches(":popover-open")
        ) {
          tooltip.showPopover();
        }
      } catch {}

      updatePosition();
      scheduleTopLayerOpen(inner, openRafRef, () => {
        try {
          if (tooltip.matches(":popover-open")) {
            tooltip.setAttribute("data-state", "open");
          }
        } catch {}
      });

      if (!activeAbortRef.current) {
        const controller = new AbortController();
        activeAbortRef.current = controller;

        window.addEventListener("scroll", updatePosition, {
          capture: true,
          signal: controller.signal,
        });
        window.addEventListener("resize", updatePosition, {
          signal: controller.signal,
        });
        document.addEventListener(
          "keydown",
          (e) => {
            if (e.key === "Escape") closeTooltip(true);
          },
          { signal: controller.signal },
        );

        if (interaction === "click") {
          document.addEventListener(
            "mousedown",
            (e) => {
              const target = e.target as Node;
              if (
                triggerRef.current?.contains(target) ||
                tooltipRef.current?.contains(target) ||
                innerRef.current?.contains(target)
              ) {
                return;
              }
              closeTooltip(true);
            },
            { signal: controller.signal },
          );
        }
      }
    };

    if (immediate || delay === 0 || interaction === "click") {
      executeOpen();
    } else {
      timerRef.current = setTimeout(executeOpen, delay);
    }
  };

  const closeTooltip = (skipGraceDelay = false) => {
    clearTimers();

    const performClose = () => {
      const tooltip = tooltipRef.current;
      if (!tooltip) return;

      isClosingRef.current = true;
      tooltip.removeAttribute("data-state");

      closeTimerRef.current = setTimeout(() => {
        try {
          if (
            typeof tooltip.hidePopover === "function" &&
            tooltip.matches(":popover-open")
          ) {
            tooltip.hidePopover();
          }
        } catch {}
        isOpenRef.current = false;
        isClosingRef.current = false;
        activeAbortRef.current?.abort();
        activeAbortRef.current = null;
        closeTimerRef.current = null;
      }, TOP_LAYER_ANIMATION_DURATION);
    };

    if (skipGraceDelay || interaction === "click") {
      performClose();
    } else {
      timerRef.current = setTimeout(performClose, 100);
    }
  };

  const toggleTooltip = () => {
    if (isOpenRef.current && !isClosingRef.current) closeTooltip(true);
    else openTooltip(true);
  };

  useEffect(() => {
    return () => {
      clearTimers();
      activeAbortRef.current?.abort();
    };
  }, []);

  return (
    <>
      <div
        ref={triggerRef}
        className={twMerge("inline-block", classNames?.children)}
        onClick={interaction === "click" ? toggleTooltip : undefined}
        onMouseEnter={interaction === "hover" ? () => openTooltip() : undefined}
        onMouseLeave={
          interaction === "hover" ? () => closeTooltip() : undefined
        }
        onFocus={interaction === "hover" ? () => openTooltip(true) : undefined}
        onBlur={interaction === "hover" ? () => closeTooltip(true) : undefined}
      >
        {children}
      </div>

      {createPortal(
        <div
          ref={tooltipRef}
          role="tooltip"
          popover="manual"
          className={twMerge(
            "fixed inset-auto p-0 m-0 border-0 bg-transparent overflow-visible pointer-events-none z-9999",
          )}
        >
          <div
            ref={innerRef}
            onMouseEnter={
              interaction === "hover" ? () => openTooltip(true) : undefined
            }
            onMouseLeave={
              interaction === "hover" ? () => closeTooltip() : undefined
            }
            className={twMerge(
              "relative rounded-lg px-2.5 py-1 text-xs font-medium shadow-md border border-divider",
              "bg-gray-600 border-gray-500 text-white",
              TOP_LAYER_PANEL_CLASSES,
              interaction === "hover" && !interactive
                ? "pointer-events-none"
                : "[[data-state=open]>&]:pointer-events-auto",
              classNames?.tooltip,
            )}
          >
            {arrow && (
              <div
                ref={arrowRef}
                aria-hidden="true"
                className={twMerge(
                  "absolute w-2.5 h-2.5 rotate-45 border-inherit pointer-events-none bg-inherit",
                  position.startsWith("top") &&
                    "bottom-[-0.257rem] border-r border-b",
                  position.startsWith("bottom") &&
                    "top-[-0.257rem] border-l border-t",
                  position.startsWith("left") &&
                    "right-[-0.257rem] border-t border-r",
                  position.startsWith("right") &&
                    "left-[-0.257rem] border-b border-l",
                  classNames?.arrow,
                )}
              />
            )}
            {typeof title === "function"
              ? title(() => closeTooltip(true))
              : title}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
