import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Route } from "..";
import { useGetSubscriptionPlans } from "../-api/subscriptionPlan.query";
import {
  DataTable,
  type BaseListParams,
  type ColumnDef,
} from "../../../../../../components/reusebale-components/DataTable";
import type { SubscriptionPlan } from "../-api/subscriptionPlan.type";
import SubscriptionPlanActionRow from "./ActionRow";
import Dialog from "../../../../../../components/ui/Dialog";
import Button from "../../../../../../components/ui/Button";
import { Plus } from "lucide-react";
import SubscriptionPlanForm from "./Form";
import PageHeader from "../../../../../../components/reusebale-components/PageHeader";
import Chip from "../../../../../../components/ui/Chip";
import formatDate from "../../../../../../components/utility/formatDate";

function DialogCreate() {
  const { t } = useTranslation();

  return (
    <Dialog
      isDynamic={true}
      trigger={(openDialog) => (
        <Button onClick={openDialog} startIcon={<Plus size={16} />}>
          {t("subscriptionPlan.actions.addButton")}
        </Button>
      )}
    >
      {(close) => (
        <div className="p-6 space-y-4 max-w-lg w-full">
          <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-gray-800">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {t("subscriptionPlan.dialog.createTitle")}
            </h3>
          </div>
          <SubscriptionPlanForm onSuccessCallback={() => close()} />
        </div>
      )}
    </Dialog>
  );
}

const formatCurrency = (val: number, language: string) =>
  new Intl.NumberFormat(
    language?.toLowerCase().startsWith("en") ? "en-US" : "id-ID",
    {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    },
  ).format(val);

function SubscriptionPlanManagement() {
  const { t, i18n } = useTranslation();
  const tableState = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { data, isLoading, isFetching } = useGetSubscriptionPlans(tableState);

  const handleStateChange = (newState: BaseListParams) => {
    navigate({
      search: (prev) => ({ ...prev, ...newState }),
      replace: true,
    });
  };

  const columns: ColumnDef<SubscriptionPlan>[] = [
    {
      header: t("subscriptionPlan.columns.name"),
      accessorKey: "name",
      sortable: true,
      filterType: "text",
      cell: (row) => (
        <div>
          <p className="font-medium text-gray-900 dark:text-gray-100">
            {row.name}
          </p>
          <code className="text-xs text-gray-500 font-mono">{row.code}</code>
        </div>
      ),
    },
    {
      header: t("subscriptionPlan.columns.targetAudience"),
      accessorKey: "targetAudience",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("subscriptionPlan.audiences.USER"), value: "USER" },
        {
          label: t("subscriptionPlan.audiences.ORGANIZATION"),
          value: "ORGANIZATION",
        },
      ],
      cell: (row) => (
        <Chip
          color={row.targetAudience === "ORGANIZATION" ? "warning" : "success"}
        >
          {t(`subscriptionPlan.audiences.${row.targetAudience}`)}
        </Chip>
      ),
    },
    {
      header: t("subscriptionPlan.columns.price"),
      accessorKey: "price",
      sortable: true,
      cell: (row) => (
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          {formatCurrency(row.price, i18n.language)}
        </span>
      ),
    },
    {
      header: t("subscriptionPlan.columns.duration"),
      accessorKey: "durationDays",
      sortable: true,
      cell: (row) =>
        t("subscriptionPlan.durationDays", { count: row.durationDays }),
    },
    {
      header: t("subscriptionPlan.columns.maxSeats"),
      accessorKey: "maxSeats",
      sortable: true,
      cell: (row) => (
        <span className="text-sm">
          {row.maxSeats
            ? t("subscriptionPlan.seatsCount", { count: row.maxSeats })
            : t("subscriptionPlan.unlimited")}
        </span>
      ),
    },
    {
      header: t("subscriptionPlan.columns.createdAt"),
      accessorKey: "createdAt",
      sortable: true,
      filterType: "date-range",
      cell: (row) => formatDate(row.createdAt),
    },
    {
      header: "",
      accessorKey: "actions",
      className: "w-4 text-right px-4",
      cell: (row) => (
        <SubscriptionPlanActionRow
          subscriptionPlan={row}
          key={`user-detail-${row.id}`}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("subscriptionPlan.title")}
        subtitle={t("subscriptionPlan.subtitle")}
        breadcrumbs={[t("subscriptionPlan.title")]}
        other={<DialogCreate />}
      />

      <DataTable<SubscriptionPlan>
        columns={columns}
        data={data?.data}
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

export default SubscriptionPlanManagement;
