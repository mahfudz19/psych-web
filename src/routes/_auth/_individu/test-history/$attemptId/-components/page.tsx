import { Link } from "@tanstack/react-router";
import { Route } from "..";
import Card from "../../../../../../components/ui/Card";
import Chip from "../../../../../../components/ui/Chip";
import {
  useGetAttempt,
  useGetAttemptAnswers,
  useGetTestDetail,
} from "../../../portal/-api/tests.query";
import type {
  AttemptAnswerDocument,
  AttemptAnswerItem,
  AttemptResponse,
  KraepelinColumnAnswer,
  StandardItemAnswerItem,
} from "../../../portal/-api/tests.type";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Globe,
  Hash,
  Layers,
  PauseCircle,
  Play,
  RefreshCw,
  Timer,
} from "lucide-react";
import type { PausePolicy } from "../../../../_organization/_admin/test-management/-api/test-definitions.type";

const PAUSE_POLICY_LABEL: Record<PausePolicy, string> = {
  FREE: "Bebas Jeda",
  BETWEEN_SECTIONS_ONLY: "Jeda Antar Subtes",
  NONE: "Tanpa Jeda (Non-stop)",
};

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  SUBMITTED: {
    label: "Terkirim (Submitted)",
    className: "border-success-main/30 bg-success-main/10 text-success-main",
  },
  OPEN: {
    label: "Sedang Berlangsung",
    className: "border-warning-main/30 bg-warning-main/10 text-warning-main",
  },
  AUTO_CLOSED: {
    label: "Ditutup Otomatis",
    className: "border-info-main/30 bg-info-main/10 text-info-main",
  },
};

function isKraepelinItem(
  item: AttemptAnswerItem,
): item is KraepelinColumnAnswer {
  return "columnIndex" in item && Array.isArray(item.digits);
}

function formatDateTime(iso?: string) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "medium",
  });
}

