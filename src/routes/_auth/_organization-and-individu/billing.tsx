import {
  createFileRoute,
  Outlet,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  CreditCard,
  HelpCircle,
  History,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import Tabs from "../../../components/ui/Tabs";
import Tab from "../../../components/ui/Tabs/Tab";
import Card from "../../../components/ui/Card";

export const Route = createFileRoute(
  "/_auth/_organization-and-individu/billing",
)({ component: BillingLayout });

const BILLING_TABS = [
  { value: "payment", path: "/billing" },
  { value: "history", path: "/billing/history" },
] as const;

function BillingLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const currentTab = location.pathname.startsWith("/billing/history")
    ? "history"
    : "payment";

  const handleTabChange = (val: string) => {
    const targetPath =
      BILLING_TABS.find((tab) => tab.value === val)?.path || "/billing";
    navigate({ to: targetPath });
  };

  return (
    <div className="space-y-6">
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="space-y-2 whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-primary-main/10 text-primary-main">
            <Sparkles className="w-3.5 h-3.5" /> {t("billing.badge")}
          </span>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">
            {t("billing.title")}
          </h1>
        </div>

        <div>
          <Tabs value={currentTab} onChange={handleTabChange}>
            <Tab
              value="payment"
              label={
                <span className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  {t("billing.tabs.payment")}
                </span>
              }
            />
            <Tab
              value="history"
              label={
                <span className="flex items-center gap-2">
                  <History className="w-4 h-4" />
                  {t("billing.tabs.history")}
                </span>
              }
            />
          </Tabs>
        </div>
      </div>

      <div className="max-w-4xl mx-auto space-y-6">
        <Outlet />

        {/* Card Bantuan WhatsApp Admin */}
        <Card className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-success-main/10 text-success-main shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                {t("billing.help.title")}
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                {t("billing.help.subtitle")}
              </p>
            </div>
          </div>

          <AdminContact />
        </Card>
      </div>
    </div>
  );
}

const AdminContact = () => {
  const { t } = useTranslation();
  const WA_NUMBER = "6281937093667";
  const WA_MESSAGE = encodeURIComponent(t("billing.help.waMessage"));
  const WA_LINK = `https://wa.me/${WA_NUMBER}?text=${WA_MESSAGE}`;

  return (
    <a
      href={WA_LINK}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-success-main hover:bg-success-dark text-white text-xs font-bold transition-all shadow-sm shrink-0 active:scale-95"
    >
      <MessageSquare className="w-4 h-4" />
      {t("billing.help.contactAdmin")}
    </a>
  );
};

export default BillingLayout;
