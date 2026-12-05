import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  Archive,
  CheckCircle,
  MoreVertical,
  Plus,
  Settings,
  Trash,
  X,
} from "lucide-react";
import { Route } from "..";
import {
  useArchiveTestDefinitionMutation,
  useDeleteTestDefinitionMutation,
  useGetTestDefinitions,
  usePublishTestDefinitionMutation,
} from "../-api/test-definitions.query";
import type { TestDefinition } from "../-api/test-definitions.type";
import {
  DataTable,
  type BaseListParams,
  type ColumnDef,
} from "../../../../../../components/reusebale-components/DataTable";
import PageHeader from "../../../../../../components/reusebale-components/PageHeader";
import Button from "../../../../../../components/ui/Button";
import Dialog from "../../../../../../components/ui/Dialog";
import IconButton from "../../../../../../components/ui/IconButton";
import Menu from "../../../../../../components/ui/Menu";
import MenuDivider from "../../../../../../components/ui/Menu/MenuDivider";
import MenuItem from "../../../../../../components/ui/Menu/MenuItem";
import DialogEdit from "./DialogEdit";
import TestDefinitionForm from "./Form";

function DialogCreate() {
  const { t } = useTranslation();

  return (
    <Dialog
      isDynamic={true}
      dismissible={false}
      trigger={(openDialog) => (
        <Button onClick={openDialog} startIcon={<Plus size={16} />}>
          {t("testManagement.actions.createNew")}
        </Button>
      )}
      scroll="paper"
      maxWidth="4xl"
    >
      {(close) => (
        <>
          <div className="p-4 flex items-center justify-between border-b border-divider">
            <h3 className="text-lg font-semibold">
              {t("testManagement.dialog.createTitle")}
            </h3>
            <IconButton variant="text" size="sm" onClick={close} color="error">
              <X size={20} />
            </IconButton>
          </div>
          <TestDefinitionForm onSuccessCallback={() => close()} />
        </>
      )}
    </Dialog>
  );
}

