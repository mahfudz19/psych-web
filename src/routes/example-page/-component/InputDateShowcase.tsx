import { useRef, useState } from "react";
import { Calendar, X } from "lucide-react";
import Button from "../../../components/ui/Button";
import InputDate from "../../../components/ui/InputDate";
import { type DateInputRef } from "../../../components/ui/InputDate/DateInput";

const COLORS = [
  "primary",
  "secondary",
  "success",
  "error",
  "warning",
  "info",
  "neutral",
] as const;

const SIZES = [
  { key: "sm", label: "Small (sm)" },
  { key: "md", label: "Medium (md - Default)" },
  { key: "lg", label: "Large (lg)" },
] as const;

export function InputDateShowcase() {
  const [singleDate, setSingleDate] = useState("");
  const [clearableDate, setClearableDate] = useState("2026-12-05T00:00:00.000Z");
  const [rangeDate, setRangeDate] = useState("");
  const [twoMonthRangeDate, setTwoMonthRangeDate] = useState(
    "2026-12-05T00:00:00.000Z/2026-12-18T00:00:00.000Z",
  );

  const [dateTime, setDateTime] = useState("2026-12-05T09:30:00.000Z");
  const [rangeDateTime, setRangeDateTime] = useState("");
  const [inlineTime, setInlineTime] = useState("2026-12-05T14:15:00.000Z");
  const [disabledTime, setDisabledTime] = useState("2026-12-05T08:00:00.000Z");

  const [boundedDate, setBoundedDate] = useState("");
  const [customDate, setCustomDate] = useState("");
  const [fullWidthDate, setFullWidthDate] = useState("");
  const [refDate, setRefDate] = useState("");

  const [sizeValues, setSizeValues] = useState<Record<string, string>>({});
  const [colorValues, setColorValues] = useState<Record<string, string>>({});

  const inputRef = useRef<DateInputRef>(null);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-16 bg-neutral-50 dark:bg-neutral-900 min-h-screen rounded-xl text-neutral-800 dark:text-neutral-100">
      {/* Header */}
      <div className="border-b border-divider pb-6">
        <h1 className="text-4xl font-extrabold tracking-tight">
          Komponen InputDate Showcase
        </h1>
        <p className="text-neutral-500 mt-2 text-lg">
          Galeri interaktif untuk menguji mode tanggal tunggal, rentang,
          pemilih waktu, ukuran, warna, batasan tanggal, dan custom trigger.
        </p>
      </div>

      {/* BAGIAN 1: MODE DASAR & RENTANG */}
      <div className="space-y-10">
        <div className="border-l-4 border-primary-main pl-4">
          <h2 className="text-3xl font-bold">1. Mode Dasar &amp; Rentang</h2>
          <p className="text-neutral-500 text-sm mt-1">
            Pemilihan tanggal tunggal, tombol hapus (<code>isClearable</code>),
            rentang tanggal (<code>selectsRange</code>), dan multi-bulan (
            <code>monthsShown</code>).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">Single Date (Default)</h3>
            <InputDate
              name="single"
              value={singleDate}
              onChange={(e) => setSingleDate(e.target.value)}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {singleDate || "-"}
            </p>
          </div>

          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">Clearable</h3>
            <InputDate
              name="clearable"
              isClearable
              value={clearableDate}
              onChange={(e) => setClearableDate(e.target.value)}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {clearableDate || "-"}
            </p>
          </div>

          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">Date Range (1 Bulan)</h3>
            <InputDate
              name="range"
              selectsRange
              isClearable
              value={rangeDate}
              onChange={(e) => setRangeDate(e.target.value)}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {rangeDate || "-"}
            </p>
          </div>

          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">
              Date Range (<code>monthsShown=&#123;2&#125;</code>)
            </h3>
            <InputDate
              name="two-month-range"
              selectsRange
              monthsShown={2}
              isClearable
              value={twoMonthRangeDate}
              onChange={(e) => setTwoMonthRangeDate(e.target.value)}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {twoMonthRangeDate || "-"}
            </p>
          </div>
        </div>
      </div>

      {/* BAGIAN 2: PEMILIHAN WAKTU */}
      <div className="space-y-10 pt-8 border-t border-divider">
        <div className="border-l-4 border-secondary-main pl-4">
          <h2 className="text-3xl font-bold">2. Pemilihan Waktu</h2>
          <p className="text-neutral-500 text-sm mt-1">
            Variasi <code>showTimeSelect</code> (panel waktu di popover),{" "}
            <code>showTimeInput</code> (input waktu inline saja), dan{" "}
            <code>disabledTimeInput</code>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">
              Date &amp; Time (<code>showTimeSelect</code>)
            </h3>
            <InputDate
              name="date-time"
              showTimeSelect
              isClearable
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {dateTime || "-"}
            </p>
          </div>

          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">
              Range &amp; Time (<code>selectsRange + showTimeSelect</code>)
            </h3>
            <InputDate
              name="range-time"
              selectsRange
              monthsShown={2}
              showTimeSelect
              isClearable
              value={rangeDateTime}
              onChange={(e) => setRangeDateTime(e.target.value)}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {rangeDateTime || "-"}
            </p>
          </div>

          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">
              Inline Time Input Only (<code>showTimeInput</code>)
            </h3>
            <InputDate
              name="inline-time"
              showTimeInput
              isClearable
              value={inlineTime}
              onChange={(e) => setInlineTime(e.target.value)}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {inlineTime || "-"}
            </p>
          </div>

          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">
              Disabled Time Input (<code>disabledTimeInput</code>)
            </h3>
            <InputDate
              name="disabled-time"
              showTimeInput
              disabledTimeInput
              value={disabledTime}
              onChange={(e) => setDisabledTime(e.target.value)}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {disabledTime || "-"}
            </p>
          </div>
        </div>
      </div>

      {/* BAGIAN 3: UKURAN & WARNA */}
      <div className="space-y-10 pt-8 border-t border-divider">
        <div className="border-l-4 border-primary-main pl-4">
          <h2 className="text-3xl font-bold">3. Sizes &amp; Colors</h2>
          <p className="text-neutral-500 text-sm mt-1">
            Mewarisi varian ukuran dan warna dari komponen <code>Input</code>.
          </p>
        </div>

        <section className="space-y-4">
          <h3 className="text-xl font-semibold">3.1 Sizes</h3>
          <div className="flex flex-wrap items-center gap-6 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            {SIZES.map(({ key, label }) => (
              <div key={key} className="space-y-2">
                <p className="text-xs font-medium text-text-secondary">
                  {label}
                </p>
                <InputDate
                  size={key}
                  isClearable
                  value={sizeValues[key] ?? ""}
                  onChange={(e) =>
                    setSizeValues((prev) => ({
                      ...prev,
                      [key]: e.target.value,
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-semibold">3.2 Colors (Focus / Idle)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            {COLORS.map((color) => (
              <div key={color} className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-text-secondary">
                  {color}
                </p>
                <InputDate
                  color={color}
                  fullWidth
                  isClearable
                  value={colorValues[color] ?? ""}
                  onChange={(e) =>
                    setColorValues((prev) => ({
                      ...prev,
                      [color]: e.target.value,
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* BAGIAN 4: BATASAN, STATE & CUSTOM TRIGGER */}
      <div className="space-y-10 pt-8 border-t border-divider">
        <div className="border-l-4 border-secondary-main pl-4">
          <h2 className="text-3xl font-bold">
            4. Batasan, States &amp; Custom Trigger
          </h2>
          <p className="text-neutral-500 text-sm mt-1">
            Pengujian <code>min</code>/<code>max</code>, <code>disabled</code>,{" "}
            <code>readOnly</code>, <code>fullWidth</code>, <code>ref.focus()</code>
            , dan <code>customTrigger</code>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">
              Min &amp; Max Date (01 Des – 20 Des 2026)
            </h3>
            <InputDate
              min="2026-12-01"
              max="2026-12-20"
              isClearable
              value={boundedDate}
              onChange={(e) => setBoundedDate(e.target.value)}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {boundedDate || "-"}
            </p>
          </div>

          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">Custom Trigger</h3>
            <InputDate
              selectsRange
              monthsShown={2}
              isClearable
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              customTrigger={({ value, clear }) => (
                <div
                  className={`min-h-10 flex items-center justify-between gap-3 px-4 py-2 text-sm border rounded-2xl cursor-pointer transition-colors ${
                    value
                      ? "border-primary-main bg-primary-main/10 text-primary-main font-semibold"
                      : "border-divider bg-bg-paper hover:bg-divider/40 text-text-primary"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {value
                        ? value
                            .split("/")
                            .map((d) => d.slice(0, 10))
                            .join(" → ")
                        : "Pilih Rentang Jadwal"}
                    </span>
                  </span>
                  {value && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        clear(e);
                      }}
                      className="p-0.5 rounded-full hover:bg-error-main/20 text-error-main"
                      aria-label="Clear custom trigger"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            />
            <p className="text-xs font-mono text-text-secondary break-all">
              value: {customDate || "-"}
            </p>
          </div>

          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">Disabled &amp; ReadOnly</h3>
            <div className="flex flex-wrap gap-4">
              <div className="space-y-1">
                <span className="text-xs text-text-secondary block">
                  disabled
                </span>
                <InputDate disabled value="2026-12-05T00:00:00.000Z" />
              </div>
              <div className="space-y-1">
                <span className="text-xs text-text-secondary block">
                  readOnly
                </span>
                <InputDate readOnly value="2026-12-10T00:00:00.000Z" />
              </div>
            </div>
          </div>

          <div className="space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">
              Programmatic Focus (<code>ref.focus()</code>)
            </h3>
            <div className="flex items-center gap-3">
              <InputDate
                ref={inputRef}
                isClearable
                value={refDate}
                onChange={(e) => setRefDate(e.target.value)}
              />
              <Button
                size="sm"
                variant="outlined"
                onClick={() => inputRef.current?.focus()}
              >
                Focus Input
              </Button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
            <h3 className="text-base font-semibold">Full Width</h3>
            <InputDate
              fullWidth
              isClearable
              value={fullWidthDate}
              onChange={(e) => setFullWidthDate(e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
