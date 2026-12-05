import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Clock,
  CreditCard,
  Lock,
  Receipt,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState, type Dispatch } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useCheckout, useGetSubscriptionPlans } from "../-api/billing.query";
import Button from "../../../../../components/ui/Button";
import Skeleton from "../../../../../components/ui/Skeleton";
import type { SubscriptionPlan as SP } from "../../../_organization/_admin/subscription-plan-management/-api/subscriptionPlan.type";
import Card from "../../../../../components/ui/Card";

type SubscriptionPlan = Omit<SP, "createdAt" | "updatedAt">;

const Actions = (props: SelectedPlanProps) => {
  const { selectedPlan, setSelectedPlan } = props;
  const { t } = useTranslation();

  const { mutate: doCheckout, isPending: isCheckingOut } = useCheckout();

  const handleConfirmCheckout = () => {
    if (!selectedPlan) return;

    doCheckout({ planCode: selectedPlan.code });
  };

  return (
    <>
      <Button
        variant="outlined"
        color="neutral"
        fullWidth
        onClick={() => setSelectedPlan(null)}
        disabled={isCheckingOut}
      >
        {t("common.cancel")}
      </Button>
      <Button
        variant="contained"
        color="primary"
        fullWidth
        loading={isCheckingOut}
        disabled={isCheckingOut}
        onClick={handleConfirmCheckout}
        startIcon={<CreditCard className="w-4 h-4" />}
      >
        {t("billing.proceedToPayment")}
      </Button>
    </>
  );
};

interface SelectedPlanProps {
  selectedPlan: SubscriptionPlan;
  setSelectedPlan: Dispatch<SubscriptionPlan | null>;
}

const SelectedPlan = ({ selectedPlan, setSelectedPlan }: SelectedPlanProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.toLowerCase().startsWith("en")
    ? "en-US"
    : "id-ID";
  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <Card className="p-6 md:p-8 shadow-lg space-y-6">
        <div className="flex items-center gap-3 border-b border-divider pb-4">
          <div className="w-12 h-12 bg-primary-main/10 text-primary-main rounded-2xl flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-extrabold text-text-primary ">
              {t("billing.confirmTitle")}
            </h2>
            <p className="text-xs text-text-secondary">
              {t("billing.confirmSubtitle")}
            </p>
          </div>
        </div>

        {/* Rincian Ringkasan */}
        <div className="bg-bg-default border border-divider rounded-2xl p-5 space-y-3 text-sm">
          <div className="flex justify-between items-center pb-3 border-b border-divider">
            <span className="text-text-secondary">
              {t("billing.selectedPlan")}
            </span>
            <span className="font-bold text-text-primary">
              {selectedPlan.name}
            </span>
          </div>

          <div className="flex justify-between items-center pb-3 border-b border-divider">
            <span className="text-text-secondary">
              {t("billing.subscriptionDuration")}
            </span>
            <span className="font-medium text-text-primary">
              {t("billing.durationDays", { count: selectedPlan.durationDays })}
            </span>
          </div>

          {(selectedPlan.maxSeats || 0) > 0 && (
            <div className="flex justify-between items-center pb-3 border-b border-divider">
              <span className="text-text-secondary">
                {t("billing.seatCapacity")}
              </span>
              <span className="font-medium text-text-primary">
                {t("billing.seatsCount", { count: selectedPlan.maxSeats || 0 })}
              </span>
            </div>
          )}

          <div className="flex justify-between items-center pt-1 text-base font-bold">
            <span className="text-text-primary">
              {t("billing.totalPayment")}
            </span>
            <span className="text-primary-main">
              Rp {selectedPlan.price.toLocaleString(locale)}
            </span>
          </div>
        </div>

        {/* Jaminan Pembayaran */}
        <div className="flex items-center gap-2 text-xs text-text-secondary bg-success-main/5 p-3 rounded-xl border border-success-main/20">
          <ShieldCheck className="w-4 h-4 text-success-main shrink-0" />
          <span>{t("billing.securePaymentNotice")}</span>
        </div>

        {/* Tombol Aksi */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Actions
            selectedPlan={selectedPlan}
            setSelectedPlan={setSelectedPlan}
          />
        </div>
      </Card>
    </div>
  );
};