function formatResponseTime(ms?: number) {
  if (typeof ms !== "number" || ms < 0) return null;
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} dtk`;
}

function extractAnswerDisplay(item: StandardItemAnswerItem): string {
  const res = item.response;
  if (res) {
    if (Array.isArray(res.keys) && res.keys.length > 0) {
      return res.keys.join(", ").toUpperCase();
    }
    if (typeof res.text === "string" && res.text.trim() !== "") {
      return res.text;
    }
    if (res.value !== undefined && res.value !== null) {
      return String(res.value);
    }
    if (Array.isArray(res.ranking) && res.ranking.length > 0) {
      return res.ranking.join(" → ");
    }
  }

  // Fallback jika masih memakai field `answer`
  if (Array.isArray(item.answer)) return item.answer.join(", ");
  if (item.answer !== undefined && item.answer !== null) {
    return String(item.answer);
  }

  return "-";
}

const Answer = ({ attemptId }: { attemptId: string }) => {
  const { data, isLoading, isError, refetch } = useGetAttemptAnswers(attemptId);
  const documents = Array.isArray(data?.data)
    ? data.data
    : data?.data
      ? [data.data]
      : [];

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl animate-pulse space-y-6 p-4 sm:p-8">
        <div className="h-8 w-1/3 rounded-lg bg-bg-paper" />
        <div className="h-32 rounded-2xl border border-divider bg-bg-paper" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="h-24 rounded-2xl border border-divider bg-bg-paper" />
          <div className="h-24 rounded-2xl border border-divider bg-bg-paper" />
          <div className="h-24 rounded-2xl border border-divider bg-bg-paper" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-8">
        <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-error-main/20 bg-error-main/10 p-6 text-center">
          <p className="text-sm font-medium text-error-main">
            Gagal memuat detail jawaban tes. Silakan coba lagi nanti.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-error-main px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <RefreshCw size={14} />
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-8">
        <div className="rounded-2xl border border-divider bg-bg-paper p-8 text-center text-sm text-text-secondary">
          Belum ada rekaman jawaban untuk sesi tes ini.
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      {documents.map((doc, docIdx) => {
        const statusInfo = STATUS_BADGE[doc.status] ?? {
          label: doc.status,
          className: "border-divider bg-bg-paper text-text-secondary",
        };

        const rawAnswers = Array.isArray(doc.answers)
          ? doc.answers
          : [doc.answers];
        const isKraepelin =
          rawAnswers.length > 0 && rawAnswers.every(isKraepelinItem);

        // Data Kraepelin
        const sortedKraepelin = isKraepelin
          ? [...(rawAnswers as KraepelinColumnAnswer[])].sort(
              (a, b) => a.columnIndex - b.columnIndex,
            )
          : [];

        const totalKraepelinAnswered = isKraepelin
          ? sortedKraepelin.reduce(
              (acc, col) => acc + (col.answers?.length ?? 0),
              0,
            )
          : 0;

        const finalizedColumns = isKraepelin
          ? sortedKraepelin.filter((col) => col.finalized).length
          : 0;

        // Data Non-Kraepelin (Standard Items)
        const standardAnswers = !isKraepelin
          ? (rawAnswers as StandardItemAnswerItem[])
          : [];

        const timedItems = standardAnswers.filter(
          (i) => typeof i.responseTimeMs === "number",
        );
        const avgResponseMs =
          timedItems.length > 0
            ? Math.round(
                timedItems.reduce(
                  (sum, i) => sum + (i.responseTimeMs ?? 0),
                  0,
                ) / timedItems.length,
              )
            : null;

        return (
          <div key={doc.id} className="space-y-5">
            {/* 1. HEADER & METADATA DOKUMEN JAWABAN */}
            <div className="rounded-2xl border border-divider bg-bg-paper p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-text-primary">
                      Subtes #{docIdx + 1}
                    </h2>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${statusInfo.className}`}
                    >
                      {statusInfo.label}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-text-secondary">
                    Section ID: {doc.sectionId} • Revisi #{doc.revision}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-text-secondary">
                  <Clock size={14} className="text-primary-main" />
                  <span>Terakhir disimpan: {formatDateTime(doc.savedAt)}</span>
                </div>
              </div>

              {/* Ringkasan Statistik */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-divider p-3.5">
                  <div className="flex items-center gap-2 text-xs text-text-secondary">
                    <Layers size={14} className="text-primary-main" />
                    <span>
                      {isKraepelin
                        ? "Total Kolom Terekam"
                        : "Total Soal Dijawab"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold text-text-primary">
                    {isKraepelin
                      ? `${sortedKraepelin.length} Kolom`
                      : `${standardAnswers.length} Butir`}
                  </p>
                </div>

                <div className="rounded-xl border border-divider p-3.5">
                  <div className="flex items-center gap-2 text-xs text-text-secondary">
                    {isKraepelin ? (
                      <>
                        <Hash size={14} className="text-primary-main" />
                        <span>Total Jawaban Diisi</span>
                      </>
                    ) : (
                      <>
                        <Timer size={14} className="text-primary-main" />
                        <span>Rata-rata Waktu Jawab</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1.5 text-lg font-bold text-text-primary">
                    {isKraepelin
                      ? `${totalKraepelinAnswered} Hitungan`
                      : avgResponseMs !== null
                        ? formatResponseTime(avgResponseMs)
                        : "-"}
                  </p>
                </div>

                <div className="rounded-xl border border-divider p-3.5">
                  <div className="flex items-center gap-2 text-xs text-text-secondary">
                    <FileCheck2 size={14} className="text-primary-main" />
                    <span>Status Finalisasi</span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold text-text-primary">
                    {isKraepelin
                      ? `${finalizedColumns} / ${sortedKraepelin.length} Kolom`
                      : statusInfo.label}
                  </p>
                </div>
              </div>
            </div>

            {/* 2A. TAMPILAN KHUSUS KRAEPELIN */}
            {isKraepelin && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {sortedKraepelin.map((col) => {
                  const maxPairs = Math.max(0, (col.digits?.length ?? 0) - 1);
                  const answeredLen = col.answers?.length ?? 0;

                  let correctCount = 0;
                  for (let i = 0; i < answeredLen; i++) {
                    if (i + 1 < col.digits.length) {
                      const expected = (col.digits[i] + col.digits[i + 1]) % 10;
                      if (col.answers[i] === expected) {
                        correctCount++;
                      }
                    }
                  }

                  return (
                    <div
                      key={col.columnIndex}
                      className="space-y-3 rounded-2xl border border-divider bg-bg-paper p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-main/10 text-xs font-bold text-primary-main">
                            #{col.columnIndex}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-text-primary">
                              Kolom {col.columnIndex}
                            </p>
                            <p className="text-[11px] text-text-secondary">
                              {new Date(col.answeredAt).toLocaleTimeString(
                                "id-ID",
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {answeredLen > 0 ? (
                            <span className="rounded-lg bg-success-main/10 px-2.5 py-1 text-xs font-semibold text-success-main">
                              Benar {correctCount}/{answeredLen}
                            </span>
                          ) : (
                            <span className="rounded-lg border border-divider px-2.5 py-1 text-xs text-text-secondary">
                              Kosong (0/{maxPairs})
                            </span>
                          )}
                          {col.finalized && (
                            <CheckCircle2
                              size={16}
                              className="text-success-main"
                            />
                          )}
                        </div>
                      </div>

                      {answeredLen > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {col.answers.map((ans, idx) => {
                            const expected =
                              idx + 1 < col.digits.length
                                ? (col.digits[idx] + col.digits[idx + 1]) % 10
                                : null;
                            const isCorrect =
                              expected !== null && ans === expected;

                            return (
                              <span
                                key={idx}
                                title={
                                  expected !== null
                                    ? `${col.digits[idx]} + ${col.digits[idx + 1]} = ${expected}`
                                    : undefined
                                }
                                className={`inline-flex h-6 min-w-6 items-center justify-center rounded border px-1.5 font-mono text-xs font-semibold ${
                                  isCorrect
                                    ? "border-success-main/30 bg-success-main/10 text-success-main"
                                    : "border-error-main/30 bg-error-main/10 text-error-main"
                                }`}
                              >
                                {ans}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs italic text-text-secondary">
                          Tidak ada jawaban diisi pada kolom ini.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* 2B. TAMPILAN SUBTES NON-KRAEPELIN (Choice, Yes/No, Text, Ranking) */}
            {!isKraepelin && standardAnswers.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {standardAnswers.map((item, idx) => {
                  const displayValue = extractAnswerDisplay(item);
                  const formattedTime = formatResponseTime(
                    item.responseTimeMs || 0,
                  );

                  return (
                    <div
                      key={`${item.itemId}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-divider bg-bg-paper px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary">
                          Soal #{item.itemOrder ?? idx + 1}
                        </p>
                        <p className="truncate font-mono text-[11px] text-text-secondary">
                          {item.itemId}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {formattedTime && (
                          <span className="text-[11px] text-text-secondary">
                            {formattedTime}
                          </span>
                        )}
                        <span className="rounded-lg border border-primary-main/30 bg-primary-main/10 px-2.5 py-1 font-mono text-xs font-bold text-primary-main">
                          {displayValue}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const NAVIGATION_POLICY_LABEL: Record<string, string> = {
  FREE: "Navigasi Bebas",
  FORWARD_ONLY: "Maju Saja (Tidak Bisa Kembali)",
};

function formatDuration(seconds: number | null, fallbackMinutes?: number) {
  if (seconds && seconds > 0) {
    const mins = Math.round(seconds / 60);
    return `${mins} menit`;
  }
  if (fallbackMinutes && fallbackMinutes > 0) {
    return `${fallbackMinutes} menit`;
  }
  return "Tanpa batas waktu";
}

interface TestDefinitionsProps {
  testId: string;
  onStartAttempt?: (testId: string) => void;
  onResumeAttempt?: (attemptId: string) => void;
  onBack?: () => void;
  isStarting?: boolean;
}

const TestDefinitions = (props: TestDefinitionsProps) => {
  const {
    testId,
    onStartAttempt,
    onResumeAttempt,
    onBack,
    isStarting = false,
  } = props;
  const { data, isLoading, isError, refetch } = useGetTestDetail(testId);
  const testDefinition = data?.data;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl animate-pulse space-y-6 p-4 sm:p-8">
        <div className="h-5 w-28 rounded-lg bg-bg-paper" />
        <div className="space-y-4 rounded-2xl border border-divider bg-bg-paper p-6">
          <div className="flex gap-2">
            <div className="h-6 w-24 rounded-full bg-divider/40" />
            <div className="h-6 w-32 rounded-full bg-divider/40" />
          </div>
          <div className="h-8 w-1/2 rounded-lg bg-divider/40" />
          <div className="h-16 w-full rounded-lg bg-divider/30" />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 rounded-2xl border border-divider bg-bg-paper"
            />
          ))}
        </div>
        <div className="h-44 rounded-2xl border border-divider bg-bg-paper" />
      </div>
    );
  }

  if (isError || !testDefinition) {
    return (
      <div className="mx-auto max-w-4xl p-4 sm:p-8">
        <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-error-main/20 bg-error-main/10 p-6 text-center">
          <p className="text-sm font-medium text-error-main">
            Gagal memuat detail definisi tes. Silakan coba lagi nanti.
          </p>
          <div className="flex items-center justify-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="rounded-xl border border-divider bg-bg-paper px-4 py-2 text-xs font-semibold text-text-primary hover:bg-divider/20"
              >
                Kembali
              </button>
            )}
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-error-main px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <RefreshCw size={14} />
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sections = [...(testDefinition.sections ?? [])].sort(
    (a, b) => a.order - b.order,
  );

  const hasActiveAttempt =
    testDefinition.myAttempt &&
    testDefinition.myAttempt.status !== "COMPLETED" &&
    testDefinition.myAttempt.status !== "SUBMITTED";

  return (
    <>
      {/* Navigasi Kembali */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
        >
          <ArrowLeft size={16} />
          Kembali ke Katalog Tes
        </button>
      )}

      {/* 1. HEADER & DESKRIPSI TES */}
      <div className="overflow-hidden rounded-2xl border border-divider bg-bg-paper p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary-main/10 px-3 py-1 text-xs font-bold tracking-wide text-primary-main">
                {testDefinition.code}
              </span>
              <span className="rounded-full border border-divider px-3 py-1 text-xs font-medium text-text-secondary">
                {testDefinition.category.replace(/_/g, " ")}
              </span>
              <span className="rounded-full border border-divider px-2.5 py-1 text-[11px] font-mono text-text-secondary">
                v{testDefinition.version}
              </span>
            </div>

            <div>
              <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
                {testDefinition.name}
              </h1>
              {testDefinition.shortName &&
                testDefinition.shortName !== testDefinition.name && (
                  <p className="text-sm text-text-secondary">
                    Nama singkat: {testDefinition.shortName}
                  </p>
                )}
            </div>

            {testDefinition.description && (
              <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
                {testDefinition.description}
              </p>
            )}
          </div>

          {testDefinition.thumbnailUrl && (
            <img
              src={testDefinition.thumbnailUrl}
              alt={testDefinition.name}
              className="h-24 w-24 shrink-0 rounded-2xl border border-divider object-cover sm:h-28 sm:w-28"
            />
          )}
        </div>
      </div>

      {/* 2. RINGKASAN METRIK UTAMA */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-divider bg-bg-paper p-4">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Clock size={15} className="text-primary-main" />
            <span>Estimasi Durasi</span>
          </div>
          <p className="mt-2 text-base font-bold text-text-primary">
            {formatDuration(
              testDefinition.totalDurationSeconds,
              testDefinition.estimatedMinutes,
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-divider bg-bg-paper p-4">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Layers size={15} className="text-primary-main" />
            <span>Jumlah Subtes</span>
          </div>
          <p className="mt-2 text-base font-bold text-text-primary">
            {sections.length} Subtes
          </p>
        </div>

        <div className="rounded-2xl border border-divider bg-bg-paper p-4">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <FileText size={15} className="text-primary-main" />
            <span>Total Soal</span>
          </div>
          <p className="mt-2 text-base font-bold text-text-primary">
            {testDefinition.totalItems > 0
              ? `${testDefinition.totalItems} Butir`
              : "Dinamis / Kolom"}
          </p>
        </div>

        <div className="rounded-2xl border border-divider bg-bg-paper p-4">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <PauseCircle size={15} className="text-primary-main" />
            <span>Kebijakan Jeda</span>
          </div>
          <p className="mt-2 text-sm font-bold text-text-primary">
            {PAUSE_POLICY_LABEL[testDefinition.pausePolicy] ??
              testDefinition.pausePolicy}
          </p>
        </div>
      </div>

      {/* 3. PETUNJUK UMUM TES */}
      {testDefinition.instructions && (
        <div className="space-y-2.5 rounded-2xl border border-primary-main/20 bg-primary-main/5 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-primary-main">
              <BookOpen size={17} />
              Petunjuk Umum Pengerjaan
            </h2>
            <span className="inline-flex items-center gap-1 text-xs uppercase text-text-secondary">
              <Globe size={13} />
              {testDefinition.language}
            </span>
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-text-primary">
            {testDefinition.instructions}
          </p>
        </div>
      )}

      {/* 4. DAFTAR SUBTES (SECTIONS) */}
      <div className="space-y-3 rounded-2xl border border-divider bg-bg-paper p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-text-primary">
            Struktur Subtes ({sections.length})
          </h2>
        </div>

        {sections.length === 0 ? (
          <p className="text-sm italic text-text-secondary">
            Belum ada subtes yang terdaftar.
          </p>
        ) : (
          <div className="divide-y divide-divider">
            {sections.map((sec) => (
              <div
                key={sec.id}
                className="flex flex-col justify-between gap-2 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-main/10 text-xs font-bold text-primary-main">
                    {sec.order}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      {sec.name}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {NAVIGATION_POLICY_LABEL[sec.navigationPolicy] ??
                        sec.navigationPolicy}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pl-10 text-xs text-text-secondary sm:pl-0">
                  {sec.itemCount > 0 && (
                    <span className="rounded-lg border border-divider px-2.5 py-1">
                      {sec.itemCount} soal
                    </span>
                  )}
                  <span className="rounded-lg border border-divider px-2.5 py-1">
                    {formatDuration(sec.timeLimitSeconds)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. ACTION BAR (MULAI / LANJUTKAN TES) */}
      {(onStartAttempt || onResumeAttempt) && (
        <div className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-divider bg-bg-paper p-5 sm:flex-row sm:items-center">
          <div className="text-xs text-text-secondary sm:text-sm">
            {hasActiveAttempt ? (
              <span>
                Anda memiliki sesi tes yang sedang berlangsung (Status:{" "}
                <strong className="text-text-primary">
                  {testDefinition.myAttempt?.status}
                </strong>
                ).
              </span>
            ) : (
              <span>
                Pastikan koneksi internet stabil dan Anda siap sebelum memulai
                tes.
              </span>
            )}
          </div>

          {hasActiveAttempt && onResumeAttempt ? (
            <button
              type="button"
              onClick={() => onResumeAttempt(testDefinition.myAttempt!.id)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-main px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Play size={16} />
              Lanjutkan Tes
            </button>
          ) : (
            onStartAttempt && (
              <button
                type="button"
                disabled={isStarting}
                onClick={() => onStartAttempt(testDefinition.id)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-main px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {isStarting ? "Mempersiapkan..." : "Mulai Tes Sekarang"}
                <ArrowRight size={16} />
              </button>
            )
          )}
        </div>
      )}
    </>
  );
};

export default function HistoryDetailPage() {
  const { attemptId } = Route.useParams();
  const { data, isLoading, isError } = useGetAttempt(attemptId);
  const attempt = data?.data;

  if (isLoading) {
    return (
      <div className="p-8 max-w-6xl mx-auto animate-pulse space-y-6">
        <div className="h-8 bg-bg-paper rounded w-1/3"></div>
        <div className="h-32 bg-bg-paper rounded-xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-24 bg-bg-paper rounded-xl"></div>
          <div className="h-24 bg-bg-paper rounded-xl"></div>
          <div className="h-24 bg-bg-paper rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (isError || !attempt) {
    return (
      <div className="p-8 max-w-6xl mx-auto text-center space-y-4">
        <div className="p-6 bg-error-main/10 border border-error-main/20 rounded-xl text-error-main max-w-md mx-auto">
          Gagal memuat detail riwayat tes. Silakan coba lagi nanti.
        </div>
      </div>
    );
  }

  // Ringkasan kalkulasi
  const totalItems = attempt.sections.reduce(
    (acc, sec) => acc + sec.itemCount,
    0,
  );
  const totalAnswered = attempt.sections.reduce(
    (acc, sec) => acc + sec.answeredCount,
    0,
  );
  const overallProgress =
    totalItems > 0 ? Math.round((totalAnswered / totalItems) * 100) : 0;

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8 bg-bg-default text-text-primary min-h-screen">
      {/* HEADER PAGE */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-divider pb-6">
        <div>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-main/10 text-primary-main border border-primary-main/20">
              Attempt #{attempt.attemptNumber}
            </span>
            <span className="text-xs text-text-secondary font-mono">
              Code: {attempt.testCode} (v{attempt.testVersion})
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-1">
            {attempt.testName}
          </h1>
        </div>

        {/* Status Badge */}
        <div className="text-right">
          <Link
            to="/portal"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-bold text-text-secondary bg-divider/20 hover:bg-divider/40 transition-colors w-fit"
          >
            &larr; Kembali ke history
          </Link>
          <br />
          <StatusBadge status={attempt.status} />
        </div>
      </div>

      {/* OVERVIEW STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 space-y-1">
          <p className="text-xs font-medium uppercase text-text-secondary">
            Total Subtes
          </p>
          <p className="text-2xl font-bold">
            {attempt.sections.length} Section
          </p>
        </Card>
        <Card className="p-5 space-y-1">
          <p className="text-xs font-medium uppercase text-text-secondary">
            Soal Terjawab
          </p>
          <p className="text-2xl font-bold">
            {totalAnswered}{" "}
            <span className="text-sm font-normal text-text-secondary">
              / {totalItems} Soal
            </span>
          </p>
        </Card>
        <Card className="p-5 space-y-1">
          <p className="text-xs font-medium uppercase text-text-secondary">
            Kemajuan Keseluruhan
          </p>
          <div className="flex items-center gap-3">
            <p className="text-2xl font-bold">{overallProgress}%</p>
            <div className="flex-1 bg-bg-default h-2.5 rounded-full overflow-hidden border border-divider">
              <div
                className="bg-primary-main h-full rounded-full transition-all duration-300"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* METADATA WAKTU */}
      <Card className="p-4 flex flex-wrap gap-6 text-xs text-text-secondary">
        <div>
          <span className="font-semibold text-text-primary">Waktu Mulai:</span>{" "}
          {attempt.startedAt ? formatDate(attempt.startedAt) : "-"}
        </div>
        <div>
          <span className="font-semibold text-text-primary">
            Waktu Selesai:
          </span>{" "}
          {attempt.completedAt ? formatDate(attempt.completedAt) : "-"}
        </div>
      </Card>

      {/* SECTIONS LIST */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight">
          Rincian Subtes (Sections)
        </h2>
        <div className="grid grid-cols-1 gap-4">
          {attempt.sections
            .sort((a, b) => a.order - b.order)
            .map((section) => {
              const secProgress =
                section.itemCount > 0
                  ? Math.round(
                      (section.answeredCount / section.itemCount) * 100,
                    )
                  : 0;

              return (
                <Card
                  key={section.sectionId}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-primary-main/30 transition-colors"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-text-secondary px-2 py-0.5 rounded bg-bg-default border border-divider">
                        #{section.order}
                      </span>
                      <h3 className="font-semibold text-base">
                        {section.name}
                      </h3>
                      <span className="text-xs text-text-disabled">
                        ({section.code})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary pt-1">
                      <span>
                        Waktu Per Subtes:{" "}
                        <strong className="text-text-primary">
                          {section.timeLimitSeconds
                            ? `${Math.floor(section.timeLimitSeconds / 60)} menit`
                            : "Tidak Ada Batas"}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>
                        Navigasi:{" "}
                        <strong className="text-text-primary capitalize">
                          {section.navigationPolicy.toLowerCase()}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Progress & Status */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-60">
                    <div className="w-full sm:w-36 space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-text-secondary">Terjawab</span>
                        <span className="font-medium">
                          {section.answeredCount}/{section.itemCount}
                        </span>
                      </div>
                      <div className="w-full bg-bg-default h-2 rounded-full overflow-hidden border border-divider">
                        <div
                          className="bg-primary-main h-full transition-all duration-300"
                          style={{ width: `${secProgress}%` }}
                        />
                      </div>
                    </div>

                    <SectionStatusBadge status={section.status} />
                  </div>
                </Card>
              );
            })}
        </div>
      </div>

      <TestDefinitions testId={attempt.testId} />
      <Answer attemptId={attempt.id} />
    </div>
  );
}

// Component helper untuk status badge attempt
function StatusBadge({ status }: { status: string }) {
  const isCompleted = status === "COMPLETED";
  const isInProgress = status === "IN_PROGRESS";

  return (
    <Chip
      variant="contained"
      color={isCompleted ? "success" : isInProgress ? "warning" : "info"}
    >
      {status}
    </Chip>
  );
}

// Component helper untuk status badge section
function SectionStatusBadge({
  status,
}: {
  status: AttemptResponse["sections"][number]["status"];
}) {
  const styles = {
    COMPLETED: "success",
    IN_PROGRESS: "warning",
    EXPIRED: "error",
    NOT_STARTED: "neutral",
    STIMULUS_IN_PROGRESS: "warning",
  } as const;

  return <Chip color={styles[status]}>{status.replace("_", " ")}</Chip>;
}

// Utility format tanggal
function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return dateStr;
  }
}
