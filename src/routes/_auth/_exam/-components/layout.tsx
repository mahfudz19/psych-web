import { Outlet, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useGetAttempt, useStartOrResumeAttempt } from "../-api/exam.api";
import { unwrap, type AttemptState } from "../-api/exam.types";
import DialogConfirmAction from "../../../../components/reusebale-components/dialog/DialogConfirmAction";
import Button from "../../../../components/ui/Button";
import { Route } from "../../_exam/exam/$testId";
import LoadingCard from "./LoadingCard";

const Header = ({ attempt }: { attempt: AttemptState }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const sections = [...attempt.sections].sort((a, b) => a.order - b.order);

  const doneCount = sections.filter(
    (s) => s.status === "COMPLETED" || s.status === "EXPIRED",
  ).length;

  return (
    <header className="h-16 bg-bg-paper border-b border-divider px-6 flex items-center justify-between sticky top-0 z-50 shadow-sm">
      <div className="flex items-center gap-4">
        <span className="text-sm font-extrabold tracking-tight text-primary-main">
          @psych-web{" "}
          <span className="text-xs font-normal text-text-secondary ml-2">
            {t("exam.layout.activeSession")}
          </span>
          <h1 className="mt-1 truncate text-xl font-extrabold text-text-primary">
            {attempt.testName}
          </h1>
        </span>
      </div>

      <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-xl bg-warning-main/10 text-warning-main text-xs font-bold border border-warning-main/20">
        <p>
          {t("exam.layout.attemptProgress", {
            attemptNumber: attempt.attemptNumber,
            doneCount,
            total: sections.length,
          })}
        </p>
      </div>

      <div>
        <DialogConfirmAction
          title={t("exam.layout.exitConfirmTitle")}
          description={t("exam.layout.exitConfirmDesc")}
          confirmText={t("exam.layout.exitConfirmYes")}
          cancelText={t("exam.layout.exitConfirmNo")}
          variant="danger"
          onConfirm={() => navigate({ to: "/portal" })}
          trigger={(open: () => void) => (
            <Button
              type="button"
              variant="ghost"
              color="error"
              size="sm"
              onClick={open}
            >
              {t("exam.layout.exitButton")}
            </Button>
          )}
        />
      </div>
    </header>
  );
};

function LoadHeader() {
  return (
    <header className="h-16 bg-bg-paper border-b border-divider px-6 flex items-center justify-between sticky top-0 z-50 shadow-sm">
      <div className="h-6 w-32 rounded-full bg-divider/60" />
      <div className="h-6 w-2/3 rounded-lg bg-divider/60" />
      <div className="h-6 w-32 rounded-full bg-divider/60" />
    </header>
  );
}

export default function ExamRootLayout() {
  const { testId } = Route.useParams();

  const { data, isError } = useStartOrResumeAttempt(testId);

  const attemptId = unwrap<AttemptState>(data?.data)?.id ?? "";

  const attemptQuery = useGetAttempt(attemptId, attemptId !== "");
  const attempt = unwrap<AttemptState>(attemptQuery.data);

  const validate =
    isError ||
    attemptId === "" ||
    attemptQuery.isLoading ||
    attemptQuery.isError ||
    !attempt;

  return (
    <div className="min-h-screen flex flex-col bg-bg-default text-text-primary selection:bg-primary-main/20">
      {validate ? <LoadHeader /> : <Header attempt={attempt} />}

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-8 space-y-2">
        {validate ? <LoadingCard /> : <Outlet />}
      </main>
    </div>
  );
}