const Plans = ({
  setSelectedPlan,
}: Omit<SelectedPlanProps, "selectedPlan" | "setReferenceId">) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.toLowerCase().startsWith("en")
    ? "en-US"
    : "id-ID";
  const navigate = useNavigate();
  const { data, isLoading, error } = useGetSubscriptionPlans();

  if (error) {
    return (
      <Card className="p-8 text-center shadow-sm max-w-xl mx-auto mt-4">
        <div className="w-16 h-16 bg-error-main/10 text-error-main rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Lock className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-text-primary mb-2">
          {t("billing.accessDeniedTitle")}
        </h3>
        <p className="text-text-secondary text-sm leading-relaxed mb-6">
          {t("billing.accessDeniedDesc")}
        </p>
        <Button
          variant="outlined"
          color="primary"
          startIcon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => navigate({ to: "/dashboard" })}
        >
          {t("common.backToDashboard")}
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-text-secondary border-y border-divider py-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-success-main" />
          <span>{t("billing.trust.ssl")}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-info-main" />
          <span>{t("billing.trust.instant")}</span>
        </div>
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-warning-main" />
          <span>{t("billing.trust.noHiddenFees")}</span>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-wrap justify-center gap-6 items-stretch">
          {[1, 2, 3].map((i) => (
            <div key={i} className="w-full lg:w-[calc(33.333%-1rem)] max-w-sm">
              <Skeleton
                height={380}
                variant="rounded"
                className="w-full rounded-3xl"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-6 items-stretch">
          {data?.data?.map((plan) => {
            const isPopular = plan.recommended;
            return (
              <Card
                key={plan.id}
                className={`relative w-full lg:w-[calc(33.333%-1rem)] max-w-sm p-6 lg:p-8 flex flex-col justify-between transition-all ${
                  isPopular
                    ? "border-primary-main shadow-xl ring-2 ring-primary-main/20"
                    : "border-divider shadow-sm"
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-primary-main text-white text-[10px] font-extrabold uppercase px-3 py-1 rounded-full">
                    {t("billing.recommended")}
                  </div>
                )}
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xl font-bold text-text-primary">
                        {plan.name}
                      </h3>
                      {(plan.maxSeats || 0) > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-bg-default px-2.5 py-1 rounded-full text-text-secondary border border-divider">
                          <Users className="w-3 h-3" />
                          {t("billing.seatsCount", {
                            count: plan.maxSeats || 0,
                          })}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-secondary uppercase font-semibold">
                      {t("billing.planCode", { code: plan.code })}
                    </p>
                  </div>
                  <div className="border-b border-divider pb-6">
                    <span className="text-3xl font-extrabold text-text-primary">
                      Rp {plan.price.toLocaleString(locale)}
                    </span>
                    <span className="text-xs text-text-secondary font-medium ml-1">
                      / {t("billing.durationDays", { count: plan.durationDays })}
                    </span>
                  </div>
                  <ul className="space-y-3 text-sm text-text-secondary">
                    <li className="flex items-start gap-2.5">
                      <div className="w-4 h-4 rounded-full bg-success-main/10 text-success-main flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                      <span>
                        <Trans
                          i18nKey="billing.activePeriod"
                          values={{ count: plan.durationDays }}
                          components={{ bold: <strong /> }}
                        />
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <div className="w-4 h-4 rounded-full bg-success-main/10 text-success-main flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                      <span>
                        {(plan.maxSeats || 0) > 0
                          ? t("billing.maxUsers", {
                              count: plan.maxSeats || 0,
                            })
                          : t("billing.fullIndividualAccess")}
                      </span>
                    </li>
                  </ul>
                </div>
                <div className="pt-8">
                  <Button
                    variant={isPopular ? "contained" : "outlined"}
                    color="primary"
                    fullWidth
                    onClick={() => setSelectedPlan(plan)}
                    startIcon={<CreditCard className="w-4 h-4" />}
                  >
                    {t("billing.buyNow")}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

const SubscriptionPlans = () => {
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(
    null,
  );

  if (selectedPlan) {
    return (
      <SelectedPlan
        selectedPlan={selectedPlan}
        setSelectedPlan={setSelectedPlan}
      />
    );
  }
  return <Plans setSelectedPlan={setSelectedPlan} />;
};

export default SubscriptionPlans;
