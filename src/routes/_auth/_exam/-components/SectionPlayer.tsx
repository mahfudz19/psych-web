// saat waktu habis ui/ux langsung berpindah section, user tidak sempat melihat apa yang terjadi termasuk modal nya hanya muncul di bawa sedetik lalu pindah ke section berikutnya
// tidak boleh Menggunakan bantuan luar / tab lain: Secara aturan tes, peserta tidak boleh membuka kamus, search engine, atau berpindah tab (jika kamu menerapkan anti-cheat seperti deteksi tab switch atau fullscreen mode).
// tidak boleh copy paste
// UI harusnya berpindah ke item yang belum di kerjakan (saat ini jika di refresh UI masih tetap di item 1 walaupun item tersebut sudah di kerjakan)
import { ArrowRight } from "lucide-react";
import { type TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type {
  SaveAnswersRequest,
  SubmitSectionRequest,
} from "../-api/exam.api";
import {
  useSaveAnswers,
  useStartSection,
  useSubmitSection,
} from "../-api/exam.api";
import type {
  AnswerMap,
  AnswerResponse,
  ExamItem,
  SaveResult,
  SectionRun,
} from "../-api/exam.types";
import {
  UNSUPPORTED_TYPES,
  formatClock,
  isAnswered,
  unwrap,
} from "../-api/exam.types";
import Button from "../../../../components/ui/Button";
import type { WordListContent } from "../../_organization/_admin/test-management/$testId/-components/SectionForm";
import type { TestExample } from "../../_organization/_admin/test-management/-api/test-definitions.type";
import ItemView from "./ItemRenderer";

interface SectionPlayerProps {
  attemptId: string;
  testName: string;
  run: SectionRun;
  onFinished: () => void;
}

type SaveState = "idle" | "saving" | "saved" | "error";

interface ExampleLike {
  content?: {
    text?: string | null;
    imageUrl?: string | null;
    imgUrl?: string | null;
    images?: { label?: string; url?: string }[];
  };
  options?: {
    key?: string;
    label?: string | null;
    imageUrl?: string | null;
    imgUrl?: string | null;
  }[];
  answer?: string[] | string;
  explanation?: string | null;
}

/* ============================================================================
 * HOOK LOKAL: Mengelola jawaban, autosave, tracking waktu, & submit subtes
 * ========================================================================== */
function useSectionSession(
  attemptId: string,
  run: SectionRun,
  onFinished: () => void,
  t: TFunction,
) {
  const { section, items } = run;
  const { mutateAsync: saveAsync } = useSaveAnswers();
  const { mutateAsync: submitAsync } = useSubmitSection();

  const [answers, setAnswers] = useState<AnswerMap>(() =>
    Object.fromEntries(run.answers.map((a) => [a.itemId, a.response])),
  );
  const [index, setIndex] = useState(() => {
    const initialMap = Object.fromEntries(
      run.answers.map((a) => [a.itemId, a.response]),
    );
    const firstUnanswered = items.findIndex(
      (it) => !isAnswered(it, initialMap[it.id]),
    );
    return firstUnanswered >= 0 ? firstUnanswered : 0;
  });
  const [serverTime, setServerTime] = useState<string | null>(
    section.serverTime,
  );
  const [deadlineAt, setDeadlineAt] = useState<string | null>(
    section.deadlineAt,
  );
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [dirtyTick, setDirtyTick] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const answersRef = useRef<AnswerMap>(answers);
  const dirtyRef = useRef<Set<string>>(new Set());
  const versionsRef = useRef<Record<string, number>>({});
  const revisionRef = useRef<number | undefined>(undefined);
  const savingRef = useRef(false);
  const submittingRef = useRef(false);
  const spentRef = useRef<Record<string, number>>({});
  const shownAtRef = useRef(Date.now());
  const currentIdRef = useRef<string | null>(items[0]?.id ?? null);

  const forwardOnly = section.navigationPolicy === "FORWARD_ONLY";

  useEffect(() => {
    currentIdRef.current = items[index]?.id ?? null;
  }, [index, items]);

  const elapsedFor = (itemId: string): number => {
    const base = spentRef.current[itemId] ?? 0;
    return itemId === currentIdRef.current
      ? base + (Date.now() - shownAtRef.current)
      : base;
  };

  const buildAnswers = (ids: string[]) =>
    ids.map((itemId) => ({
      itemId,
      response: answersRef.current[itemId] ?? null,
      responseTimeMs: elapsedFor(itemId),
    }));

  const updateAnswer = (itemId: string, value: AnswerResponse | null) => {
    versionsRef.current[itemId] = (versionsRef.current[itemId] ?? 0) + 1;
    dirtyRef.current.add(itemId);
    answersRef.current = { ...answersRef.current, [itemId]: value };
    setAnswers(answersRef.current);
    setSaveState("idle");
    setDirtyTick((t) => t + 1);
  };

  const saveNow = useCallback(async () => {
    if (
      savingRef.current ||
      submittingRef.current ||
      dirtyRef.current.size === 0
    ) {
      return;
    }

    savingRef.current = true;
    const ids = [...dirtyRef.current];
    const sentVersions = Object.fromEntries(
      ids.map((id) => [id, versionsRef.current[id] ?? 0]),
    );
    setSaveState("saving");

    try {
      const res = await saveAsync({
        attemptId,
        sectionId: section.id,
        payload: {
          answers: buildAnswers(ids),
          revision: revisionRef.current,
        } as SaveAnswersRequest,
      });

      const data = unwrap<SaveResult>(res);
      if (data) {
        if (typeof data.revision === "number")
          revisionRef.current = data.revision;
        if (data.serverTime) setServerTime(data.serverTime);
        if (data.deadlineAt) setDeadlineAt(data.deadlineAt);
      }

      // Hanya bersihkan soal yang tidak berubah lagi selama proses simpan.
      for (const id of ids) {
        if ((versionsRef.current[id] ?? 0) === sentVersions[id]) {
          dirtyRef.current.delete(id);
        }
      }
      setSaveState(dirtyRef.current.size === 0 ? "saved" : "idle");
    } catch {
      setSaveState("error");
    } finally {
      savingRef.current = false;
    }
  }, [attemptId, section.id, saveAsync]);

  // Debounce autosave
  useEffect(() => {
    if (dirtyTick === 0) return;
    const t = setTimeout(() => void saveNow(), 1200);
    return () => clearTimeout(t);
  }, [dirtyTick, saveNow]);

  // Periodic autosave
  useEffect(() => {
    const id = setInterval(() => {
      if (dirtyRef.current.size > 0) void saveNow();
    }, 5000);
    return () => clearInterval(id);
  }, [saveNow]);

  // Save saat tab disembunyikan / cegah tutup tab saat masih ada data dirty
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void saveNow();
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current.size > 0) e.preventDefault();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [saveNow]);

  const finishSection = async (auto: boolean) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    const ids = [...dirtyRef.current];

    try {
      await submitAsync({
        attemptId,
        sectionId: section.id,
        payload:
          ids.length > 0
            ? ({ answers: buildAnswers(ids) } as SubmitSectionRequest)
            : undefined,
      });
      dirtyRef.current.clear();
      onFinished();
    } catch {
      if (auto) {
        onFinished();
      } else {
        submittingRef.current = false;
        setSubmitting(false);
        setSubmitError(t("exam.player.submitError"));
      }
    }
  };

  const goTo = (next: number) => {
    if (next < 0 || next >= items.length || next === index) return;
    if (forwardOnly && next !== index + 1) return;

    const leaving = items[index];
    if (leaving) {
      spentRef.current[leaving.id] =
        (spentRef.current[leaving.id] ?? 0) + (Date.now() - shownAtRef.current);
    }
    shownAtRef.current = Date.now();
    setIndex(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
    void saveNow();
  };

  return {
    answers,
    index,
    serverTime,
    deadlineAt,
    saveState,
    hasUnsaved: dirtyRef.current.size > 0,
    submitting,
    submitError,
    forwardOnly,
    updateAnswer,
    finishSection,
    goTo,
  };
}

