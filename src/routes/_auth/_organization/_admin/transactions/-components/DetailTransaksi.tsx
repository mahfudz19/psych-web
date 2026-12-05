import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import type { AdminTransactionsInfo } from "../-api/transactions.type";
import Dialog from "../../../../../../components/ui/Dialog";
import IconButton from "../../../../../../components/ui/IconButton";
import { Check, Copy, ExternalLink, Eye, User, X } from "lucide-react";
import toast from "../../../../../../components/ui/Toast";
import formatDate from "../../../../../../components/utility/formatDate";

export const HandleCopy = ({
  value,
  label,
}: {
  value: string;
  label: string;
}) => {
  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    navigator.clipboard.writeText(value);
    setIsCopied(true);
    toast.success(t("transactions.copy.success", { label }));

    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`p-1 rounded-lg transition-all duration-200 inline-flex items-center justify-center ${
        isCopied
          ? "text-success-main bg-success-main/10 scale-105"
          : "text-text-disabled hover:text-primary-main hover:bg-divider/10 active:scale-95"
      }`}
      title={
        isCopied
          ? t("transactions.copy.copiedTitle")
          : t("transactions.copy.copyTitle", { label })
      }
    >
      {isCopied ? (
        <Check className="w-3.5 h-3.5 animate-in zoom-in-50 duration-200" />
      ) : (
        <Copy className="w-3.5 h-3.5" />
      )}
    </button>
  );
};

function DetailTransaksi({ row }: { row: AdminTransactionsInfo }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.toLowerCase().startsWith("en")
    ? "en-US"
    : "id-ID";

  return (
    <Dialog
      trigger={(open) => (
        <IconButton variant="text" size="sm" color="info" onClick={open}>
          <Eye className="w-4 h-4" />
        </IconButton>
      )}
    >
      {(close) => (
        <div className="p-6 flex flex-col gap-6 max-w-lg w-full">
          <div className="flex justify-between items-center border-b border-divider pb-4">
            <div>
              <h3 className="text-lg font-bold text-text-primary">
                {t("transactions.detail.title")}
              </h3>
              <p className="text-xs text-text-secondary font-mono">
                {t("transactions.detail.refPrefix", { ref: row.referenceId })}
              </p>
            </div>
            <IconButton variant="text" color="error" onClick={close} size="sm">
              <X className="w-4 h-4" />
            </IconButton>
          </div>

          {/* Troubleshooting Info Pelanggan */}
          <div className="bg-bg-default p-4 rounded-2xl border border-divider space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-text-primary border-b border-divider pb-2 mb-1">
              <User className="w-4 h-4 text-primary-main" />
              {t("transactions.detail.customerInfo")}
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">
                {t("transactions.detail.name")}
              </span>
              <span className="font-semibold">{row.subscriberName || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">
                {t("transactions.detail.email")}
              </span>
              <span className="font-mono font-medium">
                {row.subscriberEmail || "-"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">
                {t("transactions.detail.subscriberType")}
              </span>
              <span className="font-bold uppercase">
                {t(`transactions.subscriberTypes.${row.subscriberType}`)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">
                {t("transactions.detail.subscriberId")}
              </span>
              <span className="font-mono text-[11px] text-text-secondary">
                {row.subscriberId || "-"}
              </span>
            </div>
          </div>

          {/* Detail Transaksi & Xendit */}
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-text-secondary">
                {t("transactions.detail.paymentStatus")}
              </span>
              <span className="font-bold uppercase px-2 py-0.5 rounded text-xs bg-divider/20">
                {t(`transactions.statuses.${row.status}`)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-text-secondary">
                {t("transactions.xenditInvoiceIdLabel")}
              </span>
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold">
                <span>{row.xenditInvoiceId || "-"}</span>
                {row.xenditInvoiceId && (
                  <HandleCopy
                    value={row.xenditInvoiceId}
                    label={t("transactions.xenditInvoiceIdLabel")}
                  />
                )}
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">
                {t("transactions.columns.plan")}
              </span>
              <span className="font-bold">
                {row.planName || row.planCode || "-"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">
                {t("transactions.columns.amount")}
              </span>
              <span className="font-extrabold text-primary-main">
                Rp {row.amount.toLocaleString(locale)} {row.currency || "IDR"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">
                {t("transactions.columns.paymentMethod")}
              </span>
              <span className="font-medium">{row.paymentMethod || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">
                {t("transactions.detail.createdAt")}
              </span>
              <span className="font-medium">{formatDate(row.createdAt)}</span>
            </div>
            {row.paidAt && (
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  {t("transactions.detail.paidAt")}
                </span>
                <span className="font-medium text-success-main">
                  {formatDate(row.paidAt)}
                </span>
              </div>
            )}
            {row.expiredAt && (
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  {t("transactions.detail.expiredAt")}
                </span>
                <span className="font-medium">{formatDate(row.expiredAt)}</span>
              </div>
            )}
            {row.checkoutUrl && row.status === "PENDING" && (
              <div className="pt-2">
                <a
                  href={row.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-primary-main text-white font-semibold text-xs hover:bg-primary-dark transition-colors"
                >
                  {t("transactions.detail.openXenditCheckout")}{" "}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* Detail Langganan jika ada */}
          {row.subscription && (
            <>
              <hr className="border-divider" />
              <div className="space-y-3 text-sm">
                <h4 className="font-bold text-text-primary">
                  {t("transactions.detail.subscriptionTitle")}
                </h4>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("transactions.detail.subscriptionId")}
                  </span>
                  <span className="font-mono text-xs">
                    {row.subscription.subscriptionId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("transactions.detail.subscriptionStatus")}
                  </span>
                  <span className="font-bold uppercase">
                    {t(
                      `transactions.subscriptionStatuses.${row.subscription.status}`,
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("transactions.detail.startDate")}
                  </span>
                  <span>
                    {formatDate(row.subscription.startDate, { noTime: true })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("transactions.detail.endDate")}
                  </span>
                  <span>
                    {formatDate(row.subscription.endDate, { noTime: true })}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </Dialog>
  );
}

export default DetailTransaksi;
