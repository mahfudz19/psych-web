import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useGetUsers } from "../-api/user.query";
import type { Users } from "../-api/user.type";
import {
  DataTable,
  type BaseListParams,
  type ColumnDef,
} from "../../../../../../components/reusebale-components/DataTable";
import { Route } from "../index";
import IconButton from "../../../../../../components/ui/IconButton";
import { Eye } from "lucide-react";
import PageHeader from "../../../../../../components/reusebale-components/PageHeader";
import Chip from "../../../../../../components/ui/Chip";
import formatDate from "../../../../../../components/utility/formatDate";

function UsersPage() {
  const { t, i18n } = useTranslation();
  const tableState = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { data, isLoading, isFetching } = useGetUsers(tableState);

  const handleStateChange = (newState: BaseListParams) => {
    navigate({
      search: (prev) => {
        const nextSearch = { ...prev, ...newState };
        return nextSearch;
      },
      replace: true,
    });
  };

  const columns: ColumnDef<Users>[] = [
    {
      header: t("users.columns.fullName"),
      accessorKey: "fullName",
      sortable: true,
      filterType: "text",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.fullName}</p>
          <p className="text-xs">{row.email}</p>
        </div>
      ),
    },
    {
      header: t("users.columns.accountType"),
      accessorKey: "accountType",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("users.accountTypes.INDIVIDUAL"), value: "INDIVIDUAL" },
        { label: t("users.accountTypes.ORGANIZATION"), value: "ORGANIZATION" },
      ],
      cell: (row) => (
        <Chip color={row.accountType === "INDIVIDUAL" ? "info" : "warning"}>
          {t(`users.accountTypes.${row.accountType}`)}
        </Chip>
      ),
    },
    {
      header: t("users.columns.status"),
      accessorKey: "status",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("users.statuses.ACTIVE"), value: "ACTIVE" },
        { label: t("users.statuses.PENDING"), value: "PENDING" },
        { label: t("users.statuses.SUSPENDED"), value: "SUSPENDED" },
      ],
      cell: (row) => {
        const isOpt = row.status === "ACTIVE";
        return (
          <Chip color={isOpt ? "success" : "error"}>
            {t(`users.statuses.${row.status}`)}
          </Chip>
        );
      },
    },
    {
      header: t("users.columns.referralCode"),
      accessorKey: "referralCode",
      sortable: false,
    },
    {
      header: t("users.columns.createdAt"),
      accessorKey: "createdAt",
      filterType: "date-range",
      sortable: true,
      cell: (row) => formatDate(row.createdAt, i18n.language),
    },
    {
      header: "",
      accessorKey: "actions",
      className: "w-4 text-right px-4",
      cell: (row) => (
        <Link to={`${row.id}`}>
          <IconButton variant="text" size="sm" color="info">
            <Eye size={16} />
          </IconButton>
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("users.title")}
        subtitle={t("users.subtitle")}
        breadcrumbs={[t("users.title")]}
      />

      <DataTable<Users>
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

export default UsersPage;
