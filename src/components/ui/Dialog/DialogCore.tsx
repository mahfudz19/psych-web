import { useEffect, useRef, useState, type HTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";
import {
  TOP_LAYER_PANEL_CLASSES,
  TOP_LAYER_TRANSITION_CLASSES,
  scheduleTopLayerOpen,
} from "../../utility/topLayerAnimation";

export type DialogMaxWidth =
  | "xs"
  | "sm"
  | "md"
  | "lg"
  | "xl"
  | "2xl"
  | "4xl"
  | "5xl"
  | "6xl"
  | "7xl"
  | "full";

export type DialogProps = {
  trigger?: (
    openDialog: (e?: React.MouseEvent | Element | Event) => void,
  ) => React.ReactNode;
  children: React.ReactNode | ((closeDialog: () => void) => React.ReactNode);
  className?: HTMLAttributes<HTMLDialogElement>["className"];
  dismissible?: boolean;
  scroll?: "paper" | "body";
  isDynamic?: boolean;
  maxWidth?: DialogMaxWidth;
};

const maxWidthClasses: Record<DialogMaxWidth, string> = {
  xs: "max-w-xs",
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
  "7xl": "max-w-7xl",
  full: "max-w-[calc(100vw-2rem)] h-[calc(100vh-2rem)] sm:max-w-[calc(100vw-4rem)] sm:h-[calc(100vh-4rem)]",
};

function Dialog(props: DialogProps) {
  const {
    children,
    trigger,
    className,
    dismissible = true,
    scroll = "body",
    isDynamic = false,
    maxWidth = "md",
    ...rest
  } = props;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openRafRef = useRef<number | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backdropClickStartRef = useRef<boolean>(false);
  const triggerRectRef = useRef<DOMRect | null>(null);

  const [isMounted, setIsMounted] = useState(!isDynamic);

  const startOpenTransition = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();

    const contentEl = scroll === "paper" ? dialog : innerRef.current;
    const triggerRect = triggerRectRef.current;

    if (contentEl && triggerRect) {
      contentEl.style.transformOrigin = "center center";
      const contentRect = contentEl.getBoundingClientRect();

      const triggerCenterX = triggerRect.left + triggerRect.width / 2;
      const triggerCenterY = triggerRect.top + triggerRect.height / 2;

      const unscaledLeft =
        contentRect.left + contentRect.width / 2 - contentEl.offsetWidth / 2;
      const unscaledTop =
        contentRect.top + contentRect.height / 2 - contentEl.offsetHeight / 2;

      const originX = triggerCenterX - unscaledLeft;
      const originY = triggerCenterY - unscaledTop;

      contentEl.style.transformOrigin = `${originX}px ${originY}px`;
    } else if (contentEl) {
      contentEl.style.transformOrigin = "center center";
    }

    scheduleTopLayerOpen(contentEl, openRafRef, () => {
      if (dialog.open) dialog.setAttribute("data-state", "open");
    });
  };

  const openDialog = (e?: React.MouseEvent | Element | Event) => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }

    let triggerEl: Element | null = null;
    if (e) {
      if ("currentTarget" in e && e.currentTarget instanceof Element) {
        triggerEl = e.currentTarget;
      } else if (e instanceof Element) {
        triggerEl = e;
      }
    }

    let rect: DOMRect | null = null;
    if (triggerEl?.isConnected) {
      const measured = triggerEl.getBoundingClientRect();
      if (measured.width > 0 || measured.height > 0) rect = measured;
    }
    triggerRectRef.current = rect;

    if (isDynamic && !isMounted) {
      setIsMounted(true);
      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        startOpenTransition();
      }, 0);
      return;
    }

    startOpenTransition();
  };

  const closeDialog = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (openRafRef.current !== null) {
      cancelAnimationFrame(openRafRef.current);
      openRafRef.current = null;
    }

    dialog.removeAttribute("data-state");

    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);

    closeTimeoutRef.current = setTimeout(() => {
      if (dialog.open) dialog.close();
      if (isDynamic) setIsMounted(false);
      closeTimeoutRef.current = null;
    }, 300);
  };

  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      if (openRafRef.current !== null) cancelAnimationFrame(openRafRef.current);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) backdropClickStartRef.current = true;
    else backdropClickStartRef.current = false;
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (!dismissible) return;
    const wasStartedHere = backdropClickStartRef.current;
    backdropClickStartRef.current = false;

    if (!wasStartedHere) return;

    const dialog = e.currentTarget;

    if (scroll === "paper") {
      const rect = dialog.getBoundingClientRect();
      const isClickOutside =
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom;

      if (isClickOutside) {
        e.stopPropagation();
        closeDialog();
      }
    } else if (e.target === dialog) {
      e.stopPropagation();
      closeDialog();
    }
  };

  const renderChildren = isMounted
    ? typeof children === "function"
      ? children(closeDialog)
      : children
    : null;

  return (
    <>
      {trigger && trigger(openDialog)}

      <dialog
        {...rest}
        ref={dialogRef}
        {...(scroll !== "body" ? { "data-slot": "dialog" } : {})}
        onCancel={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            if (
              document.body.getAttribute("data-file-picker-active") === "true"
            ) {
              return;
            }
            closeDialog();
          }
        }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        className={twMerge(
          "fixed inset-0 m-auto",
          "backdrop:bg-black/40 backdrop:backdrop-blur-xs",
          "backdrop:transition-opacity backdrop:duration-300 backdrop:ease-out",
          "backdrop:opacity-0 data-[state=open]:backdrop:opacity-100",

          scroll === "paper" && [
            "bg-bg-paper border border-divider rounded-3xl w-full shadow-2xl",
            "max-h-[calc(100dvh-4rem)] overflow-y-auto",
            TOP_LAYER_TRANSITION_CLASSES,
            "data-[state=open]:opacity-100 data-[state=open]:scale-100 data-[state=open]:pointer-events-auto",
            maxWidthClasses[maxWidth],
            className,
          ],

          scroll === "body" && [
            "w-full h-full max-w-none max-h-none bg-transparent border-none",
            "p-4 sm:p-8 overflow-y-auto",
            "open:flex items-center sm:items-start justify-center",
          ],
        )}
      >
        {scroll === "body" ? (
          <div
            data-slot="dialog"
            ref={innerRef}
            className={twMerge(
              "bg-bg-paper border border-divider rounded-3xl w-full shadow-2xl relative",
              "my-auto shrink-0 flex flex-col",
              TOP_LAYER_PANEL_CLASSES,
              "[[data-state=open]>&]:pointer-events-auto",
              maxWidthClasses[maxWidth],
              maxWidth === "full" &&
                "max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-4rem)] overflow-y-auto",
              className,
            )}
          >
            {renderChildren}
          </div>
        ) : (
          renderChildren
        )}
      </dialog>
    </>
  );
}

export default Dialog;
