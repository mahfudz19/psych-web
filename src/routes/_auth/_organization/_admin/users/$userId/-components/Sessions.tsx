import { useState } from "react";
import { Laptop, Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  DataTable,
  type BaseListParams,
  type ColumnDef,
} from "../../../../../../../components/reusebale-components/DataTable";
import { useSessionsByUserIdQuery } from "../../-api/user.query";
import type { Session } from "../../../../../../../types/user";
import Chip from "../../../../../../../components/ui/Chip";
import formatDate from "../../../../../../../components/utility/formatDate";

function Sessions({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "en" ? "en-US" : "id-ID";

  const [tableState, setTableState] = useState<BaseListParams>({
    page: 1,
    limit: 10,
    sortBy: "lastActive",
    sortOrder: "desc",
  });

  const { data, isLoading, isFetching } = useSessionsByUserIdQuery(
    userId,
    tableState,
  );

  const columns: ColumnDef<Session>[] = [
    {
      header: t("profile.sessions.columns.device", "Perangkat"),
      accessorKey: "deviceInfo",
      filterType: "text",
      cell: (row) => {
        const isMobile =
          row.deviceInfo?.os?.toLowerCase().includes("android") ||
          row.deviceInfo?.os?.toLowerCase().includes("ios");
        const Icon = isMobile ? Smartphone : Laptop;

        return (
          <div className="flex items-center gap-3">
            <Icon className="w-5 h-5 text-text-secondary shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-text-primary">
                  {row.deviceInfo?.os ||
                    t(
                      "profile.sessions.unknownDevice",
                      "Perangkat Tidak Diketahui",
                    )}{" "}
                  • {row.deviceInfo?.browser || "Browser"}
                </p>
                {row.isCurrentSession && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-success-main/10 text-success-main border border-success-main/20">
                    {t("profile.sessions.currentSession", "Perangkat Ini")}
                  </span>
                )}
              </div>
              <p className="text-xs text-text-secondary">
                {row.deviceInfo?.browserVersion
                  ? `v${row.deviceInfo.browserVersion}`
                  : ""}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      header: t("profile.sessions.columns.locationIp", "Lokasi & IP"),
      accessorKey: "ip",
      filterType: "text",
      cell: (row) => (
        <div>
          <p className="font-mono text-xs text-text-primary">
            {row.deviceInfo?.ip || "-"}
          </p>
          <p className="text-xs text-text-secondary">
            {row.deviceInfo?.location ||
              t("profile.sessions.unknownLocation", "Lokasi Tidak Diketahui")}
          </p>
        </div>
      ),
    },
    {
      header: t("profile.sessions.columns.lastActive", "Terakhir Aktif"),
      accessorKey: "lastActive",
      sortable: true,
      filterType: "date-range",
      cell: (row) => (
        <p className="text-xs">{formatDate(row.lastActive, locale)}</p>
      ),
    },
    {
      header: t("profile.sessions.columns.status", "Status"),
      accessorKey: "status",
      filterType: "faceted",
      filterOptions: [
        { value: "active", label: t("users.detail.sessions.statuses.active") },
        {
          value: "revoked",
          label: t("users.detail.sessions.statuses.revoked"),
        },
        {
          value: "expired",
          label: t("users.detail.sessions.statuses.expired"),
        },
        {
          value: "rotated",
          label: t("users.detail.sessions.statuses.rotated"),
        },
      ],
      cell: (row) => (
        <Chip color={row.status === "active" ? "success" : "neutral"}>
          {t(`users.detail.sessions.statuses.${row.status}`)}
        </Chip>
      ),
    },
  ];

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <div>
        <h3 className="text-base font-bold text-text-primary">
          {t("users.detail.sessions.title")}
        </h3>
        <p className="text-xs text-text-secondary">
          {t("users.detail.sessions.subtitle")}
        </p>
      </div>

      <DataTable<Session>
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

export default Sessions;
