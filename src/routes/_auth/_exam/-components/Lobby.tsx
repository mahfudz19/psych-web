import { ArrowRight, BookOpen, Lightbulb } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import type {
  AttemptSection,
  AttemptState,
  SectionRun,
} from "../-api/exam.types";
import { formatLimit, unwrap } from "../-api/exam.types";
import type { StimulusPhase } from "../../_organization/_admin/test-management/$testId/-components/SectionForm";
import Button from "../../../../components/ui/Button";

interface LobbyProps {
  attemptId: string;
  attempt: AttemptState;
  run: SectionRun | null;
  setRun: Dispatch<SetStateAction<SectionRun | null>>;
}

import { AlertCircle, Check, ChevronRight, Clock } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useGetTestSection } from "../../_organization/_admin/test-management/-api/test-definitions.query";
import { useFinishAttempt, useStartSection } from "../-api/exam.api";
import { useNavigate } from "@tanstack/react-router";

interface SectionListProps {
  attempt: AttemptState;
  nextSection: AttemptSection | null;
  resuming: AttemptSection | null;
}

function normalizeRun(data: SectionRun): SectionRun {
  return {
    section: {
      ...data.section,
      instructions: data.section.instructions ?? null,
      examples: data.section.examples ?? [],
      showExamplesFirst: data.section.showExamplesFirst ?? true,
      deadlineAt: data.section.deadlineAt ?? null,
      stimulusDeadlineAt: data.section.stimulusDeadlineAt ?? null,
      serverTime: data.section.serverTime ?? null,
    },
    items: data.items.map((it) => ({
      ...it,
      content: {
        text: it.content?.text ?? null,
        images: it.content?.images ?? [],
        audioUrl: it.content?.audioUrl ?? null,
      },
      options: it.options ?? [],
      constraints: it.constraints ?? {},
    })),
    answers: data.answers ?? [],
  };
}

