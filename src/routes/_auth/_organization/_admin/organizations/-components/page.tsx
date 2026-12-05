import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useGetOrganizations } from "../../../-api/organization.query";
import {
  DataTable,
  type BaseListParams,
  type ColumnDef,
} from "../../../../../../components/reusebale-components/DataTable";
import type { Organization } from "../../../../../../types";
import { Route } from "../index";
import DetailOrganization from "./DetailOrganization";
import PageHeader from "../../../../../../components/reusebale-components/PageHeader";
import Chip from "../../../../../../components/ui/Chip";
import formatDate from "../../../../../../components/utility/formatDate";

function OrganizationsPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "en" ? "en-US" : "id-ID";
  const tableState = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const { data, isLoading, isFetching } = useGetOrganizations(tableState);

  const handleStateChange = (newState: BaseListParams) => {
    navigate({
      search: (prev) => {
        const nextSearch = { ...prev, ...newState };
        return nextSearch;
      },
      replace: true,
    });
  };

  const columns: ColumnDef<Organization>[] = [
    {
      header: t("organizations.columns.name"),
      accessorKey: "name",
      sortable: true,
      filterType: "text",
      cell: (row) => (
        <div>
          <p className="font-medium text-text-primary">{row.name}</p>
          <p className="text-xs text-text-secondary">{row.email || "-"}</p>
        </div>
      ),
    },
    {
      header: t("organizations.columns.plan"),
      accessorKey: "plan",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("organizations.plans.free_trial"), value: "free_trial" },
        { label: t("organizations.plans.free"), value: "free" },
        { label: t("organizations.plans.premium"), value: "premium" },
        { label: t("organizations.plans.enterprise"), value: "enterprise" },
      ],
    },
    {
      header: t("organizations.columns.status"),
      accessorKey: "status",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("organizations.statuses.active"), value: "true" },
        { label: t("organizations.statuses.inactive"), value: "false" },
      ],
      cell: (row) => (
        <Chip color={row.status ? "success" : "error"}>
          {row.status
            ? t("organizations.statuses.active")
            : t("organizations.statuses.inactive")}
        </Chip>
      ),
    },
    {
      header: t("organizations.columns.createdAt"),
      accessorKey: "createdAt",
      sortable: true,
      filterType: "date-range",
      cell: (row) => formatDate(row.createdAt, locale),
    },
    {
      header: "",
      accessorKey: "actions",
      className: "w-4 text-right px-4",
      cell: (row) => (
        <DetailOrganization id={row.id} key={`detail-${row.id}`} />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("organizations.title")}
        subtitle={t("organizations.subtitle")}
        breadcrumbs={[t("organizations.title")]}
      />

      <DataTable<Organization>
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

export default OrganizationsPage;