function useCountdown(
  deadlineAt: string | null | undefined,
  serverTime: string | null | undefined,
  onZero?: () => void,
): number | null {
  const [offset, setOffset] = useState<number>(() => {
    const t = serverTime ? Date.parse(serverTime) : NaN;
    return Number.isNaN(t) ? 0 : t - Date.now();
  });
  const [remaining, setRemaining] = useState<number | null>(null);
  const firedRef = useRef(false);
  const onZeroRef = useRef(onZero);

  useEffect(() => {
    onZeroRef.current = onZero;
  }, [onZero]);

  // Sinkronkan ulang selisih jam setiap ada serverTime baru.
  useEffect(() => {
    const t = serverTime ? Date.parse(serverTime) : NaN;
    if (!Number.isNaN(t)) setOffset(t - Date.now());
  }, [serverTime]);

  useEffect(() => {
    const deadline = deadlineAt ? Date.parse(deadlineAt) : NaN;
    if (Number.isNaN(deadline)) {
      setRemaining(null);
      return;
    }

    const tick = () => {
      const left = Math.max(
        0,
        Math.ceil((deadline - (Date.now() + offset)) / 1000),
      );
      setRemaining(left);
      if (left === 0 && !firedRef.current) {
        firedRef.current = true;
        onZeroRef.current?.();
      }
    };

    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [deadlineAt, offset]);

  return remaining;
}

function classAndText(
  saveState: SaveState,
  hasUnsaved: boolean,
  remaining: number | null,
  t: TFunction,
) {
  const timerClass =
    remaining === null
      ? "text-text-secondary"
      : remaining <= 60
        ? "text-error-main animate-pulse"
        : remaining <= 300
          ? "text-warning-main"
          : "text-text-primary";

  const saveText =
    saveState === "saving"
      ? t("exam.player.saveStatus.saving")
      : saveState === "error"
        ? t("exam.player.saveStatus.error")
        : hasUnsaved
          ? t("exam.player.saveStatus.unsaved")
          : saveState === "saved"
            ? t("exam.player.saveStatus.saved")
            : "";
  return { timerClass, saveText };
}

/* ============================================================================
 * SUB-KOMPONEN INTERNAL
 * ========================================================================== */

const TimeCount = (props: {
  testName: string;
  sectionName: string;
  saveState: SaveState;
  hasUnsaved: boolean;
  answerable: ExamItem[];
  answeredCount: number;
  confirmOpen: boolean;
  setConfirmOpen: Dispatch<SetStateAction<boolean>>;
  session: {
    answers: AnswerMap;
    index: number;
    serverTime: string | null;
    deadlineAt: string | null;
    saveState: SaveState;
    hasUnsaved: boolean;
    submitting: boolean;
    submitError: string | null;
    forwardOnly: boolean;
    updateAnswer: (itemId: string, value: AnswerResponse | null) => void;
    finishSection: (auto: boolean) => Promise<void>;
    goTo: (next: number) => void;
  };
  requireAllAnswered?: boolean;
  onJumpToUnanswered?: () => void;
}) => {
  const {
    testName,
    sectionName,
    saveState,
    hasUnsaved,
    session,
    confirmOpen,
    setConfirmOpen,
    answerable,
    answeredCount,
    requireAllAnswered,
    onJumpToUnanswered,
  } = props;

  const { t } = useTranslation();
  const remaining = useCountdown(session.deadlineAt, session.serverTime, () => {
    setConfirmOpen(false);
    void session.finishSection(true);
  });
  const timeUp = remaining === 0;

  const { saveText, timerClass } = classAndText(
    saveState,
    hasUnsaved,
    remaining,
    t,
  );

  const unanswered = answerable.length - answeredCount;

  return (
    <>
      <div className="sticky top-0 z-20 flex items-center justify-between gap-4 rounded-2xl border border-divider bg-bg-paper/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-bold uppercase tracking-wider text-primary-main">
            {testName}
          </p>
          <h1 className="truncate text-base font-extrabold text-text-primary">
            {sectionName}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          {saveText && (
            <span
              className={`hidden text-[11px] sm:inline ${
                saveState === "error"
                  ? "text-error-main"
                  : "text-text-secondary"
              }`}
              aria-live="polite"
            >
              {saveText}
            </span>
          )}
          <div className="text-right" aria-live="off">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              {remaining === null
                ? t("exam.player.timeLabel")
                : t("exam.player.timeLeftLabel")}
            </p>
            <p className={`font-mono text-lg font-black ${timerClass}`}>
              {remaining === null
                ? t("exam.player.freeTime")
                : formatClock(remaining)}
            </p>
          </div>
        </div>
      </div>

      {/* MODAL KONFIRMASI SELESAI */}
      {confirmOpen && !timeUp && (
        <ConfirmSubmitModal
          unanswered={unanswered}
          submitting={session.submitting}
          submitError={session.submitError}
          requireAllAnswered={requireAllAnswered}
          onJumpToUnanswered={onJumpToUnanswered}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void session.finishSection(false)}
        />
      )}

      {/* MODAL WAKTU HABIS */}
      {timeUp && <TimeUpModal />}
    </>
  );
};

