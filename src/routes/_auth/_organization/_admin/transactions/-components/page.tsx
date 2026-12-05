import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  XCircle,
} from "lucide-react";
import { useTransactionsQuery } from "../-api/transactions.query";
import type { AdminTransactionsInfo } from "../-api/transactions.type";
import {
  DataTable,
  type BaseListParams,
  type ColumnDef,
} from "../../../../../../components/reusebale-components/DataTable";

import { Route } from "../index";
import DetailTransaksi, { HandleCopy } from "./DetailTransaksi";
import PageHeader from "../../../../../../components/reusebale-components/PageHeader";
import Card from "../../../../../../components/ui/Card";
import Chip from "../../../../../../components/ui/Chip";
import formatDate from "../../../../../../components/utility/formatDate";

function TransactionsPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.toLowerCase().startsWith("en")
    ? "en-US"
    : "id-ID";
  const navigate = useNavigate({ from: Route.fullPath });
  const tableState = Route.useSearch();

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

  const { data, isLoading, isFetching } = useTransactionsQuery(tableState);

  const transactionsList = data?.data || [];
  const totalPaidAmount = transactionsList
    .filter((t) => t.status === "PAID")
    .reduce((acc, curr) => acc + curr.amount, 0);

  const paidCount = transactionsList.filter((t) => t.status === "PAID").length;
  const pendingCount = transactionsList.filter(
    (t) => t.status === "PENDING",
  ).length;
  const failedOrExpiredCount = transactionsList.filter(
    (t) => t.status === "FAILED" || t.status === "EXPIRED",
  ).length;

  const columns: ColumnDef<AdminTransactionsInfo>[] = [
    {
      header: t("transactions.columns.date"),
      accessorKey: "createdAt",
      sortable: true,
      filterType: "date-range",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium text-xs">
            {formatDate(row.createdAt, { noTime: true })}
          </p>
          {row.paidAt && (
            <p className="text-[11px] text-success-main font-medium">
              {t("transactions.paidPrefix")}{" "}
              {formatDate(row.paidAt, {
                noTime: true,
                year: undefined,
              })}
            </p>
          )}
        </div>
      ),
    },
    {
      header: t("transactions.columns.customer"),
      accessorKey: "subscriberEmail",
      filterType: "text",
      cell: (row) => (
        <div>
          <p className="font-bold text-text-primary text-xs">
            {row.subscriberName || t("transactions.noName")}
          </p>
          <p className="text-xs text-text-secondary font-mono">
            {row.subscriberEmail || "-"}
          </p>
          <span className="inline-block mt-1 px-1.5 py-0.5 text-[10px] font-bold rounded bg-divider/20 text-text-secondary uppercase">
            {t(`transactions.subscriberTypes.${row.subscriberType}`)}
          </span>
        </div>
      ),
    },
    {
      header: t("transactions.columns.referenceInvoice"),
      accessorKey: "referenceId",
      sortable: true,
      filterType: "text",
      cell: (row) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1">
            <code className="font-mono text-xs font-bold text-text-primary">
              {row.referenceId}
            </code>
            <HandleCopy
              value={row.referenceId}
              label={t("transactions.refIdLabel")}
            />
          </div>
          {row.xenditInvoiceId && (
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-mono text-text-secondary bg-bg-default px-1.5 py-0.5 rounded border border-divider">
                Xendit: {row.xenditInvoiceId}
              </span>
              <HandleCopy
                value={row.xenditInvoiceId}
                label={t("transactions.xenditInvoiceIdLabel")}
              />
            </div>
          )}
        </div>
      ),
    },
    {
      header: t("transactions.columns.plan"),
      accessorKey: "planName",
      cell: (row) => (
        <span className="font-semibold text-text-primary text-xs">
          {row.planName || row.planCode || "-"}
        </span>
      ),
    },
    {
      header: t("transactions.columns.paymentMethod"),
      accessorKey: "paymentMethod",
      sortable: true,
      cell: (row) => (
        <span className="font-medium text-text-primary text-xs">
          {row.paymentMethod || "-"}
        </span>
      ),
    },
    {
      header: t("transactions.columns.amount"),
      accessorKey: "amount",
      sortable: true,
      cell: (row) => (
        <span className="font-bold text-text-primary">
          Rp {row.amount.toLocaleString(locale)}
        </span>
      ),
    },
    {
      header: t("transactions.columns.status"),
      accessorKey: "status",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("transactions.statuses.PAID"), value: "PAID" },
        { label: t("transactions.statuses.PENDING"), value: "PENDING" },
        { label: t("transactions.statuses.EXPIRED"), value: "EXPIRED" },
        { label: t("transactions.statuses.FAILED"), value: "FAILED" },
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
          {t(`transactions.statuses.${row.status}`)}
        </Chip>
      ),
    },
    {
      header: t("transactions.columns.actions"),
      accessorKey: "referenceId",
      cell: (row) => <DetailTransaksi row={row} />,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("transactions.title")}
        subtitle={t("transactions.subtitle")}
        breadcrumbs={[t("transactions.title")]}
      />

      {/* Ringkasan Laporan Keuangan & Perilaku */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-text-secondary font-medium">
              {t("transactions.summary.totalRevenueTitle")}
            </p>
            <p className="text-xl font-extrabold text-success-main mt-1">
              Rp {totalPaidAmount.toLocaleString(locale)}
            </p>
            <p className="text-[11px] text-text-secondary mt-0.5">
              {t("transactions.summary.totalRevenueSub", { count: paidCount })}
            </p>
          </div>
          <div className="p-3 bg-success-main/10 text-success-main rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-text-secondary font-medium">
              {t("transactions.summary.paymentRatioTitle")}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-bold text-success-main">
                {t("transactions.summary.paidRatio", { count: paidCount })}
              </span>
              <span className="text-xs font-bold text-warning-main">
                {t("transactions.summary.pendingRatio", {
                  count: pendingCount,
                })}
              </span>
              <span className="text-xs font-bold text-error-main">
                {t("transactions.summary.failedRatio", {
                  count: failedOrExpiredCount,
                })}
              </span>
            </div>
            <p className="text-[11px] text-text-secondary mt-1">
              {t("transactions.summary.totalRecorded", {
                count: data?.meta?.total ?? transactionsList.length,
              })}
            </p>
          </div>
          <div className="p-3 bg-primary-main/10 text-primary-main rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-text-secondary font-medium">
              {t("transactions.summary.xenditAuditTitle")}
            </p>
            <p className="text-xs font-bold text-text-primary mt-1">
              {t("transactions.summary.xenditAuditSub")}
            </p>
            <p className="text-[11px] text-text-secondary mt-0.5">
              {t("transactions.summary.xenditAuditDesc")}
            </p>
          </div>
          <div className="p-3 bg-warning-main/10 text-warning-main rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </Card>
      </div>

      <DataTable<AdminTransactionsInfo>
        columns={columns}
        data={transactionsList}
        meta={data?.meta}
        isLoading={isLoading || isFetching}
        state={{
          ...tableState,
          sortBy: tableState.sortBy || "createdAt",
          sortOrder: tableState.sortOrder || "desc",
        }}
        onStateChange={handleStateChange}
      />
    </>
  );
}

export default TransactionsPage;
