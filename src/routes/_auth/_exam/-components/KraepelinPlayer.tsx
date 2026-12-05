import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { ArrowRight, Check, Clock, Delete, AlertCircle } from "lucide-react";
import type { SectionRun, SaveResult } from "../-api/exam.types";
import { unwrap } from "../-api/exam.types";
import { useSaveAnswers, useSubmitSection } from "../-api/exam.api";
import Button from "../../../../components/ui/Button";
import DialogConfirmAction from "../../../../components/reusebale-components/dialog/DialogConfirmAction";

interface KraepelinPlayerProps {
  attemptId: string;
  testName: string;
  run: SectionRun;
  onFinished: () => void;
}

// PRNG Mulberry32 untuk reproduksi angka yang sama berdasarkan seed
function createMulberry32(seed: number) {
  let s = Math.floor(seed) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateColumns(
  seed: number,
  totalColumns: number,
  digitsPerColumn: number,
  min = 1,
  max = 9,
): number[][] {
  const rng = createMulberry32(seed);
  const range = max - min + 1;
  const cols: number[][] = [];
  for (let c = 0; c < totalColumns; c++) {
    const col: number[] = [];
    for (let r = 0; r < digitsPerColumn; r++) {
      col.push(Math.floor(rng() * range) + min);
    }
    cols.push(col);
  }
  return cols;
}

export default function KraepelinPlayer({
  attemptId,
  testName,
  run,
  onFinished,
}: KraepelinPlayerProps) {
  const { t } = useTranslation();
  const { section } = run;
  const config = section.config || {};

  const totalColumns = Number(config.totalColumns) || 50;
  const secondsPerColumn = Number(config.secondsPerColumn) || 60;
  const digitsPerColumn = Number(config.digitsPerColumn) || 60;
  const digitMin = config.digitRange?.min ?? 1;
  const digitMax = config.digitRange?.max ?? 9;
  const seed = Number(config.seed) || 1708945200123;
  const totalPairsPerColumn = digitsPerColumn - 1;

  const { mutateAsync: saveAsync } = useSaveAnswers();
  const { mutateAsync: submitAsync } = useSubmitSection();

  // 1. Generate semua kolom berdasarkan seed
  const allColumns = useMemo(
    () =>
      generateColumns(seed, totalColumns, digitsPerColumn, digitMin, digitMax),
    [seed, totalColumns, digitsPerColumn, digitMin, digitMax],
  );

  // 2. Baca progress jawaban tersimpan dari run.answers jika ada
  const savedAnswersMap = useMemo(() => {
    const map = new Map<number, { answers: number[]; finalized: boolean }>();
    for (const a of run.answers) {
      if (typeof a.columnIndex === "number") {
        map.set(a.columnIndex, {
          answers: a.answers ?? [],
          finalized: Boolean(a.finalized),
        });
      }
    }
    return map;
  }, [run.answers]);

  const initialColIndex = useMemo(() => {
    for (let c = 1; c <= totalColumns; c++) {
      if (!savedAnswersMap.get(c)?.finalized) {
        return c;
      }
    }
    return totalColumns;
  }, [totalColumns, savedAnswersMap]);

  const initialAnswers = useMemo(() => {
    return savedAnswersMap.get(initialColIndex)?.answers ?? [];
  }, [savedAnswersMap, initialColIndex]);

  // 3. State
  const [columnIndex, setColumnIndex] = useState(initialColIndex); // 1-based (1..50)
  const [answers, setAnswers] = useState<number[]>(initialAnswers);
  const [columnTimer, setColumnTimer] = useState(secondsPerColumn);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Refs untuk autosave & bypass stale closures
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const colIndexRef = useRef(columnIndex);
  colIndexRef.current = columnIndex;
  const revisionRef = useRef<number | undefined>(undefined);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const activePairRef = useRef<HTMLDivElement | null>(null);

  const currentColumnDigits = allColumns[columnIndex - 1] ?? [];
  const activePairIndex = answers.length; // 0-based pair yang sedang dikerjakan

  // Scroll ke active pair
  useEffect(() => {
    activePairRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [activePairIndex, columnIndex]);

  // Fungsi save ke backend
  const saveColumn = useCallback(
    async (colIdx: number, ans: number[], finalized: boolean) => {
      if (savingRef.current && !finalized) return;
      savingRef.current = true;
      setSaveStatus("saving");

      try {
        const digits = allColumns[colIdx - 1];
        const res = await saveAsync({
          attemptId,
          sectionId: section.id,
          payload: {
            answers: [
              {
                columnIndex: colIdx,
                digits,
                answers: ans,
                finalized,
                answeredAt: new Date().toISOString(),
              },
            ],
            revision: revisionRef.current,
          },
        });
        const data = unwrap<SaveResult>(res);
        if (data?.revision) revisionRef.current = data.revision;
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      } finally {
        savingRef.current = false;
      }
    },
    [allColumns, attemptId, saveAsync, section.id],
  );

  // Autosave dengan debounce 2 detik saat ada perubahan jawaban
  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      void saveColumn(colIndexRef.current, answersRef.current, false);
    }, 2000);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [answers, saveColumn]);

  // Pindah kolom / submit saat kolom selesai (timer habis atau kolom terisi penuh)
  const advanceColumn = useCallback(async () => {
    if (isSubmitting) return;

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    const currentCol = colIndexRef.current;
    const currentAns = answersRef.current;

    // 1. Simpan jawaban kolom ini sebagai finalized
    await saveColumn(currentCol, currentAns, true);

    // 2. Jika sudah mencapai kolom terakhir, submit seluruh subtes
    if (currentCol >= totalColumns) {
      setIsSubmitting(true);
      try {
        await submitAsync({
          attemptId,
          sectionId: section.id,
          payload: {
            answers: [
              {
                columnIndex: currentCol,
                digits: allColumns[currentCol - 1],
                answers: currentAns,
                finalized: true,
                answeredAt: new Date().toISOString(),
              },
            ],
          },
        });
        onFinished();
      } catch {
        setSaveStatus("error");
        setIsSubmitting(false);
      }
      return;
    }

    // 3. Berpindah ke kolom berikutnya
    setColumnIndex((c) => c + 1);
    setAnswers([]);
    setColumnTimer(secondsPerColumn);
  }, [
    allColumns,
    attemptId,
    isSubmitting,
    onFinished,
    saveColumn,
    secondsPerColumn,
    section.id,
    submitAsync,
    totalColumns,
  ]);

  // Timer per kolom (60 detik)
  useEffect(() => {
    const timer = setInterval(() => {
      setColumnTimer((prev) => {
        if (prev <= 1) {
          void advanceColumn();
          return secondsPerColumn;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [advanceColumn, columnIndex, secondsPerColumn]);

  // Input jawaban digit (0-9)
  const handleInputDigit = useCallback(
    (d: number) => {
      if (isSubmitting) return;
      if (answersRef.current.length >= totalPairsPerColumn) return;

      setAnswers((prev) => {
        const next = [...prev, d];
        // Jika kolom ini baru saja penuh terisi semua pasangan digit
        if (next.length >= totalPairsPerColumn) {
          setTimeout(() => {
            void advanceColumn();
          }, 50);
        }
        return next;
      });
    },
    [advanceColumn, isSubmitting, totalPairsPerColumn],
  );

  // Backspace untuk menghapus jawaban terakhir
  const handleBackspace = useCallback(() => {
    if (isSubmitting) return;
    setAnswers((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));
  }, [isSubmitting]);

  // Listen keyboard fisik
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        handleInputDigit(Number(e.key));
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleInputDigit, handleBackspace]);

  // Format countdown mm:ss
  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const currentBottomDigit = currentColumnDigits[activePairIndex];
  const currentTopDigit = currentColumnDigits[activePairIndex + 1];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-3 sm:p-6">
      {/* 1. STICKY TOP BAR */}
      <div className="sticky top-0 z-20 flex items-center justify-between gap-4 rounded-2xl border border-divider bg-bg-paper/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="min-w-0">
          <p className="text-xs text-text-secondary">{testName}</p>
          <h2 className="truncate text-base font-bold text-text-primary">
            {t("exam.kraepelin.columnHeader", {
              name: section.name,
              current: columnIndex,
              total: totalColumns,
            })}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {/* Status Save */}
          <span className="hidden text-xs text-text-secondary sm:inline">
            {saveStatus === "saving" && t("exam.kraepelin.saving")}
            {saveStatus === "saved" && (
              <span className="flex items-center gap-1 text-success-main font-medium">
                <Check size={13} /> {t("exam.kraepelin.saved")}
              </span>
            )}
            {saveStatus === "error" && (
              <span className="flex items-center gap-1 text-error-main font-medium">
                <AlertCircle size={13} /> {t("exam.kraepelin.saveError")}
              </span>
            )}
          </span>

          {/* Countdown Waktu Kolom */}
          <div
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold shadow-xs transition-colors ${
              columnTimer <= 10
                ? "border-error-main bg-error-main/10 text-error-main animate-pulse"
                : "border-primary-main/20 bg-primary-main/10 text-primary-main"
            }`}
          >
            <Clock size={16} />
            <span>{formatTimer(columnTimer)}</span>
          </div>

          {/* Selesai / Submit Manual Awal */}
          <DialogConfirmAction
            title={t("exam.kraepelin.finishDialogTitle")}
            description={t("exam.kraepelin.finishDialogDesc")}
            confirmText={t("exam.kraepelin.finishDialogConfirm")}
            cancelText={t("exam.kraepelin.finishDialogCancel")}
            variant="warning"
            onConfirm={advanceColumn}
            trigger={(open: () => void) => (
              <Button
                type="button"
                variant="ghost"
                color="secondary"
                size="sm"
                onClick={open}
                disabled={isSubmitting}
              >
                {t("exam.kraepelin.finishButton")}
              </Button>
            )}
          />
        </div>
      </div>

      {/* 2. PROGRESS BAR KOLOM */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs font-semibold text-text-secondary">
          <span>
            {t("exam.kraepelin.columnProgress", {
              current: columnIndex,
              total: totalColumns,
            })}
          </span>
          <span>
            {t("exam.kraepelin.pairsAnswered", {
              answered: answers.length,
              total: totalPairsPerColumn,
            })}
          </span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-divider"
          role="progressbar"
          aria-valuenow={columnIndex}
          aria-valuemin={1}
          aria-valuemax={totalColumns}
        >
          <div
            className="h-full rounded-full bg-primary-main transition-all duration-300"
            style={{ width: `${(columnIndex / totalColumns) * 100}%` }}
          />
        </div>
      </div>

      {/* 3. WORKSPACE KRAEPELIN */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* KOLOM STRIP PENJUMLAHAN (DARI BAWAH KE ATAS) */}
        <div className="flex flex-col items-center rounded-2xl border border-divider bg-bg-paper p-4 lg:col-span-5">
          <div className="mb-2 text-center text-xs font-semibold text-text-secondary">
            {t("exam.kraepelin.stripHeader")}
          </div>

          <div className="flex h-105 w-full max-w-50 flex-col-reverse overflow-y-auto rounded-xl border border-divider/60 bg-bg-default/40 p-3 shadow-inner scroll-smooth">
            {Array.from({ length: totalPairsPerColumn }, (_, pairIdx) => {
              const bottomDigit = currentColumnDigits[pairIdx];
              const topDigit = currentColumnDigits[pairIdx + 1];
              const answeredValue = answers[pairIdx];
              const isActive = pairIdx === activePairIndex;
              const isPast = pairIdx < activePairIndex;

              return (
                <div
                  key={pairIdx}
                  ref={isActive ? activePairRef : null}
                  className={`relative flex flex-col items-center py-1 transition-all ${
                    isActive
                      ? "rounded-xl bg-primary-main/15 ring-2 ring-primary-main/40"
                      : ""
                  }`}
                >
                  {/* Angka Atas */}
                  <span
                    className={`font-mono text-xl font-bold ${
                      isActive ? "text-primary-main scale-110" : "text-text-primary"
                    }`}
                  >
                    {topDigit}
                  </span>

                  {/* Slot Jawaban di Antara Pasangan */}
                  <div
                    className={`my-1 flex h-7 w-10 items-center justify-center rounded-lg border font-mono text-sm font-extrabold transition-all ${
                      isActive
                        ? "border-primary-main bg-primary-main text-white shadow-md animate-pulse"
                        : isPast
                          ? "border-divider bg-bg-paper text-text-primary"
                          : "border-dashed border-divider bg-transparent text-transparent"
                    }`}
                  >
                    {answeredValue !== undefined ? answeredValue : isActive ? "?" : ""}
                  </div>

                  {/* Angka Bawah (hanya di render di dasar pair 0 agar tidak duplikat visual) */}
                  {pairIdx === 0 && (
                    <span
                      className={`font-mono text-xl font-bold ${
                        isActive
                          ? "text-primary-main scale-110"
                          : "text-text-primary"
                      }`}
                    >
                      {bottomDigit}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* AREA INPUT / DISPLAY PASANGAN AKTIF & NUMPAD */}
        <div className="flex flex-col items-center justify-between rounded-2xl border border-divider bg-bg-paper p-6 lg:col-span-7">
          {/* DISPLAY PASANGAN AKTIF BESAR */}
          <div className="flex w-full flex-col items-center rounded-2xl border border-primary-main/20 bg-primary-main/5 p-6 shadow-xs">
            <span className="text-xs font-semibold text-text-secondary">
              {t("exam.kraepelin.currentPairLabel")}
            </span>

            {activePairIndex < totalPairsPerColumn ? (
              <div className="mt-3 flex items-center gap-4">
                <div className="flex flex-col items-center font-mono text-4xl font-extrabold text-text-primary">
                  <span>{currentTopDigit}</span>
                  <span className="text-xl text-text-secondary">+</span>
                  <span>{currentBottomDigit}</span>
                </div>
                <div className="text-2xl font-bold text-text-secondary">=</div>
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-primary-main bg-bg-paper font-mono text-3xl font-extrabold text-primary-main shadow-inner">
                  ?
                </div>
              </div>
            ) : (
              <div className="mt-3 text-center text-sm font-bold text-success-main">
                {t("exam.kraepelin.columnComplete", { column: columnIndex })}
              </div>
            )}

            <p className="mt-3 text-[11px] text-text-secondary">
              <Trans
                i18nKey="exam.kraepelin.keyboardHint"
                components={{ bold: <strong /> }}
              />
            </p>
          </div>

          {/* NUMPAD VIRTUAL */}
          <div className="mt-6 grid w-full max-w-70 grid-cols-3 gap-2.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleInputDigit(n)}
                disabled={isSubmitting}
                className="flex h-14 items-center justify-center rounded-xl border border-divider bg-bg-default font-mono text-2xl font-bold text-text-primary shadow-xs transition-all hover:border-primary-main hover:bg-primary-main/10 active:scale-95 disabled:opacity-50"
              >
                {n}
              </button>
            ))}

            {/* Backspace */}
            <button
              type="button"
              onClick={handleBackspace}
              disabled={isSubmitting || answers.length === 0}
              className="flex h-14 items-center justify-center rounded-xl border border-divider bg-bg-default text-text-secondary shadow-xs transition-all hover:border-error-main hover:bg-error-main/10 hover:text-error-main active:scale-95 disabled:opacity-50"
              title={t("exam.kraepelin.backspaceTitle")}
            >
              <Delete size={22} />
            </button>

            {/* Angka 0 */}
            <button
              type="button"
              onClick={() => handleInputDigit(0)}
              disabled={isSubmitting}
              className="flex h-14 items-center justify-center rounded-xl border border-divider bg-bg-default font-mono text-2xl font-bold text-text-primary shadow-xs transition-all hover:border-primary-main hover:bg-primary-main/10 active:scale-95 disabled:opacity-50"
            >
              0
            </button>

            {/* Skip / Next Kolom */}
            <button
              type="button"
              onClick={advanceColumn}
              disabled={isSubmitting}
              className="flex h-14 items-center justify-center rounded-xl border border-divider bg-bg-default text-primary-main shadow-xs transition-all hover:border-primary-main hover:bg-primary-main/10 active:scale-95 disabled:opacity-50"
              title={t("exam.kraepelin.nextColumnTitle")}
            >
              <ArrowRight size={22} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