const ExamplesBlock = ({ examples }: { examples: TestExample[] }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      {examples.map((raw, i) => {
        const ex = raw as ExampleLike;
        return (
          <div
            key={i}
            className="space-y-2 rounded-xl border border-divider bg-bg-default p-3 text-sm"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
              {t("exam.player.exampleNumber", { number: i + 1 })}
            </p>
            {ex.content?.text && (
              <p className="text-text-primary">{ex.content.text}</p>
            )}
            {/* Gambar tunggal dari content.imageUrl / content.imgUrl */}
            {ex.content?.imgUrl && (
              <img
                src={ex.content.imgUrl!}
                alt=""
                className="max-h-40 rounded-lg border border-divider bg-white object-contain"
              />
            )}
            {ex.content?.images && ex.content.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {ex.content.images.map((img, idx) =>
                  img.url ? (
                    <img
                      key={idx}
                      src={img.url}
                      alt={t("exam.player.exampleImageAlt", {
                        label: img.label ?? "",
                      })}
                      className="max-h-28 rounded-lg border border-divider bg-white object-contain"
                    />
                  ) : null,
                )}
              </div>
            )}
            {ex.options && ex.options.length > 0 && (
              <ul className="space-y-1.5 text-text-secondary">
                {ex.options.map((o, idx) => {
                  const optImg = o.imageUrl || o.imgUrl;
                  return (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="font-semibold text-text-primary">
                        {o.key}.
                      </span>
                      {optImg && (
                        <img
                          src={optImg}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded border border-divider object-contain bg-white"
                        />
                      )}
                      {o.label && <span>{o.label}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
            {ex.answer && ex.answer.length > 0 && (
              <p className="font-semibold text-success-main">
                {t("exam.player.exampleAnswer")}{" "}
                {Array.isArray(ex.answer) ? ex.answer?.join(", ") : ex.answer}
              </p>
            )}
            {ex.explanation && (
              <p className="text-xs text-text-secondary">{ex.explanation}</p>
            )}
          </div>
        );
      })}
    </div>
  );
};

const InstructionsAccordion = (props: {
  instructions: string | null;
  examples: TestExample[];
  showExamplesFirst: boolean;
}) => {
  const { t } = useTranslation();
  const { instructions, examples, showExamplesFirst } = props;
  const [open, setOpen] = useState(false);

  if (!instructions && examples.length === 0) return null;

  return (
    <div className="rounded-2xl border border-divider bg-bg-paper">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-text-primary"
        aria-expanded={open}
      >
        <span>{t("exam.player.instructionsAccordion")}</span>
        <span className="text-text-secondary">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-divider px-4 py-3">
          {instructions && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-text-secondary">
              {instructions}
            </p>
          )}
          {showExamplesFirst && examples.length > 0 && (
            <ExamplesBlock examples={examples} />
          )}
        </div>
      )}
    </div>
  );
};

const ProgressBar = (props: {
  currentIndex: number;
  totalItems: number;
  answeredCount: number;
  answerableCount: number;
}) => {
  const { t } = useTranslation();
  const { currentIndex, totalItems, answeredCount, answerableCount } = props;
  const percentage =
    answerableCount > 0 ? (answeredCount / answerableCount) * 100 : 0;

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs font-semibold text-text-secondary">
        <span>
          {t("exam.player.progressTitle", {
            current: currentIndex + 1,
            total: totalItems,
          })}
        </span>
        <span>
          {t("exam.player.progressAnswered", { count: answeredCount })}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-divider"
        role="progressbar"
        aria-valuenow={answeredCount}
        aria-valuemin={0}
        aria-valuemax={answerableCount}
        aria-label={t("exam.player.progressAria")}
      >
        <div
          className="h-full rounded-full bg-primary-main transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

const QuestionNavigator = (props: {
  items: SectionRun["items"];
  answers: AnswerMap;
  currentIndex: number;
  forwardOnly: boolean;
  onSelect: (index: number) => void;
}) => {
  const { t } = useTranslation();
  const { items, answers, currentIndex, forwardOnly, onSelect } = props;
  const [filter, setFilter] = useState<"all" | "unanswered">("all");
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeBtnRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }, [currentIndex]);

  const unansweredIndices = items
    .map((it, idx) => (!isAnswered(it, answers[it.id]) ? idx : null))
    .filter((idx): idx is number => idx !== null);

  const displayed =
    filter === "all"
      ? items.map((it, i) => ({ it, i }))
      : items
          .map((it, i) => ({ it, i }))
          .filter(({ it }) => !isAnswered(it, answers[it.id]));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider pb-2">
        <div className="flex items-center gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
            {t("exam.player.navigatorTitle")}
          </p>
          {!forwardOnly && items.length > 20 && (
            <div className="inline-flex rounded-lg border border-divider bg-bg-default p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-md px-2.5 py-0.5 font-semibold transition-colors ${
                  filter === "all"
                    ? "bg-primary-main text-primary-contrast shadow-xs"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {t("exam.player.filterAll", { count: items.length })}
              </button>
              <button
                type="button"
                onClick={() => setFilter("unanswered")}
                className={`rounded-md px-2.5 py-0.5 font-semibold transition-colors ${
                  filter === "unanswered"
                    ? "bg-primary-main text-primary-contrast shadow-xs"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {t("exam.player.filterUnanswered", {
                  count: unansweredIndices.length,
                })}
              </button>
            </div>
          )}
        </div>

        {/* Legenda warna */}
        <div className="flex items-center gap-3 text-[11px] text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-primary-main" />
            {t("exam.player.legendActive")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-success-main/60" />
            {t("exam.player.legendAnswered")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded border border-divider bg-bg-default" />
            {t("exam.player.legendUnanswered")}
          </span>
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto p-1 flex flex-wrap gap-2">
        {displayed.map(({ it, i }) => {
          const done = isAnswered(it, answers[it.id]);
          const current = i === currentIndex;
          const locked = forwardOnly && !current;
          return (
            <button
              key={it.id}
              ref={current ? activeBtnRef : null}
              type="button"
              onClick={() => onSelect(i)}
              disabled={locked}
              aria-label={
                done
                  ? t("exam.player.questionAriaAnswered", { number: i + 1 })
                  : t("exam.player.questionAriaUnanswered", { number: i + 1 })
              }
              aria-current={current ? "step" : undefined}
              className={`h-9 w-9 rounded-lg border text-xs font-bold transition-all ${
                current
                  ? "border-primary-main bg-primary-main text-primary-contrast ring-2 ring-primary-main/20"
                  : done
                    ? "border-success-main/40 bg-success-main/10 text-success-main"
                    : "border-divider bg-bg-default text-text-secondary"
              } ${locked ? "cursor-not-allowed opacity-50" : "hover:border-primary-main/60"}`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      {forwardOnly && (
        <p className="text-[11px] text-text-secondary">
          {t("exam.player.forwardOnlyHint")}
        </p>
      )}
    </div>
  );
};

const NavigationFooter = (props: {
  currentIndex: number;
  isLast: boolean;
  forwardOnly: boolean;
  submitting: boolean;
  unanswered: number;
  requireAllAnswered?: boolean;
  onPrev: () => void;
  onNext: () => void;
  onRequestFinish: () => void;
}) => {
  const { t } = useTranslation();
  const {
    currentIndex,
    isLast,
    forwardOnly,
    submitting,
    unanswered,
    requireAllAnswered = false,
    onPrev,
    onNext,
    onRequestFinish,
  } = props;

  const finishDisabled = requireAllAnswered && unanswered > 0;

  return (
    <>
      <div className="flex items-center justify-between border-t border-divider pt-4">
        <Button
          type="button"
          onClick={onPrev}
          disabled={currentIndex === 0 || forwardOnly || submitting}
          variant="text"
        >
          {t("exam.player.prevButton")}
        </Button>

        {isLast ? (
          <Button type="button" onClick={onRequestFinish} disabled={submitting}>
            {t("exam.player.finishButton")}{" "}
            {unanswered > 0
              ? t("exam.player.finishUnansweredSuffix", { count: unanswered })
              : ""}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={onNext}
            disabled={submitting}
            endIcon={<ArrowRight size={16} />}
          >
            {t("exam.player.nextButton")}
          </Button>
        )}
      </div>

      {/* Selesaikan lebih awal (hanya jika boleh bebas bernavigasi) */}
      {!isLast && !forwardOnly && (
        <div className="text-center">
          <button
            type="button"
            onClick={onRequestFinish}
            disabled={submitting}
            className={`text-xs font-semibold underline-offset-2 hover:underline ${
              finishDisabled
                ? "text-text-secondary hover:text-text-primary"
                : "text-text-secondary hover:text-primary-main"
            }`}
          >
            {t("exam.player.finishEarlyButton")}{" "}
            {unanswered > 0
              ? t("exam.player.finishEarlyUnansweredSuffix", {
                  count: unanswered,
                })
              : ""}
          </button>
        </div>
      )}
    </>
  );
};

const ConfirmSubmitModal = (props: {
  unanswered: number;
  submitting: boolean;
  submitError: string | null;
  requireAllAnswered?: boolean;
  onJumpToUnanswered?: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  const { t } = useTranslation();
  const {
    unanswered,
    submitting,
    submitError,
    requireAllAnswered = false,
    onJumpToUnanswered,
    onCancel,
    onConfirm,
  } = props;

  const isBlocked = requireAllAnswered && unanswered > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="w-full max-w-md space-y-4 rounded-3xl bg-bg-paper p-6 shadow-xl">
        <h2 id="confirm-title" className="text-lg font-bold text-text-primary">
          {isBlocked
            ? t("exam.player.confirmBlockedTitle")
            : t("exam.player.confirmTitle")}
        </h2>
        <p className="text-sm leading-relaxed text-text-secondary">
          {isBlocked ? (
            <Trans
              i18nKey="exam.player.confirmBlockedDesc"
              values={{ unanswered }}
              components={{ bold: <strong className="text-error-main" /> }}
            />
          ) : unanswered > 0 ? (
            t("exam.player.confirmUnansweredDesc", { unanswered })
          ) : (
            t("exam.player.confirmAllAnsweredDesc")
          )}
        </p>
        {submitError && (
          <p className="text-sm text-error-main">{submitError}</p>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-xl bg-divider/10 px-5 py-2.5 text-xs font-bold text-text-primary"
          >
            {isBlocked ? t("exam.player.close") : t("exam.player.back")}
          </button>
          {isBlocked && onJumpToUnanswered && (
            <button
              type="button"
              onClick={() => {
                onCancel();
                onJumpToUnanswered();
              }}
              className="rounded-xl bg-primary-main px-5 py-2.5 text-xs font-bold text-primary-contrast"
            >
              {t("exam.player.jumpToUnanswered")}
            </button>
          )}
          {!isBlocked && (
            <button
              type="button"
              onClick={onConfirm}
              disabled={submitting}
              className="rounded-xl bg-primary-main px-5 py-2.5 text-xs font-bold text-primary-contrast"
            >
              {submitting
                ? t("exam.player.savingButton")
                : t("exam.player.confirmFinish")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const TimeUpModal = () => {
  const { t } = useTranslation();
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="timeup-title"
    >
      <div className="w-full max-w-sm space-y-2 rounded-3xl bg-bg-paper p-6 text-center shadow-xl">
        <h2 id="timeup-title" className="text-lg font-bold text-text-primary">
          {t("exam.player.timeUpTitle")}
        </h2>
        <p className="text-sm text-text-secondary">
          {t("exam.player.timeUpDesc")}
        </p>
      </div>
    </div>
  );
};

/* ============================================================================
 * STIMULUS PHASE: Layar hafalan (misalnya daftar kata ME)
 * ========================================================================== */

const StimulusScreen = (props: {
  testName: string;
  sectionName: string;
  content: WordListContent;
  stimulusDeadlineAt: string | null;
  serverTime: string | null;
  displaySeconds: number;
  onDone: () => void;
}) => {
  const { t } = useTranslation();
  const {
    testName,
    sectionName,
    stimulusDeadlineAt,
    serverTime,
    displaySeconds,
    content,
    onDone,
  } = props;

  const [confirmSkip, setConfirmSkip] = useState(false);

  // Server-synced countdown jika deadline tersedia, fallback ke local
  const serverRemaining = useCountdown(stimulusDeadlineAt, serverTime, onDone);
  const [localRemaining, setLocalRemaining] = useState(displaySeconds);
  const firedRef = useRef(false);

  useEffect(() => {
    if (stimulusDeadlineAt) return; // pakai server countdown
    const id = setInterval(() => {
      setLocalRemaining((r) => {
        const next = r - 1;
        if (next <= 0 && !firedRef.current) {
          firedRef.current = true;
          setTimeout(onDone, 0);
        }
        return Math.max(0, next);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [onDone, stimulusDeadlineAt]);

  const remaining = stimulusDeadlineAt
    ? (serverRemaining ?? displaySeconds)
    : localRemaining;

  const timeUp = remaining <= 0;

  const timerClass =
    remaining <= 30
      ? "text-error-main animate-pulse"
      : remaining <= 60
        ? "text-warning-main"
        : "text-text-primary";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between rounded-2xl border border-divider bg-bg-paper px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-bold uppercase tracking-wider text-primary-main">
            {testName}
          </p>
          <h1 className="truncate text-base font-extrabold text-text-primary">
            {t("exam.player.stimulusHeader", { sectionName })}
          </h1>
        </div>
        <div className="text-right" aria-live="off">
          <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            {t("exam.player.stimulusTimeLeft")}
          </p>
          <p className={`font-mono text-lg font-black ${timerClass}`}>
            {formatClock(remaining)}
          </p>
        </div>
      </div>

      {/* Instruksi singkat */}
      <div className="rounded-2xl border border-divider bg-bg-paper px-4 py-3">
        <p className="text-sm font-semibold text-text-primary">
          <Trans
            i18nKey="exam.player.stimulusInstruction"
            components={{ bold: <strong /> }}
          />
        </p>
      </div>

      {/* Grid kata — 5 kolom di desktop */}
      <div
        className="grid select-none grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
        onContextMenu={(e) => e.preventDefault()}
      >
        {content.groups.map((g) => (
          <div
            key={g.category}
            className="rounded-2xl border border-divider bg-bg-paper p-4 shadow-sm"
          >
            <h3 className="mb-2 text-center text-xs font-black uppercase tracking-widest text-primary-main">
              {g.category}
            </h3>
            <ul className="space-y-1 text-center">
              {g.words.map((w) => (
                <li key={w} className="text-sm font-semibold text-text-primary">
                  {w}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Tombol lanjut lebih awal */}
      {!timeUp && (
        <div className="text-right">
          <button
            type="button"
            // onClick={() => alert(true)}
            onClick={() => setConfirmSkip(true)}
            className="rounded-xl bg-primary-main px-6 py-2.5 text-xs font-bold text-primary-contrast shadow-sm transition-all hover:opacity-90"
          >
            {t("exam.player.stimulusSkipButton")}
          </button>
        </div>
      )}

      {/* Modal konfirmasi skip */}
      {confirmSkip && !timeUp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md space-y-4 rounded-3xl bg-bg-paper p-6 shadow-xl">
            <h2 className="text-lg font-bold text-text-primary">
              {t("exam.player.stimulusSkipTitle")}
            </h2>
            <p className="text-sm leading-relaxed text-text-secondary">
              <Trans
                i18nKey="exam.player.stimulusSkipDesc"
                values={{ time: formatClock(remaining) }}
                components={{ bold: <strong className="text-text-primary" /> }}
              />
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmSkip(false)}
                className="rounded-xl bg-divider/10 px-5 py-2.5 text-xs font-bold text-text-primary"
              >
                {t("exam.player.stimulusStay")}
              </button>
              <button
                type="button"
                onClick={onDone}
                className="rounded-xl bg-primary-main px-5 py-2.5 text-xs font-bold text-primary-contrast"
              >
                {t("exam.player.stimulusConfirmSkip")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function SectionPlayer(props: SectionPlayerProps) {
  const { t } = useTranslation();
  const { attemptId, testName, run, onFinished } = props;

  // Local copy so we can swap in the full run after stimulus→questions transition
  const [activeRun, setActiveRun] = useState<SectionRun>(run);
  const { section, items } = activeRun;
  const [confirmOpen, setConfirmOpen] = useState(false);

  const stimulus = section.stimulusPhase;

  const isStimulusPhase =
    stimulus != null &&
    stimulus.displaySeconds > 0 &&
    items.length === 0 &&
    section.stimulusDeadlineAt != null;

  const [phase, setPhase] = useState<
    "STIMULUS" | "TRANSITIONING" | "QUESTIONS"
  >(() => (isStimulusPhase ? "STIMULUS" : "QUESTIONS"));
  const [transitionError, setTransitionError] = useState<string | null>(null);

  const { mutateAsync: startSectionAsync } = useStartSection();

  const handleStimulusDone = useCallback(async () => {
    setPhase("TRANSITIONING");
    setTransitionError(null);
    try {
      const res = await startSectionAsync({
        attemptId,
        sectionId: section.id,
      });
      const data = unwrap<SectionRun>(res);
      if (!data?.section || !Array.isArray(data.items)) {
        throw new Error("Bentuk respons tidak dikenali");
      }
      // Normalize the new run
      setActiveRun({
        section: {
          ...data.section,
          instructions: data.section.instructions ?? null,
          examples: data.section.examples ?? [],
          showExamplesFirst: data.section.showExamplesFirst ?? true,
          deadlineAt: data.section.deadlineAt ?? null,
          stimulusDeadlineAt: data.section.stimulusDeadlineAt ?? null,
          serverTime: data.section.serverTime ?? null,
        },
        items: (data.items ?? []).map((it) => ({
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
      });
      setPhase("QUESTIONS");
    } catch {
      setTransitionError(t("exam.player.transitionError"));
    }
  }, [attemptId, section.id, startSectionAsync, t]);

  const session = useSectionSession(attemptId, activeRun, onFinished, t);

  const answerable = items.filter((it) => !UNSUPPORTED_TYPES.includes(it.type));
  const answeredCount = answerable.filter((it) =>
    isAnswered(it, session.answers[it.id]),
  ).length;
  const unanswered = answerable.length - answeredCount;
  const item = items[session.index];
  const isLast = session.index === items.length - 1;
  const requireAllAnswered = Boolean(section.config?.requireAllAnswered);

  const firstUnansweredIndex = items.findIndex(
    (it) => !isAnswered(it, session.answers[it.id]),
  );
  const handleJumpToUnanswered = () => {
    if (firstUnansweredIndex >= 0) {
      session.goTo(firstUnansweredIndex);
    }
  };

  // Keyboard navigation & quick option selection (A/B or 1/2)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const tag = activeEl?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        activeEl?.getAttribute("contenteditable") === "true"
      ) {
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        session.goTo(session.index - 1);
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        session.goTo(session.index + 1);
        return;
      }

      if (
        item &&
        ["FORCED_CHOICE", "SINGLE_CHOICE", "TRUE_FALSE", "YES_NO"].includes(
          item.type,
        )
      ) {
        const sorted = [...item.options].sort((a, b) => a.order - b.order);
        const k = e.key.toLowerCase();
        let targetIndex = -1;
        if (k === "a" || k === "1") targetIndex = 0;
        else if (k === "b" || k === "2") targetIndex = 1;
        else if (k === "c" || k === "3") targetIndex = 2;
        else if (k === "d" || k === "4") targetIndex = 3;
        else if (k === "e" || k === "5") targetIndex = 4;

        if (targetIndex >= 0 && sorted[targetIndex]) {
          e.preventDefault();
          session.updateAnswer(item.id, { keys: [sorted[targetIndex].key] });
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [item, session]);

  // Layar stimulus (hafalan kata)
  if (phase === "STIMULUS" && stimulus) {
    return (
      <StimulusScreen
        testName={testName}
        sectionName={section.name}
        displaySeconds={stimulus.displaySeconds}
        stimulusDeadlineAt={section.stimulusDeadlineAt}
        serverTime={section.serverTime}
        content={stimulus.content as WordListContent}
        onDone={handleStimulusDone}
      />
    );
  }

  // Layar loading transisi stimulus → soal
  if (phase === "TRANSITIONING") {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="space-y-4 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary-main border-t-transparent" />
          <p className="text-sm font-semibold text-text-secondary">
            {t("exam.player.loadingQuestions")}
          </p>
          {transitionError && (
            <div className="space-y-2">
              <p className="text-sm text-error-main">{transitionError}</p>
              <button
                type="button"
                onClick={() => void handleStimulusDone()}
                className="rounded-xl bg-primary-main px-5 py-2.5 text-xs font-bold text-primary-contrast"
              >
                {t("exam.player.retry")}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* BAR ATAS: nama subtes, status simpan, timer */}
      <TimeCount
        testName={testName}
        sectionName={section.name}
        saveState={session.saveState}
        hasUnsaved={session.hasUnsaved}
        answerable={answerable}
        answeredCount={answeredCount}
        confirmOpen={confirmOpen}
        setConfirmOpen={setConfirmOpen}
        session={session}
        requireAllAnswered={requireAllAnswered}
        onJumpToUnanswered={handleJumpToUnanswered}
      />

      {/* PETUNJUK PENGERJAAN & CONTOH SOAL */}
      <InstructionsAccordion
        instructions={section.instructions}
        examples={section.examples}
        showExamplesFirst={section.showExamplesFirst}
      />

      {/* KONTEN SOAL ATAU STATE KOSONG */}
      {items.length === 0 ? (
        <div className="space-y-4 rounded-3xl border border-divider bg-bg-paper p-8 text-center">
          <p className="text-sm text-text-secondary">
            {t("exam.player.emptySection")}
          </p>
          <button
            type="button"
            onClick={() => void session.finishSection(false)}
            disabled={session.submitting}
            className="rounded-xl bg-primary-main px-6 py-2.5 text-xs font-bold text-primary-contrast"
          >
            {t("exam.player.continue")}
          </button>
        </div>
      ) : (
        <>
          {/* PROGRES */}
          <ProgressBar
            currentIndex={session.index}
            totalItems={items.length}
            answeredCount={answeredCount}
            answerableCount={answerable.length}
          />

          {/* SOAL */}
          <div className="rounded-3xl border border-divider bg-bg-paper p-6 shadow-sm sm:p-8">
            <ItemView
              key={item.id}
              item={item}
              displayNumber={session.index + 1}
              value={session.answers[item.id]}
              onChange={(v) => session.updateAnswer(item.id, v)}
              disabled={session.submitting}
              section={section}
            />
          </div>

          {/* NAVIGATOR NOMOR */}
          <QuestionNavigator
            items={items}
            answers={session.answers}
            currentIndex={session.index}
            forwardOnly={session.forwardOnly}
            onSelect={session.goTo}
          />

          {/* TOMBOL NAVIGASI */}
          <NavigationFooter
            currentIndex={session.index}
            isLast={isLast}
            forwardOnly={session.forwardOnly}
            submitting={session.submitting}
            unanswered={unanswered}
            requireAllAnswered={requireAllAnswered}
            onPrev={() => session.goTo(session.index - 1)}
            onNext={() => session.goTo(session.index + 1)}
            onRequestFinish={() => setConfirmOpen(true)}
          />
        </>
      )}
    </div>
  );
}
