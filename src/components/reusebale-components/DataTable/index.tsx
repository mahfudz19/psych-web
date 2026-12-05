import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  RotateCcw,
} from "lucide-react";
import { useEffect, useState, type HTMLAttributes } from "react";
import { useTranslation } from "react-i18next";
import { twMerge } from "tailwind-merge";
import type { PaginationMeta } from "../../../types";
import Button from "../../ui/Button";
import IconButton from "../../ui/IconButton";
import Input from "../../ui/Input";
import Paper from "../../ui/Paper";
import Select from "../../ui/Select";
import DateRangeFilter from "./DateRangeFilter";
import FacetedFilter from "./FacetedFilter";

export interface BaseListParams {
  page?: number;
  limit?: number;
  search?: string;
  filter?: string | string[];
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ColumnDef<T> {
  header: string;
  accessorKey: keyof T | string;
  sortable?: boolean;
  cell?: (row: T) => React.ReactNode;
  filterType?: "text" | "faceted" | "date-range";
  filterOptions?: { label: string; value: string }[];
  className?: HTMLAttributes<T>["className"];
  style?: HTMLAttributes<T>["style"];
}

interface DataTableProps<T, TState extends BaseListParams = BaseListParams> {
  columns: ColumnDef<T>[];
  data?: T[] | null;
  meta?: PaginationMeta | null;
  isLoading?: boolean;
  state: TState;
  onStateChange: (newState: TState) => void;
  variant?: "default" | "child";
  onRefresh?: () => void;
}

const parseFilterString = (filterParams?: string | string[]) => {
  const result: Record<string, string> = {};
  if (!filterParams) return result;

  const fields = Array.isArray(filterParams) ? filterParams : [filterParams];

  fields.forEach((field) => {
    const firstColonIdx = field.indexOf(":");
    if (firstColonIdx === -1) return;

    const key = field.slice(0, firstColonIdx);
    const remainder = field.slice(firstColonIdx + 1);
    const secondColonIdx = remainder.indexOf(":");

    if (secondColonIdx === -1) {
      result[key] = remainder;
      return;
    }

    const value = remainder.slice(secondColonIdx + 1);
    result[key] = value;
  });

  return result;
};

const buildFilterString = (filters: Record<string, string>) => {
  const parts: string[] = [];

  Object.entries(filters).forEach(([key, val]) => {
    if (!val || val.trim() === "") return;

    const isDateRange =
      /^\d{4}-\d{2}-\d{2}(T[^,]*)?,\d{4}-\d{2}-\d{2}(T[^,]*)?$/.test(val);

    if (isDateRange) {
      parts.push(`${key}:between:${val}`);
    } else if (val.includes(",")) {
      parts.push(`${key}:in:${val}`);
    } else {
      parts.push(`${key}:contains:${val}`);
    }
  });

  return parts.length > 0 ? parts : undefined;
};

// --- HELPER PAGINATION ---
const generatePagination = (currentPage: number, totalPages: number) => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 4, "...", totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [
      1,
      "...",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [
    1,
    "...",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "...",
    totalPages,
  ];
};

export function DataTable<T, TState extends BaseListParams = BaseListParams>({
  columns,
  data = [],
  meta,
  isLoading,
  state,
  variant = "default",
  onRefresh,
  onStateChange,
}: DataTableProps<T, TState>) {
  const isChild = variant === "child";
  const { t } = useTranslation();
  const [searchInput, setSearchInput] = useState(state.search || "");

  const [localFilters, setLocalFilters] = useState<Record<string, string>>(() =>
    parseFilterString(state.filter as string | string[]),
  );

  const emitCleanState = (newState: any) => {
    const cleanState = {
      ...newState,
      search: newState.search === "" ? undefined : newState.search,
      sortBy: newState.sortBy === "" ? undefined : newState.sortBy,
      sortOrder: newState.sortOrder === "" ? undefined : newState.sortOrder,
      filter:
        !newState.filter ||
        (Array.isArray(newState.filter) && newState.filter.length === 0)
          ? undefined
          : newState.filter,
    };
    onStateChange(cleanState as TState);
  };

  const hasActiveFilters = Boolean(
    searchInput ||
    Object.keys(localFilters).length > 0 ||
    state.search ||
    (Array.isArray(state.filter) ? state.filter.length > 0 : state.filter),
  );

  const handleResetFilters = () => {
    setSearchInput("");
    setLocalFilters({});
    emitCleanState({
      ...state,
      search: undefined,
      filter: undefined,
      page: undefined,
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== (state.search || "")) {
        emitCleanState({ ...state, search: searchInput, page: undefined });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput, state]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const currentFilterArr = Array.isArray(state.filter)
        ? state.filter
        : state.filter
          ? [state.filter]
          : [];

      const newFilterArr = buildFilterString(localFilters) || [];

      const currentFilterStr = JSON.stringify([...currentFilterArr].sort());
      const newFilterStr = JSON.stringify([...newFilterArr].sort());

      if (currentFilterStr !== newFilterStr) {
        emitCleanState({ ...state, filter: newFilterArr, page: undefined });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [localFilters, state]);

  const handleSort = (accessorKey: string, isSortable?: boolean) => {
    if (!isSortable) return;
    let newOrder: "asc" | "desc" = "asc";
    if (state.sortBy === accessorKey) {
      newOrder = state.sortOrder === "asc" ? "desc" : "asc";
    }
    emitCleanState({
      ...state,
      sortBy: accessorKey,
      sortOrder: newOrder,
      page: undefined,
    });
  };

  const handleFilterChange = (key: string, value: string) => {
    setLocalFilters((prev) => {
      if (value === "") {
        const newFilters = { ...prev };
        delete newFilters[key];
        return newFilters;
      }
      return { ...prev, [key]: value };
    });
  };

  const metaData = {
    ...meta,
    page: meta?.page || 1,
    limit: meta?.limit || 10,
    total: meta?.total || 0,
    totalPages: meta?.totalPages || 1,
  };

  return (
    <Paper
      className={`flex flex-col w-full overflow-hidden ${isChild ? "border border-divider shadow-none rounded-2xl" : ""}`}
    >
      {/* --- TOOLBAR UTAMA --- */}
      <div
        className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${isChild ? "p-2" : "p-4"} border-b border-divider`}
      >
        <div className="w-full flex gap-1 sm:w-72">
          <Input
            type="text"
            placeholder={t("common.table.searchPlaceholder")}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            size={isChild ? "sm" : undefined}
          />
          {hasActiveFilters && (
            <div className="flex items-center justify-center">
              <Button
                type="button"
                size="sm"
                color="warning"
                variant="ghost"
                onClick={handleResetFilters}
              >
                {t("common.table.reset", "Reset")}
              </Button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm text-text-secondary shrink-0">
          <div className="inline-flex items-center gap-1.5 rounded-2xl border border-divider bg-divider/25 px-3 py-1.5 text-sm">
            <span>{t("common.table.show")}</span>
            <Select
              value={state.limit || 10}
              onChange={(e) =>
                emitCleanState({
                  ...state,
                  limit: Number(e.target.value),
                  page: undefined,
                })
              }
              className="h-6 min-w-13 rounded-xl border-divider bg-divider/25 px-2 py-0 text-xs font-semibold shadow-2xs"
              size="sm"
            >
              {[5, 10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </Select>
            <span>{t("common.table.rows")}</span>
          </div>
          {onRefresh && (
            <IconButton
              size="sm"
              variant="ghost"
              color="info"
              loading={isLoading}
              onClick={onRefresh}
            >
              <RotateCcw size={18} />
            </IconButton>
          )}
        </div>
      </div>

      {/* --- AREA TABEL --- */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead
            className={`${isChild ? "bg-divider/50" : "bg-bg-paper"} text-text-secondary text-xs border-b border-divider`}
          >
            <tr className="uppercase tracking-wider">
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  onClick={() =>
                    handleSort(col.accessorKey as string, col.sortable)
                  }
                  className={twMerge(
                    `${isChild ? "px-3 py-2" : "px-6 py-4"} font-bold whitespace-nowrap`,
                    col.sortable
                      ? "cursor-pointer hover:bg-divider/20 select-none transition-colors"
                      : "",
                    col.className,
                  )}
                  style={col.style}
                >
                  <div className="flex items-center gap-2">
                    {col.header}

                    {col.sortable && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="1em"
                        height="1em"
                        viewBox="0 0 24 24"
                      >
                        <path d="M0 0h24v24H0z" fill="none" />
                        <path
                          fill="currentColor"
                          className={
                            state.sortBy === col.accessorKey &&
                            state.sortOrder === "asc"
                              ? "text-primary-main"
                              : "text-divider"
                          }
                          d="M6.227 11h11.547c.862 0 1.32-1.02.747-1.665L12.748 2.84a.998.998 0 0 0-1.494 0L5.479 9.335C4.906 9.98 5.364 11 6.227 11"
                        />
                        <path
                          fill="currentColor"
                          className={
                            state.sortBy === col.accessorKey &&
                            state.sortOrder === "desc"
                              ? "text-primary-main"
                              : "text-divider"
                          }
                          d="M11.253 21.159a.998.998 0 0 0 1.494 0l5.773-6.495c.574-.644.116-1.664-.747-1.664H6.227c-.862 0-1.32 1.02-.747 1.665z"
                        />
                      </svg>
                    )}
                  </div>
                </th>
              ))}
            </tr>

            <tr className="border-t border-divider bg-divider/10">
              {columns.map((col, idx) => (
                <th
                  key={`filter-${idx}`}
                  className={twMerge(
                    "font-normal align-top",
                    col.filterType
                      ? `min-w-48 ${isChild ? "px-2 py-1" : "px-3 py-2"}`
                      : "",
                    col.className,
                  )}
                  style={col.style}
                >
                  {col.filterType === "text" && (
                    <Input
                      type="text"
                      placeholder={t("common.table.filterPlaceholder")}
                      value={localFilters[col.accessorKey as string] || ""}
                      onChange={(e) =>
                        handleFilterChange(
                          col.accessorKey as string,
                          e.target.value,
                        )
                      }
                      size="sm"
                    />
                  )}
                  {col.filterType === "faceted" && col.filterOptions && (
                    <FacetedFilter
                      title={col.header}
                      options={col.filterOptions}
                      currentValue={
                        localFilters[col.accessorKey as string] || ""
                      }
                      onChange={(val) =>
                        handleFilterChange(col.accessorKey as string, val)
                      }
                    />
                  )}
                  {col.filterType === "date-range" && (
                    <DateRangeFilter
                      title={t("common.table.range")}
                      currentValue={
                        localFilters[col.accessorKey as string] || ""
                      }
                      onChange={(val) =>
                        handleFilterChange(col.accessorKey as string, val)
                      }
                    />
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-divider">
            {isLoading ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-12 text-center text-text-secondary"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <span className="w-6 h-6 border-2 border-primary-main border-t-transparent rounded-full animate-spin"></span>
                    <span className="text-sm font-medium animate-pulse">
                      {t("common.table.loading")}
                    </span>
                  </div>
                </td>
              </tr>
            ) : data?.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-12 text-center text-text-secondary"
                >
                  {t("common.table.noData")}
                </td>
              </tr>
            ) : (
              data?.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className="hover:bg-divider/10 transition-colors group"
                >
                  {columns.map((col, colIndex) => (
                    <td
                      key={colIndex}
                      className={twMerge(
                        `${isChild ? "px-3 py-2" : "px-6 py-4"} text-text-primary`,
                        col.className?.includes("w-1")
                          ? "whitespace-nowrap"
                          : "",
                        col.className,
                      )}
                      style={col.style}
                    >
                      {col.cell
                        ? col.cell(row)
                        : ((row[
                            col.accessorKey as keyof T
                          ] as React.ReactNode) ?? "-")}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* --- AREA PAGINASI RESPONSIVE --- */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 border-t border-divider bg-bg-paper">
        <div className="text-sm text-text-secondary text-center md:text-left">
          {t("common.table.showing", {
            from: (metaData.page - 1) * metaData.limit + 1,
            to: Math.min(metaData.page * metaData.limit, metaData.total),
            total: metaData.total,
          })}
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <IconButton
            disabled={metaData.page <= 1}
            variant="outlined"
            size="sm"
            onClick={() =>
              emitCleanState({
                ...state,
                page:
                  (state.page || 1) - 1 <= 1
                    ? undefined
                    : (state.page || 1) - 1,
              })
            }
          >
            <ChevronLeft className="w-4 h-4" />
          </IconButton>

          {/* Desktop Page Numbers */}
          <div className="hidden sm:flex items-center gap-1">
            {generatePagination(metaData.page, metaData.totalPages).map(
              (pageNum, idx) => {
                if (pageNum === "...") {
                  return (
                    <div
                      key={`ellipsis-${idx}`}
                      className="px-2 text-text-disabled"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </div>
                  );
                }
                const isActive = pageNum === metaData.page;
                return (
                  <button
                    key={`page-${pageNum}`}
                    onClick={() =>
                      emitCleanState({
                        ...state,
                        page:
                          Number(pageNum) === 1 ? undefined : Number(pageNum),
                      })
                    }
                    className={`min-w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary-main text-white"
                        : "text-text-secondary hover:bg-divider/20 hover:text-text-primary"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              },
            )}
          </div>

          {/* Mobile Page Indicator (Hanya muncul di layar HP) */}
          <div className="flex sm:hidden items-center justify-center px-4 text-sm font-medium text-text-primary">
            {metaData.page} / {metaData.totalPages}
          </div>

          <IconButton
            disabled={metaData.page >= metaData.totalPages}
            variant="outlined"
            size="sm"
            onClick={() =>
              emitCleanState({ ...state, page: (state.page || 1) + 1 })
            }
          >
            <ChevronRight className="w-4 h-4" />
          </IconButton>
        </div>
      </div>
    </Paper>
  );
}