function ActionMenu({ row }: { row: TestDefinition }) {
  const { t } = useTranslation();
  const navigate = useNavigate({ from: Route.fullPath });
  const publishMutation = usePublishTestDefinitionMutation();
  const archiveMutation = useArchiveTestDefinitionMutation();
  const deleteMutation = useDeleteTestDefinitionMutation();

  const handlePublish = () => {
    if (confirm(t("testManagement.confirm.publish"))) {
      publishMutation.mutate(row.id);
    }
  };

  const handleArchive = () => {
    if (confirm(t("testManagement.confirm.archive"))) {
      archiveMutation.mutate(row.id);
    }
  };

  const handleDelete = () => {
    if (confirm(t("testManagement.confirm.delete"))) {
      deleteMutation.mutate(row.id);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <Menu
        trigger={
          <IconButton size="sm" variant="text">
            <MoreVertical size={16} />
          </IconButton>
        }
        position="bottom-end"
      >
        {(close) => (
          <div className="p-1 min-w-40">
            <MenuItem
              iconStart={<Settings size={16} />}
              onClick={() => {
                close();
                navigate({ to: row.id });
              }}
            >
              {t("testManagement.actions.builderDetail")}
            </MenuItem>

            {row.status === "DRAFT" && <DialogEdit id={row.id} />}

            {row.status === "DRAFT" && (
              <MenuItem
                iconStart={<CheckCircle size={16} />}
                onClick={() => {
                  close();
                  handlePublish();
                }}
                className="text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
              >
                {t("testManagement.actions.publish")}
              </MenuItem>
            )}

            {row.status === "ACTIVE" && (
              <MenuItem
                iconStart={<Archive size={16} />}
                onClick={() => {
                  close();
                  handleArchive();
                }}
                className="text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20"
              >
                {t("testManagement.actions.archive")}
              </MenuItem>
            )}

            {row.status === "DRAFT" && (
              <>
                <MenuDivider />
                <MenuItem
                  iconStart={<Trash size={16} />}
                  onClick={() => {
                    close();
                    handleDelete();
                  }}
                  className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  {t("testManagement.actions.delete")}
                </MenuItem>
              </>
            )}
          </div>
        )}
      </Menu>
    </div>
  );
}

export default function TestManagement() {
  const { t } = useTranslation();
  const tableState = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const handleStateChange = (newState: BaseListParams) => {
    navigate({ search: (prev) => ({ ...prev, ...newState }), replace: true });
  };

  const { data, isLoading, isFetching, refetch } =
    useGetTestDefinitions(tableState);

  const columns: ColumnDef<TestDefinition>[] = [
    {
      header: t("testManagement.columns.name"),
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
      header: t("testManagement.columns.category"),
      accessorKey: "category",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("testManagement.categoriesShort.ABILITY"), value: "ABILITY" },
        {
          label: t(
            "testManagement.categoriesShort.PERSONALITY_FORCED_CHOICE",
          ),
          value: "PERSONALITY_FORCED_CHOICE",
        },
        {
          label: t("testManagement.categoriesShort.PERSONALITY_SCALE"),
          value: "PERSONALITY_SCALE",
        },
        {
          label: t("testManagement.categoriesShort.INTEREST"),
          value: "INTEREST",
        },
        {
          label: t("testManagement.categoriesShort.SPEED_ENDURANCE"),
          value: "SPEED_ENDURANCE",
        },
        {
          label: t("testManagement.categoriesShort.PROJECTIVE"),
          value: "PROJECTIVE",
        },
        {
          label: t("testManagement.categoriesShort.MANAGEMENT"),
          value: "MANAGEMENT",
        },
      ],
      cell: (row) => (
        <span className="text-sm text-gray-600 dark:text-gray-300">
          {t(`testManagement.categoriesShort.${row.category}`)}
        </span>
      ),
    },
    {
      header: t("testManagement.columns.status"),
      accessorKey: "status",
      sortable: true,
      filterType: "faceted",
      filterOptions: [
        { label: t("testManagement.statuses.ACTIVE"), value: "ACTIVE" },
        { label: t("testManagement.statuses.DRAFT"), value: "DRAFT" },
        { label: t("testManagement.statuses.ARCHIVED"), value: "ARCHIVED" },
      ],
      cell: (row) => (
        <span
          className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${
            row.status === "ACTIVE"
              ? "bg-green-50 text-green-700 border-green-100 dark:bg-green-950 dark:text-green-300 dark:border-green-800"
              : row.status === "DRAFT"
                ? "bg-yellow-50 text-yellow-700 border-yellow-100 dark:bg-yellow-950 dark:text-yellow-300 dark:border-yellow-800"
                : "bg-gray-50 text-gray-700 border-gray-100 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-800"
          }`}
        >
          {t(`testManagement.statuses.${row.status}`)}
        </span>
      ),
    },
    {
      header: t("testManagement.columns.details"),
      accessorKey: "totalItems",
      cell: (row) => (
        <div className="text-sm text-gray-600 dark:text-gray-300">
          <p>{t("testManagement.details.items", { count: row.totalItems })}</p>
          <p className="text-xs text-gray-400">
            {t("testManagement.details.minutes", {
              count: row.estimatedMinutes,
            })}
          </p>
        </div>
      ),
    },
    {
      header: t("testManagement.columns.target"),
      accessorKey: "targetAge",
      cell: (row) => (
        <div className="text-sm text-gray-600 dark:text-gray-300">
          <p>
            {t("testManagement.details.ageRange", {
              min: row.targetAge?.min || 0,
              max: row.targetAge?.max || "∞",
            })}
          </p>
          <p className="text-xs text-gray-400">
            {t("testManagement.details.minEducation", {
              value: row.minEducation || "-",
            })}
          </p>
        </div>
      ),
    },
    {
      header: t("testManagement.columns.actions"),
      accessorKey: "id",
      cell: (row) => <ActionMenu row={row} />,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("testManagement.title")}
        subtitle={t("testManagement.subtitle")}
        other={<DialogCreate />}
        breadcrumbs={[t("testManagement.breadcrumb")]}
      />

      <DataTable
        columns={columns}
        data={data?.data || []}
        meta={data?.meta}
        state={tableState}
        onStateChange={handleStateChange}
        isLoading={isLoading || isFetching}
        onRefresh={refetch}
      />
    </>
  );
}
