import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Clock, Eye, X, XCircle } from "lucide-react";
import {
  DataTable,
  type BaseListParams,
  type ColumnDef,
} from "../../../../../../../components/reusebale-components/DataTable";
import { useTransactionsByUserQuery } from "../../-api/user.query";
import type { TransactionHistoryItem } from "../../../../../_organization-and-individu/billing/-api/billing.type";
import Dialog from "../../../../../../../components/ui/Dialog";
import IconButton from "../../../../../../../components/ui/IconButton";
import Chip from "../../../../../../../components/ui/Chip";
import formatDate from "../../../../../../../components/utility/formatDate";

function Transactions({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "en" ? "en-US" : "id-ID";

  const [tableState, setTableState] = useState<BaseListParams>({
    page: 1,
    limit: 10,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const { data, isLoading, isFetching } = useTransactionsByUserQuery(
    userId,
    tableState,
  );

  const columns: ColumnDef<TransactionHistoryItem>[] = [
    {
      header: t("users.detail.transactions.columns.createdAt"),
      accessorKey: "createdAt",
      sortable: true,
      filterType: "date-range",
      cell: (row) => formatDate(row.createdAt, locale),
    },
    {
      header: t("users.detail.transactions.columns.reference"),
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
      header: t("users.detail.transactions.columns.paymentMethod"),
      accessorKey: "paymentMethod",
      sortable: true,
      cell: (row) => (
        <span className="font-medium text-text-primary">
          {row.paymentMethod || "-"}
        </span>
      ),
    },
    {
      header: t("users.detail.transactions.columns.amount"),
      accessorKey: "amount",
      sortable: true,
      cell: (row) => `Rp ${row.amount.toLocaleString(locale)}`,
    },
    {
      header: t("users.detail.transactions.columns.status"),
      accessorKey: "status",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("users.detail.transactions.statuses.PAID"), value: "PAID" },
        {
          label: t("users.detail.transactions.statuses.PENDING"),
          value: "PENDING",
        },
        {
          label: t("users.detail.transactions.statuses.EXPIRED"),
          value: "EXPIRED",
        },
        {
          label: t("users.detail.transactions.statuses.FAILED"),
          value: "FAILED",
        },
      ],
      cell: (row) => (
        <Chip
          color={
            row.status === "PAID"
              ? "success"
              : row.status === "PENDING"
                ? "warning"
                : "error"
          }
          startIcon={
            <>
              {row.status === "PAID" && <CheckCircle2 className="w-3 h-3" />}
              {row.status === "PENDING" && <Clock className="w-3 h-3" />}
              {(row.status === "FAILED" || row.status === "EXPIRED") && (
                <XCircle className="w-3 h-3" />
              )}
            </>
          }
        >
          {t(`users.detail.transactions.statuses.${row.status}`)}
        </Chip>
      ),
    },
    {
      header: t("users.detail.transactions.columns.paidAt"),
      accessorKey: "paidAt",
      sortable: true,
      cell: (row) => formatDate(row.paidAt, locale),
    },
    {
      header: t("users.detail.transactions.columns.actions"),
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
                  {t("users.detail.transactions.dialog.title")}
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
                    {t("users.detail.transactions.columns.reference")}
                  </span>
                  <span className="font-mono font-medium">
                    {row.referenceId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("users.detail.transactions.columns.status")}
                  </span>
                  <span className="font-bold">
                    {t(`users.detail.transactions.statuses.${row.status}`)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("users.detail.transactions.columns.amount")}
                  </span>
                  <span className="font-medium">
                    Rp {row.amount.toLocaleString(locale)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("users.detail.transactions.columns.paymentMethod")}
                  </span>
                  <span className="font-medium">
                    {row.paymentMethod || "-"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    {t("users.detail.transactions.columns.createdAt")}
                  </span>
                  <span className="font-medium">
                    {formatDate(row.createdAt, locale)}
                  </span>
                </div>
                {row.paidAt && (
                  <div className="flex justify-between">
                    <span className="text-text-secondary">
                      {t("users.detail.transactions.columns.paidAt")}
                    </span>
                    <span className="font-medium">
                      {formatDate(row.paidAt, locale)}
                    </span>
                  </div>
                )}
                {row.paidAt && (
                  <div className="flex justify-between">
                    <span className="text-text-secondary">
                      {t("users.detail.transactions.columns.paidAt")}
                    </span>
                    <span className="font-medium">
                      {formatDate(row.paidAt, locale)}
                    </span>
                  </div>
                )}
                {row.expiredAt && (
                  <div className="flex justify-between">
                    <span className="text-text-secondary">
                      {t("users.detail.transactions.dialog.expiredAt")}
                    </span>
                    <span className="font-medium">
                      {formatDate(row.expiredAt, locale)}
                    </span>
                  </div>
                )}
              </div>

              {row.subscription && (
                <>
                  <hr className="border-divider" />
                  <div>
                    <h4 className="font-bold text-text-primary mb-3">
                      {t("users.detail.transactions.dialog.subscriptionTitle")}
                    </h4>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-text-secondary">
                          {t(
                            "users.detail.transactions.dialog.subscriptionStatus",
                          )}
                        </span>
                        <span className="font-bold">
                          {t(
                            `users.detail.transactions.subscriptionStatuses.${row.subscription.status}`,
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">
                          {t("users.detail.transactions.dialog.startDate")}
                        </span>
                        <span className="font-medium">
                          {formatDate(row.subscription.startDate, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">
                          {t("users.detail.transactions.dialog.endDate")}
                        </span>
                        <span className="font-medium">
                          {formatDate(row.subscription.endDate, locale)}
                        </span>
                      </div>
                      {row.subscription.canceledAt && (
                        <div className="flex justify-between">
                          <span className="text-text-secondary">
                            {t("users.detail.transactions.dialog.canceledAt")}
                          </span>
                          <span className="font-medium">
                            {formatDate(row.subscription.canceledAt, locale)}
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
    <div className="space-y-4 animate-in fade-in duration-200">
      <div>
        <h3 className="text-base font-bold text-text-primary">
          {t("users.detail.transactions.title")}
        </h3>
        <p className="text-xs text-text-secondary">
          {t("users.detail.transactions.subtitle")}
        </p>
      </div>

      <DataTable<TransactionHistoryItem, BaseListParams>
        columns={columns}
        data={data?.data}
        meta={data?.meta}
        isLoading={isLoading || isFetching}
        state={tableState}
        onStateChange={setTableState}
      />
    </div>
  );
}

export default Transactions;
