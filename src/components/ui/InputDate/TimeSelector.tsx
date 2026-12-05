"use client";

import { ChevronDown, ChevronUp, Clock } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { twMerge } from "tailwind-merge";

const SelectorTime = (
  props: TimeSelectorProps & { focusedElement: "hour" | "minute" },
) => {
  const { t } = useTranslation();
  const {
    hourValue,
    minuteValue,
    dateType,
    handleTimeChange,
    registerHourRef,
    registerMinuteRef,
    onFocus,
    disabled = false,
    focusedElement,
  } = props;
  const isHour = focusedElement === "hour";
  const isMinute = focusedElement === "minute";

  // Refs for input elements
  const hourInputRef = useRef<HTMLInputElement>(null);
  const minuteInputRef = useRef<HTMLInputElement>(null);

  // State & refs for tracking focus and touch/mouse interactions
  const [focusedInput, setFocusedInput] = useState<"hour" | "minute" | null>(
    null,
  );
  const touchStartYRef = useRef<number | null>(null);
  const activePartRef = useRef<"hour" | "minute" | null>(null);

  // Generate arrays of hours and minutes
  const hours = Array.from({ length: 24 }, (_, i) =>
    i.toString().padStart(2, "0"),
  );
  const minutes = Array.from({ length: 60 }, (_, i) =>
    i.toString().padStart(2, "0"),
  );

  // Get current indices
  const hourIndex = Math.max(0, hours.indexOf(hourValue));
  const minuteIndex = Math.max(0, minutes.indexOf(minuteValue));

  // Get visible options (current ± 2)
  const getVisibleOptions = (options: string[], currentIndex: number) => {
    return [-2, -1, 0, 1, 2].map((offset) => {
      const index = (currentIndex + offset + options.length) % options.length;
      return { value: options[index], offset };
    });
  };

  const visibleHours = getVisibleOptions(hours, hourIndex);
  const visibleMinutes = getVisibleOptions(minutes, minuteIndex);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent, type: "hour" | "minute") => {
    if (disabled) return;

    const options = type === "hour" ? hours : minutes;
    const currentIndex = type === "hour" ? hourIndex : minuteIndex;

    if (e.key === "ArrowUp") {
      e.preventDefault();
      const newIndex = (currentIndex - 1 + options.length) % options.length;
      handleTimeChange(options[newIndex], type, dateType);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const newIndex = (currentIndex + 1) % options.length;
      handleTimeChange(options[newIndex], type, dateType);
    } else if (e.key === "ArrowLeft" && type === "minute") {
      e.preventDefault();
      hourInputRef.current?.focus();
    } else if (e.key === "ArrowRight" && type === "hour") {
      e.preventDefault();
      minuteInputRef.current?.focus();
    }
  };

  // Handle button
  const handleButton = (
    e: React.MouseEvent,
    type: "hour" | "minute",
    button: "up" | "down",
  ) => {
    if (disabled) return;

    const options = type === "hour" ? hours : minutes;
    const currentIndex = type === "hour" ? hourIndex : minuteIndex;

    if (button === "up") {
      e.preventDefault();
      const newIndex = (currentIndex - 1 + options.length) % options.length;
      handleTimeChange(options[newIndex], type, dateType);
    } else if (button === "down") {
      e.preventDefault();
      const newIndex = (currentIndex + 1) % options.length;
      handleTimeChange(options[newIndex], type, dateType);
    }
  };

  // Handle touch start
  const handleTouchStart = (
    e: React.TouchEvent | React.MouseEvent,
    part: "hour" | "minute",
  ) => {
    if (disabled) return;

    e.preventDefault();
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    touchStartYRef.current = clientY;
    activePartRef.current = part;

    // Focus the input
    if (part === "hour") hourInputRef.current?.focus();
    else minuteInputRef.current?.focus();
  };

  // Handle touch move
  const handleTouchMove = (e: TouchEvent | MouseEvent) => {
    if (touchStartYRef.current === null || activePartRef.current === null)
      return;

    e.preventDefault();
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const deltaY = touchStartYRef.current - clientY;

    // Only process if we've moved enough
    if (Math.abs(deltaY) > 5) {
      const options = activePartRef.current === "hour" ? hours : minutes;
      const currentIndex =
        activePartRef.current === "hour" ? hourIndex : minuteIndex;

      // Calculate new index based on direction
      const direction = deltaY > 0 ? 1 : -1;
      const newIndex =
        (currentIndex + direction + options.length) % options.length;

      // Update the value
      handleTimeChange(options[newIndex], activePartRef.current, dateType);

      // Reset touch start position
      touchStartYRef.current = clientY;
    }
  };

  // Handle touch end
  const handleTouchEnd = () => {
    touchStartYRef.current = null;
    activePartRef.current = null;
  };

  // Set up event listeners for touch/mouse events
  useEffect(() => {
    if (touchStartYRef.current !== null) {
      window.addEventListener("mousemove", handleTouchMove);
      window.addEventListener("touchmove", handleTouchMove, { passive: false });
      window.addEventListener("mouseup", handleTouchEnd);
      window.addEventListener("touchend", handleTouchEnd);

      return () => {
        window.removeEventListener("mousemove", handleTouchMove);
        window.removeEventListener("touchmove", handleTouchMove);
        window.removeEventListener("mouseup", handleTouchEnd);
        window.removeEventListener("touchend", handleTouchEnd);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touchStartYRef.current, activePartRef.current, hourIndex, minuteIndex]);

  // Handle focus
  const handleFocus = (part: "hour" | "minute") => {
    setFocusedInput(part);
    onFocus(part === "hour" ? "hourInput" : "minuteInput", dateType);
  };

  // Handle blur
  const handleBlur = (e: React.FocusEvent) => {
    if (
      e.relatedTarget !== hourInputRef.current &&
      e.relatedTarget !== minuteInputRef.current
    )
      setFocusedInput(null);
  };

  return (
    <div
      className={twMerge(
        "relative w-12 sm:w-14 md:w-16 h-60 sm:h-full bg-inherit",
      )}
      onTouchStart={(e) => handleTouchStart(e, focusedElement)}
    >
      <button
        type="button"
        onClick={(e) => handleButton(e, focusedElement, "up")}
        className="absolute bg-inherit top-[1.5px] left-[1.5px] right-[1.5px] flex items-center justify-center active:text-primary-main z-10 text-text-secondary rounded-t-md"
      >
        <ChevronDown className="rotate-180" />
      </button>
      <div className="absolute inset-0 flex flex-col items-center justify-center border-x sm:border sm:rounded-lg border-divider/50 overflow-hidden">
        {(isHour ? visibleHours : visibleMinutes).map(({ value, offset }) => (
          <div
            key={`${focusedElement}-${value}-${offset}`}
            className={twMerge(
              "h-10 flex items-center justify-center transition-all duration-200 w-full",
              offset === 0 ? "text-lg font-bold" : "text-sm text-gray-400",
              Math.abs(offset) > 1 && "opacity-30",
              focusedInput === focusedElement &&
                offset === 0 &&
                "text-blue-600",
              !disabled && "cursor-pointer",
            )}
            onClick={(e) => {
              e.stopPropagation();
              if (!disabled) {
                handleTimeChange(value, focusedElement, dateType);
                if (focusedElement === "hour") hourInputRef.current?.focus();
                else minuteInputRef.current?.focus();
              }
            }}
            tabIndex={disabled ? -1 : 0}
            role="button"
            aria-label={t("components.inputDate.aria.selectTimePart", {
              part: t(`components.inputDate.aria.${focusedElement}`),
              value,
            })}
          >
            {value}
          </div>
        ))}
        <div className="absolute inset-0 pointer-events-none">
          <div
            className={twMerge(
              "absolute top-1/2 left-0 right-0 h-10 -mt-5 border-y transition-colors duration-500 border-divider",
              focusedInput === focusedElement ? "bg-primary-main/25" : "",
            )}
          />
        </div>
      </div>
      <input
        ref={(el) => {
          if (isHour) {
            hourInputRef.current = el;
            registerHourRef(dateType, el);
          }
          if (isMinute) {
            minuteInputRef.current = el;
            registerMinuteRef(dateType, el);
          }
        }}
        type="text"
        inputMode="none"
        value={isHour ? hourValue : minuteValue}
        onKeyDown={(e) => handleKeyDown(e, focusedElement)}
        onFocus={() => handleFocus(focusedElement)}
        onBlur={handleBlur}
        className="absolute inset-0 opacity-0 pointer-events-none"
        tabIndex={0}
        disabled={disabled}
        aria-label={t(`components.inputDate.aria.${focusedElement}`)}
      />
      <button
        type="button"
        onClick={(e) => handleButton(e, focusedElement, "down")}
        className="absolute bottom-[1.5px] bg-inherit left-[1.5px] right-[1.5px] flex items-center justify-center active:text-primary-main z-10 text-text-secondary rounded-b-md"
      >
        <ChevronDown />
      </button>
    </div>
  );
};

type TimeSelectorProps = {
  hourValue: string;
  minuteValue: string;
  dateType: "start" | "end";
  handleTimeChange: (
    value: string,
    type: "hour" | "minute",
    dateType?: "start" | "end",
  ) => void;
  registerHourRef: (dateType: string, el: HTMLInputElement | null) => void;
  registerMinuteRef: (dateType: string, el: HTMLInputElement | null) => void;
  onFocus: (
    element: "hourInput" | "minuteInput",
    dateType: "start" | "end",
  ) => void;
  disabled?: boolean;
  label?: string;
  sm: boolean;
};

export default function TimeSelector(props: TimeSelectorProps) {
  return (
    <div
      className={twMerge(
        "relative flex items-center gap-1 bg-bg-paper",
        "border-x sm:border-none sm:p-1",
        props.disabled && "opacity-50 pointer-events-none",
      )}
    >
      <div className="text-xs text-center font-thin uppercase sm:capitalize z-10 absolute -top-0.5 left-2 right-2 flex items-center justify-center">
        <div className="bg-bg-paper px-3">{props.label}</div>
      </div>

      {/* Hour selector */}
      <SelectorTime {...props} focusedElement="hour" />
      <div className="text-xl font-bold">:</div>
      {/* Minute selector */}
      <SelectorTime {...props} focusedElement="minute" />
    </div>
  );
}

type RangeTimePillProps = {
  label: string;
  hourValue: string;
  minuteValue: string;
  dateType: "start" | "end";
  handleTimeChange: TimeSelectorProps["handleTimeChange"];
  registerHourRef: TimeSelectorProps["registerHourRef"];
  registerMinuteRef: TimeSelectorProps["registerMinuteRef"];
  onFocus: TimeSelectorProps["onFocus"];
  disabled?: boolean;
};

function stepTime(current: string, delta: number, max: number) {
  const parsed = Number.parseInt(current, 10);
  const base = Number.isNaN(parsed) ? (delta > 0 ? -1 : 0) : parsed;
  return (((base + delta) % max) + max) % max;
}

function RangeTimePill({
  label,
  hourValue,
  minuteValue,
  dateType,
  handleTimeChange,
  registerHourRef,
  registerMinuteRef,
  onFocus,
  disabled = false,
}: RangeTimePillProps) {
  const { t } = useTranslation();
  const hourRef = useRef<HTMLInputElement | null>(null);
  const minuteRef = useRef<HTMLInputElement | null>(null);

  const commitStep = (type: "hour" | "minute", delta: number) => {
    if (disabled) return;
    const max = type === "hour" ? 24 : 60;
    const current = type === "hour" ? hourValue : minuteValue;
    const next = stepTime(current, delta, max).toString().padStart(2, "0");
    handleTimeChange(next, type, dateType);
    if (type === "hour") hourRef.current?.focus();
    else minuteRef.current?.focus();
  };

  const normalizeOnBlur = (type: "hour" | "minute", raw: string) => {
    if (disabled || raw === "") return;
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    const max = type === "hour" ? 23 : 59;
    const clamped = Math.min(Math.max(parsed, 0), max)
      .toString()
      .padStart(2, "0");
    if (clamped !== raw) handleTimeChange(clamped, type, dateType);
  };

  const handleSegmentKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    type: "hour" | "minute",
  ) => {
    if (disabled) return;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      commitStep(type, 1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      commitStep(type, -1);
    }
  };

  return (
    <div
      className={twMerge(
        "flex items-center gap-2 rounded-xl border border-divider bg-bg-default px-2.5 py-1.5 transition-colors focus-within:border-primary-main focus-within:ring-2 focus-within:ring-primary-main/20",
        disabled && "opacity-50 pointer-events-none",
      )}
    >
      <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </div>

      <div className="flex items-center gap-0.5">
        {/* Hour stepper */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label={t("components.inputDate.aria.increaseHour", { label })}
            onClick={(e) => {
              e.stopPropagation();
              commitStep("hour", 1);
            }}
            className="flex h-3.5 w-6 items-center justify-center rounded text-text-secondary hover:bg-divider/50 hover:text-primary-main"
          >
            <ChevronUp className="h-3 w-3" />
          </button>
          <input
            ref={(el) => {
              hourRef.current = el;
              registerHourRef(dateType, el);
            }}
            type="text"
            inputMode="numeric"
            maxLength={2}
            placeholder="00"
            value={hourValue}
            disabled={disabled}
            aria-label={`${label} ${t("components.inputDate.aria.hour")}`}
            onFocus={(e) => {
              e.target.select();
              onFocus("hourInput", dateType);
            }}
            onChange={(e) => handleTimeChange(e.target.value, "hour", dateType)}
            onBlur={(e) => normalizeOnBlur("hour", e.target.value)}
            onKeyDown={(e) => handleSegmentKeyDown(e, "hour")}
            className="w-[2.4ch] bg-transparent text-center text-sm font-semibold tabular-nums text-text-primary outline-none placeholder:text-text-disabled"
          />
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label={t("components.inputDate.aria.decreaseHour", { label })}
            onClick={(e) => {
              e.stopPropagation();
              commitStep("hour", -1);
            }}
            className="flex h-3.5 w-6 items-center justify-center rounded text-text-secondary hover:bg-divider/50 hover:text-primary-main"
          >
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>

        <span className="text-sm font-bold text-text-secondary">:</span>

        {/* Minute stepper */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label={t("components.inputDate.aria.increaseMinute", {
              label,
            })}
            onClick={(e) => {
              e.stopPropagation();
              commitStep("minute", 1);
            }}
            className="flex h-3.5 w-6 items-center justify-center rounded text-text-secondary hover:bg-divider/50 hover:text-primary-main"
          >
            <ChevronUp className="h-3 w-3" />
          </button>
          <input
            ref={(el) => {
              minuteRef.current = el;
              registerMinuteRef(dateType, el);
            }}
            type="text"
            inputMode="numeric"
            maxLength={2}
            placeholder="00"
            value={minuteValue}
            disabled={disabled}
            aria-label={`${label} ${t("components.inputDate.aria.minute")}`}
            onFocus={(e) => {
              e.target.select();
              onFocus("minuteInput", dateType);
            }}
            onChange={(e) =>
              handleTimeChange(e.target.value, "minute", dateType)
            }
            onBlur={(e) => normalizeOnBlur("minute", e.target.value)}
            onKeyDown={(e) => handleSegmentKeyDown(e, "minute")}
            className="w-[2.4ch] bg-transparent text-center text-sm font-semibold tabular-nums text-text-primary outline-none placeholder:text-text-disabled"
          />
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label={t("components.inputDate.aria.decreaseMinute", {
              label,
            })}
            onClick={(e) => {
              e.stopPropagation();
              commitStep("minute", -1);
            }}
            className="flex h-3.5 w-6 items-center justify-center rounded text-text-secondary hover:bg-divider/50 hover:text-primary-main"
          >
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

type RangeTimeSelectorProps = {
  startHour: string;
  startMinute: string;
  endHour: string;
  endMinute: string;
  startDisabled: boolean;
  endDisabled: boolean;
  handleTimeChange: TimeSelectorProps["handleTimeChange"];
  registerHourRef: TimeSelectorProps["registerHourRef"];
  registerMinuteRef: TimeSelectorProps["registerMinuteRef"];
  onFocus: TimeSelectorProps["onFocus"];
  stacked?: boolean;
};

export function RangeTimeSelector({
  startHour,
  startMinute,
  endHour,
  endMinute,
  startDisabled,
  endDisabled,
  handleTimeChange,
  registerHourRef,
  registerMinuteRef,
  onFocus,
  stacked = false,
}: RangeTimeSelectorProps) {
  const { t } = useTranslation();

  return (
    <div
      className={twMerge(
        "flex items-center justify-center gap-2",
        stacked ? "flex-col w-full p-4" : "flex-wrap sm:flex-nowrap",
      )}
    >
      <RangeTimePill
        label={t("components.inputDate.labels.start")}
        hourValue={startHour}
        minuteValue={startMinute}
        dateType="start"
        handleTimeChange={handleTimeChange}
        registerHourRef={registerHourRef}
        registerMinuteRef={registerMinuteRef}
        onFocus={onFocus}
        disabled={startDisabled}
      />
      {!stacked && <span className="text-text-secondary font-medium">&ndash;</span>}
      <RangeTimePill
        label={t("components.inputDate.labels.end")}
        hourValue={endHour}
        minuteValue={endMinute}
        dateType="end"
        handleTimeChange={handleTimeChange}
        registerHourRef={registerHourRef}
        registerMinuteRef={registerMinuteRef}
        onFocus={onFocus}
        disabled={endDisabled}
      />
    </div>
  );
}
