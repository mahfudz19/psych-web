import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Clock, Eye, X, XCircle } from "lucide-react";
import { useGetTransactionHistory } from "../../-api/billing.query";
import type { TransactionHistoryItem } from "../../-api/billing.type";
import {
  DataTable,
  type BaseListParams,
  type ColumnDef,
} from "../../../../../../components/reusebale-components/DataTable";
import Dialog from "../../../../../../components/ui/Dialog";
import IconButton from "../../../../../../components/ui/IconButton";
import formatDate from "../../../../../../components/utility/formatDate";
import { Route } from "../index";

const HistoryContent = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.toLowerCase().startsWith("en")
    ? "en-US"
    : "id-ID";
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const tableState: BaseListParams = {
    page: search.page ?? 1,
    limit: search.limit ?? 10,
    search: search.search,
    sortBy: search.sortBy,
    sortOrder: search.sortOrder,
    filter: search.filter,
  };

  const handleStateChange = (
    updater: BaseListParams | ((prev: BaseListParams) => BaseListParams),
  ) => {
    const nextState =
      typeof updater === "function" ? updater(tableState) : updater;
    navigate({
      search: (prev) => ({
        ...prev,
        ...nextState,
      }),
      replace: true,
    });
  };

  const { data: historyRes, isLoading: isLoadingHistory } =
    useGetTransactionHistory(tableState);

  const columns: ColumnDef<TransactionHistoryItem>[] = [
    {
      header: t("billing.history.columns.createdAt"),
      accessorKey: "createdAt",
      sortable: true,
      filterType: "date-range",
      cell: (row) => formatDate(row.createdAt, { noTime: true }),
    },
    {
      header: t("billing.history.columns.reference"),
      accessorKey: "referenceId",
      sortable: true,
      filterType: "text",
      cell: (row) => (
        <code className="font-mono text-xs text-text-primary">
          {row.referenceId}
        </code>
      ),
    },
    {
      header: t("billing.history.columns.paymentMethod"),
      accessorKey: "paymentMethod",
      sortable: true,
      cell: (row) => (
        <span className="font-medium text-text-primary">
          {row.paymentMethod || "-"}
        </span>
      ),
    },
    {
      header: t("billing.history.columns.amount"),
      accessorKey: "amount",
      sortable: true,
      cell: (row) => `Rp ${row.amount.toLocaleString(locale)}`,
    },
    {
      header: t("billing.history.columns.status"),
      accessorKey: "status",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("billing.history.statuses.PAID"), value: "PAID" },
        { label: t("billing.history.statuses.PENDING"), value: "PENDING" },
        { label: t("billing.history.statuses.EXPIRED"), value: "EXPIRED" },
        { label: t("billing.history.statuses.FAILED"), value: "FAILED" },
      ],
      cell: (row) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase ${
            row.status === "PAID"
              ? "bg-success-main/10 text-success-main"
              : row.status === "PENDING"
                ? "bg-warning-main/10 text-warning-main"
                : "bg-error-main/10 text-error-main"
          }`}
        >
          {row.status === "PAID" && <CheckCircle2 className="w-3 h-3" />}
          {row.status === "PENDING" && <Clock className="w-3 h-3" />}
          {(row.status === "FAILED" || row.status === "EXPIRED") && (
            <XCircle className="w-3 h-3" />
          )}
          {t(`billing.history.statuses.${row.status}`)}
        </span>
      ),
    },
    {
      header: t("billing.history.columns.paidAt"),
      accessorKey: "paidAt",
      sortable: true,
      cell: (row) => formatDate(row.paidAt, { noTime: true }),
    },
    {
      header: t("billing.history.columns.actions"),
      accessorKey: "referenceId",
      cell: (row) => (
        <Dialog
          trigger={(open) => (
            <IconButton variant="text" size="sm" color="info" onClick={open}>
              <Eye className="w-4 h-4" />
            </IconButton>
          )}
        >
          {(close) => (
            <div className="p-6 flex flex-col gap-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-text-primary">
                  {t("billing.history.dialog.title")}
                </h3>
                <IconButton
                  variant="text"
                  color="error"
                  onClick={close}
                  size="sm"
                >
                  <X className="w-4 h-4" />
                </IconButton>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("billing.history.columns.reference")}
                  </span>
                  <span className="font-mono font-medium">
                    {row.referenceId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("billing.history.columns.status")}
                  </span>
                  <span className="font-bold">
                    {t(`billing.history.statuses.${row.status}`)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("billing.history.columns.amount")}
                  </span>
                  <span className="font-medium">
                    Rp {row.amount.toLocaleString(locale)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("billing.history.columns.paymentMethod")}
                  </span>
                  <span className="font-medium">
                    {row.paymentMethod || "-"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("billing.history.columns.createdAt")}
                  </span>
                  <span className="font-medium">
                    {formatDate(row.createdAt)}
                  </span>
                </div>
                {row.paidAt && (
                  <div className="flex justify-between">
                    <span className="text-text-secondary">
                      {t("billing.history.columns.paidAt")}
                    </span>
                    <span className="font-medium">
                      {formatDate(row.paidAt)}
                    </span>
                  </div>
                )}
                {row.expiredAt && (
                  <div className="flex justify-between">
                    <span className="text-text-secondary">
                      {t("billing.history.dialog.expiredAt")}
                    </span>
                    <span className="font-medium">
                      {formatDate(row.expiredAt)}
                    </span>
                  </div>
                )}
              </div>

              {row.subscription && (
                <>
                  <hr className="border-divider" />
                  <div>
                    <h4 className="font-bold text-text-primary mb-3">
                      {t("billing.history.dialog.subscriptionTitle")}
                    </h4>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-text-secondary">
                          {t("billing.history.dialog.subscriptionStatus")}
                        </span>
                        <span className="font-bold">
                          {t(
                            `billing.history.subscriptionStatuses.${row.subscription.status}`,
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">
                          {t("billing.history.dialog.startDate")}
                        </span>
                        <span className="font-medium">
                          {formatDate(row.subscription.startDate)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">
                          {t("billing.history.dialog.endDate")}
                        </span>
                        <span className="font-medium">
                          {formatDate(row.subscription.endDate)}
                        </span>
                      </div>
                      {row.subscription.canceledAt && (
                        <div className="flex justify-between">
                          <span className="text-text-secondary">
                            {t("billing.history.dialog.canceledAt")}
                          </span>
                          <span className="font-medium">
                            {formatDate(row.subscription.canceledAt)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </Dialog>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={historyRes?.data}
      meta={historyRes?.meta}
      isLoading={isLoadingHistory}
      state={tableState}
      onStateChange={handleStateChange}
    />
  );
};

export default HistoryContent;