const SectionList = ({ attempt, nextSection, resuming }: SectionListProps) => {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  const sections = [...attempt.sections].sort((a, b) => a.order - b.order);
  const activeSectionId = resuming?.sectionId ?? nextSection?.sectionId;
  useEffect(() => {
    const container = scrollRef.current;
    const activeEl = activeRef.current;
    if (!container || !activeEl) return;

    const frameId = requestAnimationFrame(() => {
      const targetLeft =
        activeEl.offsetLeft -
        container.clientWidth / 2 +
        activeEl.clientWidth / 2;

      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
    });

    return () => cancelAnimationFrame(frameId);
  }, [activeSectionId, sections.length]);

  return (
    <div className="relative w-full">
      {/* EFFECT BLUR GRADIENT KIRI */}
      <div className="pointer-events-none absolute left-0 top-0 bottom-0 z-10 w-8 bg-linear-to-r from-bg-default to-transparent" />

      {/* EFFECT BLUR GRADIENT KANAN */}
      <div className="pointer-events-none absolute right-0 top-0 bottom-0 z-10 w-8 bg-linear-to-l from-bg-default to-transparent" />

      {/* HORIZONTAL STEPPER CONTAINER */}
      <div
        ref={scrollRef}
        className="no-scrollbar relative flex items-center gap-1 overflow-x-auto px-3 py-1 snap-x snap-proximity"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {sections.map((s, index) => {
          const isCurrent = activeSectionId === s.sectionId;
          const isCompleted = s.status === "COMPLETED";
          const isExpired = s.status === "EXPIRED";
          const isInProgress = s.status === "IN_PROGRESS";
          const isStimulusInProgress = s.status === "STIMULUS_IN_PROGRESS";

          return (
            <div
              key={s.sectionId}
              ref={isCurrent ? activeRef : null}
              className="flex gap-1 shrink-0 items-center snap-center"
            >
              {/* STEP CARD ITEM */}
              <div
                className={`relative flex w-64 flex-col gap-3 rounded-2xl border p-4 transition-all duration-200 ${
                  isCurrent
                    ? "border-primary-main bg-bg-paper shadow-md shadow-primary-main/10 ring-2 ring-primary-main/20"
                    : isCompleted
                      ? "border-divider bg-bg-paper/60 opacity-90"
                      : isExpired
                        ? "border-error-main/30 bg-error-main/5"
                        : "border-divider bg-bg-paper/40"
                }`}
              >
                {/* TOP ROW: NUMBER BADGE & STATUS */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {/* NODE ICON / NUMBER */}
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-transform ${
                        isCompleted
                          ? "bg-success-main text-white"
                          : isCurrent
                            ? "bg-primary-main text-primary-contrast shadow-sm scale-110"
                            : isExpired
                              ? "bg-error-main text-white"
                              : "bg-divider/60 text-text-secondary"
                      }`}
                    >
                      {isCompleted ? (
                        <Check size={14} strokeWidth={3} />
                      ) : isExpired ? (
                        <AlertCircle size={14} />
                      ) : (
                        s.order
                      )}
                    </div>

                    <span className="text-[11px] font-semibold uppercase tracking-wider text-text-disabled">
                      {t("exam.lobby.subtestLabel", { order: s.order })}
                    </span>
                  </div>

                  {/* ACTIVE INDICATOR BADGE */}
                  {isCurrent && (
                    <span className="flex items-center gap-1 rounded-full bg-primary-main/10 px-2 py-0.5 text-[10px] font-bold text-primary-main">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary-main" />
                      {isStimulusInProgress
                        ? t("exam.lobby.statusStimulus")
                        : isInProgress
                          ? t("exam.lobby.statusInProgress")
                          : t("exam.lobby.statusNext")}
                    </span>
                  )}
                </div>

                {/* MIDDLE ROW: TITLE & METRICS */}
                <div className="space-y-1">
                  <h4
                    className={`line-clamp-1 text-sm font-bold ${
                      isCurrent ? "text-primary-main" : "text-text-primary"
                    }`}
                    title={s.name}
                  >
                    {s.name}
                  </h4>
                  <div className="flex items-center gap-2 text-[11px] text-text-secondary">
                    <span>
                      {s.itemCount === 0 && s.code.includes("KRAEPELIN")
                        ? t("exam.lobby.kraepelinColumns")
                        : t("exam.lobby.itemsCount", { count: s.itemCount })}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock size={11} />
                      {formatLimit(s.timeLimitSeconds, t)}
                    </span>
                  </div>
                </div>

                {/* BOTTOM ROW: POLICY BADGE (IF ANY) */}
                {s.navigationPolicy === "FORWARD_ONLY" && (
                  <div className="w-fit rounded-md bg-warning-main/10 px-1.5 py-0.5 text-[10px] font-medium text-warning-main">
                    {t("exam.lobby.forwardOnlyBadge")}
                  </div>
                )}
              </div>

              {/* CONNECTOR ARROW / LINE BETWEEN STEPS */}
              {index < sections.length - 1 && (
                <div className="flex h-full items-center justify-center text-text-disabled/40">
                  <ChevronRight size={18} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const NextSection = (props: { testId: string; sectionId: string }) => {
  const { t } = useTranslation();
  const { sectionId, testId } = props;
  const { data, isLoading } = useGetTestSection(testId, sectionId);
  const section = data?.data;

  if (isLoading) {
    return (
      <div className="my-4 h-32 w-full animate-pulse rounded-2xl bg-divider/20" />
    );
  }

  if (!section) return null;

  return (
    <div className="my-6 flex flex-col gap-6">
      {/* 1. PETUNJUK PENGERJAAN */}
      {section.instructions && (
        <div className="space-y-2 rounded-2xl border border-primary-main/20 bg-primary-main/5 p-4 sm:p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-primary-main">
            <BookOpen size={16} />
            {t("exam.lobby.instructions")}
          </h3>
          <p className="whitespace-pre-line text-sm leading-relaxed text-text-primary">
            {section.instructions}
          </p>
        </div>
      )}

      {/* 2. CONTOH SOAL (Jika showExamplesFirst = true) */}
      {section.showExamplesFirst &&
        section.examples &&
        section.examples.length > 0 && (
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-text-primary">
              <Lightbulb size={16} className="text-warning-main" />
              {t("exam.lobby.examples")}
            </h3>

            {section.examples.map((ex, idx: number) => {
              const questionText = ex.content?.text;
              const singleQuestionImg =
                ex.content?.imageUrl ?? ex.content?.imgUrl;
              const questionImages = [
                ...(singleQuestionImg
                  ? [{ label: "", url: singleQuestionImg }]
                  : []),
                ...(ex.content?.images ?? []),
              ].filter((img) => Boolean(img.url));

              const hasOptions =
                Array.isArray(ex.options) && ex.options.length > 0;
              const hasImageOptions =
                hasOptions &&
                ex.options!.some((o) => Boolean(o.imageUrl ?? o.imgUrl));

              const formattedAnswer = Array.isArray(ex.answer)
                ? ex.answer.join(", ")
                : ex.answer;

              return (
                <div
                  key={idx}
                  className="space-y-4 rounded-2xl border border-divider bg-bg-paper/50 p-4 sm:p-5"
                >
                  {/* Pertanyaan Contoh Soal (Teks) */}
                  {questionText && (
                    <p className="whitespace-pre-line text-sm font-medium text-text-primary">
                      {questionText}
                    </p>
                  )}

                  {/* Pertanyaan Contoh Soal (Gambar, jika ada) */}
                  {questionImages.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {questionImages.map((img, imgIdx) => (
                        <figure
                          key={img.assetId || imgIdx}
                          className="flex flex-col items-center gap-1 rounded-xl border border-divider bg-white p-2"
                        >
                          <img
                            src={img.url}
                            alt={
                              img.label ||
                              t("exam.lobby.imageAltFallback", {
                                index: imgIdx + 1,
                              })
                            }
                            className="max-h-40 object-contain"
                          />
                          {img.label && (
                            <figcaption className="text-[11px] font-bold text-text-secondary">
                              {img.label}
                            </figcaption>
                          )}
                        </figure>
                      ))}
                    </div>
                  )}

                  {/* KONDISI A: Pilihan Ganda (Teks maupun Gambar) */}
                  {hasOptions && (
                    <div
                      className={
                        hasImageOptions
                          ? "grid grid-cols-2 gap-2.5 sm:grid-cols-5"
                          : "flex flex-col gap-2"
                      }
                    >
                      {ex.options?.map((opt, optIdx) => {
                        const optImage = opt.imageUrl ?? opt.imgUrl;
                        const isCorrect = Array.isArray(ex.answer)
                          ? ex.answer.includes(opt.key)
                          : ex.answer === opt.key;

                        return (
                          <div
                            key={`${opt.key}-${optIdx}`}
                            className={`flex gap-2.5 rounded-xl border p-2.5 text-sm transition-colors ${
                              hasImageOptions
                                ? "flex-col items-center justify-between text-center"
                                : "items-center px-3 py-2"
                            } ${
                              isCorrect
                                ? "border-success-main bg-success-main/10 font-semibold text-success-main"
                                : "border-divider bg-bg-paper/40 text-text-secondary"
                            }`}
                          >
                            {optImage && (
                              <div className="flex h-20 w-full items-center justify-center rounded-lg bg-white p-1.5">
                                <img
                                  src={optImage}
                                  alt={
                                    opt.label ||
                                    t("exam.lobby.optionAltFallback", {
                                      key: opt.key,
                                    })
                                  }
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                            )}

                            <div className="flex items-center gap-2">
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold uppercase ${
                                  isCorrect
                                    ? "border-success-main bg-success-main text-white"
                                    : "border-divider bg-bg-paper text-text-primary"
                                }`}
                              >
                                {opt.key}
                              </span>
                              {opt.label && <span>{opt.label}</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* KONDISI B: Isian Singkat / Jawaban Langsung */}
                  {!hasOptions && formattedAnswer && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-success-main/40 bg-success-main/10 px-3.5 py-2.5 text-sm">
                      <span className="text-xs font-medium text-text-secondary">
                        {t("exam.lobby.answerLabel")}
                      </span>
                      <span className="font-semibold text-success-main">
                        {formattedAnswer}
                      </span>
                    </div>
                  )}

                  {/* Penjelasan Contoh Soal */}
                  {ex.explanation && (
                    <div className="rounded-xl bg-info-main/10 p-3 text-xs leading-relaxed text-info-main">
                      <span className="font-bold">
                        {t("exam.lobby.explanationLabel")}
                      </span>
                      {ex.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
    </div>
  );
};

const FinishButton = (props: { attemptId: string }) => {
  const { t } = useTranslation();
  const { attemptId } = props;
  const navigate = useNavigate();
  const [finishError, setFinishError] = useState<string | null>(null);
  const { mutateAsync: finishAsync, isPending: finishing } = useFinishAttempt();

  const onFinish = async () => {
    if (!attemptId) return;
    setFinishError(null);
    try {
      await finishAsync(attemptId);
      navigate({
        to: "/test-history/$attemptId",
        params: { attemptId },
      } as any);
    } catch {
      setFinishError(t("exam.lobby.finishError"));
    }
  };

  return (
    <>
      <h2 className="text-lg font-bold text-text-primary">
        {t("exam.lobby.allDoneTitle")}
      </h2>
      <p className="mx-auto max-w-md text-sm leading-relaxed text-text-secondary">
        {t("exam.lobby.allDoneDesc")}
      </p>
      {finishError && <p className="text-sm text-error-main">{finishError}</p>}
      <Button
        type="button"
        onClick={onFinish}
        disabled={finishing}
        loading={finishing}
      >
        {finishing ? t("exam.lobby.finishing") : t("exam.lobby.finishTest")}
      </Button>
    </>
  );
};

const StartButton = (props: {
  attemptId: string;
  attempt: AttemptState;
  nextSection: AttemptSection | null;
  resuming: AttemptSection | null;
  isTryAgain?: boolean;
  run: SectionRun | null;
  setRun: Dispatch<SetStateAction<SectionRun | null>>;
}) => {
  const { t } = useTranslation();
  const { isTryAgain, attemptId, attempt, nextSection, run, resuming, setRun } =
    props;
  const [startError, setStartError] = useState<string | null>(null);
  const { mutateAsync: startSectionAsync, isPending: starting } =
    useStartSection();

  const onStart = useCallback(
    async (sectionId: string) => {
      if (!attemptId) return;
      setStartError(null);
      try {
        const res = await startSectionAsync({ attemptId, sectionId });
        const data = unwrap<
          SectionRun & {
            stimulusPhase?: StimulusPhase | null;
            stimulusDeadlineAt?: string | null;
          }
        >(res);
        if (!data?.section) {
          throw new Error("Bentuk respons subtes tidak dikenali");
        }
        // Backend returns stimulusPhase at root level during STIMULUS_IN_PROGRESS
        const stimulusPhase =
          data.stimulusPhase ?? data.section.stimulusPhase ?? null;
        const stimulusDeadlineAt =
          data.stimulusDeadlineAt ?? data.section.stimulusDeadlineAt ?? null;
        const normalized = normalizeRun({
          ...data,
          section: {
            ...data.section,
            stimulusPhase,
            stimulusDeadlineAt,
          },
          items: data.items ?? [],
          answers: data.answers ?? [],
        });

        setRun(normalized);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
        setStartError(t("exam.lobby.startError"));
      }
    },
    [attemptId, startSectionAsync, setRun, t],
  );

  const resumedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!attempt || attempt.status !== "IN_PROGRESS" || run) return;
    const open = attempt.sections.find(
      (s) => s.status === "IN_PROGRESS" || s.status === "STIMULUS_IN_PROGRESS",
    );
    if (!open || resumedRef.current.has(open.sectionId)) return;
    resumedRef.current.add(open.sectionId);
    void onStart(open.sectionId);
  }, [attempt, run, onStart]);
  if (isTryAgain) {
    if (!resuming) return <></>;
    return (
      <>
        {startError && (
          <div className="flex items-center justify-between gap-3 text-xs text-error-main">
            <span>{startError}</span>
            <Button
              type="button"
              onClick={() => onStart(resuming.sectionId)}
              disabled={starting}
              className="shrink-0 font-bold hover:underline"
            >
              {t("exam.lobby.retry")}
            </Button>
          </div>
        )}
      </>
    );
  }

  if (!nextSection) return <></>;
  return (
    <>
      {startError && <p className="text-sm text-error-main">{startError}</p>}
      <Button
        type="button"
        onClick={() => onStart(nextSection.sectionId)}
        disabled={starting}
        loading={starting}
        endIcon={<ArrowRight size={16} />}
      >
        {t("exam.lobby.startSubtest")}
      </Button>
    </>
  );
};

export default function Lobby(props: LobbyProps) {
  const { t } = useTranslation();
  const { attemptId, attempt, run, setRun } = props;

  const sections = [...attempt.sections].sort((a, b) => a.order - b.order);
  const resuming =
    sections.find(
      (s) => s.status === "IN_PROGRESS" || s.status === "STIMULUS_IN_PROGRESS",
    ) ?? null;
  const nextSection = resuming
    ? null
    : (sections.find((s) => s.status === "NOT_STARTED") ?? null);
  const allDone = sections.every(
    (s) => s.status === "COMPLETED" || s.status === "EXPIRED",
  );

  return (
    <>
      {/* DAFTAR SUBTES */}
      <SectionList
        attempt={attempt}
        nextSection={nextSection}
        resuming={resuming}
      />

      {/* MEMULIHKAN SUBTES YANG SEDANG BERJALAN */}
      {resuming && (
        <div className="space-y-3 rounded-3xl border border-divider bg-bg-paper p-6">
          <p className="text-sm font-bold text-text-primary">
            {t("exam.lobby.resumingTitle", { name: resuming.name })}
          </p>
          <p className="text-xs leading-relaxed text-text-secondary">
            {t("exam.lobby.resumingDesc")}
          </p>

          <StartButton
            attemptId={attemptId}
            attempt={attempt}
            nextSection={nextSection}
            resuming={resuming}
            run={run}
            setRun={setRun}
            isTryAgain
          />
        </div>
      )}

      {/* SUBTES BERIKUTNYA */}
      {!resuming && nextSection && (
        <div className="space-y-4 rounded-3xl border border-divider bg-bg-paper p-6 shadow-sm sm:p-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
              {t("exam.lobby.nextSubtestLabel")}
            </p>
            <h2 className="mt-1 text-lg font-bold text-text-primary">
              {nextSection.name}
            </h2>
          </div>

          <NextSection
            sectionId={nextSection.sectionId}
            testId={attempt.testId}
          />

          <ul className="space-y-1.5 text-xs text-text-secondary">
            <li>
              📝{" "}
              {t("exam.lobby.itemsCountLower", {
                count: nextSection.itemCount,
              })}
            </li>
            <li>⏱️ {formatLimit(nextSection.timeLimitSeconds, t)}</li>
            {nextSection.navigationPolicy === "FORWARD_ONLY" && (
              <li>{t("exam.lobby.forwardOnlyNotice")}</li>
            )}
          </ul>

          {nextSection.timeLimitSeconds ? (
            <div className="rounded-2xl border border-warning-main/30 bg-warning-main/5 p-4 text-xs leading-relaxed text-text-primary">
              <Trans
                i18nKey="exam.lobby.timedWarning"
                components={{ bold: <span className="font-bold" /> }}
              />
            </div>
          ) : (
            <p className="text-xs text-text-secondary">
              {t("exam.lobby.untimedNotice")}
            </p>
          )}

          <StartButton
            attemptId={attemptId}
            attempt={attempt}
            nextSection={nextSection}
            resuming={resuming}
            run={run}
            setRun={setRun}
          />
        </div>
      )}

      {/* SEMUA SUBTES SELESAI */}
      {!resuming && !nextSection && allDone && (
        <div className="space-y-4 rounded-3xl border border-divider bg-bg-paper p-6 text-center shadow-sm sm:p-8">
          <FinishButton attemptId={attemptId} />
        </div>
      )}
    </>
  );
}
