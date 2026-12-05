import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, Clock, Search, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useTranslation } from "react-i18next";
import { twMerge } from "tailwind-merge";
import { useAuthStore } from "../../../utils/authStore";
import Dialog from "../../ui/Dialog";
import IconButton from "../../ui/IconButton";
import MenuItem from "../../ui/Menu/MenuItem";
import type { color } from "../../ui/Type";
import { getAuthorizedFlatMenus, type FlatNavItem } from "../Sidebar/menu";

const RECENT_SEARCHES_KEY = "psych_recent_searches";

const ACCENT_PALETTE = [
  {
    color: "primary" as color,
    iconBg: "bg-primary-main/15 text-primary-main",
    cardHover: "hover:border-primary-main/40 hover:bg-primary-main/8",
  },
  {
    color: "secondary" as color,
    iconBg:
      "bg-secondary-main/15 text-secondary-dark dark:text-secondary-light",
    cardHover: "hover:border-secondary-main/40 hover:bg-secondary-main/8",
    titleHover:
      "group-hover:text-secondary-dark dark:group-hover:text-secondary-light",
  },
  {
    color: "info" as color,
    iconBg: "bg-info-main/15 text-info-main",
    cardHover: "hover:border-info-main/40 hover:bg-info-main/8",
  },
  {
    color: "success" as color,
    iconBg: "bg-success-main/15 text-success-main",
    cardHover: "hover:border-success-main/40 hover:bg-success-main/8",
  },
  {
    color: "warning" as color,
    iconBg: "bg-warning-main/15 text-warning-main",
    cardHover: "hover:border-warning-main/40 hover:bg-warning-main/8",
  },
  {
    color: "error" as color,
    iconBg: "bg-error-main/15 text-error-main",
    cardHover: "hover:border-error-main/40 hover:bg-error-main/8",
  },
];

interface SearchableMenuItem extends FlatNavItem {
  name: string;
  groupLabel: string;
  parentName?: string;
}

const recentSearchStore = {
  raw:
    typeof window !== "undefined"
      ? localStorage.getItem(RECENT_SEARCHES_KEY)
      : null,
  listeners: new Set<() => void>(),

  subscribe(callback: () => void) {
    recentSearchStore.listeners.add(callback);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === RECENT_SEARCHES_KEY) {
        recentSearchStore.refresh();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      recentSearchStore.listeners.delete(callback);
    };
  },

  getSnapshot() {
    return recentSearchStore.raw;
  },

  refresh() {
    recentSearchStore.raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    recentSearchStore.listeners.forEach((cb) => cb());
  },
};

export function SearchMenu() {
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const recentRaw = useSyncExternalStore(
    recentSearchStore.subscribe,
    recentSearchStore.getSnapshot,
    () => recentSearchStore.raw,
  );

  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const openDialogRef = useRef<
    ((e?: React.MouseEvent | Element | Event) => void) | null
  >(null);
  const closeDialogRef = useRef<(() => void) | null>(null);

  const isMac =
    typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const authorizedMenus = useMemo<SearchableMenuItem[]>(() => {
    return getAuthorizedFlatMenus(user).map((item) => ({
      ...item,
      name: t(item.titleKey as never),
      groupLabel: t(item.groupLabelKey as never),
      parentName: item.parentTitleKey
        ? t(item.parentTitleKey as never)
        : undefined,
    }));
  }, [user, t]);

  const recentSearches = useMemo(() => {
    if (!recentRaw) return [];
    try {
      const paths = JSON.parse(recentRaw) as string[];
      return paths
        .map((path) => authorizedMenus.find((am) => am.path === path))
        .filter((item): item is SearchableMenuItem => !!item);
    } catch {
      return [];
    }
  }, [recentRaw, authorizedMenus]);

  const filteredResults = useMemo(() => {
    if (!search.trim()) return [];
    const keyword = search.toLowerCase();
    return authorizedMenus
      .filter(
        (menu) =>
          menu.name.toLowerCase().includes(keyword) ||
          menu.groupLabel.toLowerCase().includes(keyword) ||
          menu.parentName?.toLowerCase().includes(keyword) ||
          menu.path.toLowerCase().includes(keyword),
      )
      .slice(0, 8);
  }, [search, authorizedMenus]);

  const openModal = useCallback((e?: React.MouseEvent | Element | Event) => {
    setSearch("");
    setActiveIndex(0);
    openDialogRef.current?.(e);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openModal();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [openModal]);

  const saveToHistory = (menu: SearchableMenuItem) => {
    const newRecent = [
      menu,
      ...recentSearches.filter((r) => r.path !== menu.path),
    ].slice(0, 5);
    localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(newRecent.map((r) => r.path)),
    );
    recentSearchStore.refresh();
  };

  const handleSelect = (menu: SearchableMenuItem) => {
    saveToHistory(menu);
    setSearch("");
    closeDialogRef.current?.();
    navigate({ to: menu.path });
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const items = search ? filteredResults : recentSearches;
    if (items.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < items.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : items.length - 1));
    } else if (e.key === "Enter" && items[activeIndex]) {
      e.preventDefault();
      handleSelect(items[activeIndex]);
    }
  };

  const handleRemoveRecent = (
    e: React.MouseEvent | React.KeyboardEvent,
    path: string,
  ) => {
    e.stopPropagation();
    const newPaths = recentSearches
      .map((r) => r.path)
      .filter((p) => p !== path);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(newPaths));
    recentSearchStore.refresh();
  };

  const handleClearHistory = () => {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
    recentSearchStore.refresh();
  };

  const quickLinks = authorizedMenus.slice(0, 6);

  return (
    <Dialog
      isDynamic={false}
      maxWidth="xl"
      className="overflow-hidden h-[80dvh] md:h-145 max-h-dvh"
      trigger={(openDialog) => {
        openDialogRef.current = openDialog;
        return (
          <>
            <button
              type="button"
              onClick={(e) => openModal(e)}
              className="hidden md:flex focus:outline-primary-main items-center gap-3 px-3 h-10 border border-divider/70 bg-bg-paper/70 hover:bg-bg-paper hover:border-primary-main/40 transition-all duration-200 group w-56 rounded-2xl"
            >
              <Search className="w-4 h-4 text-text-secondary shrink-0" />
              <span className="flex-1 text-left text-xs font-medium text-text-secondary truncate">
                {t("topbar.search.trigger")}
              </span>
              <kbd className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border border-divider bg-bg-default text-[11px] font-bold text-text-secondary">
                <span>{isMac ? "⌘" : "Ctrl"}</span>K
              </kbd>
            </button>

            <IconButton
              variant="text"
              size="sm"
              onClick={(e) => openModal(e)}
              aria-label={t("topbar.search.trigger")}
              className="md:hidden"
            >
              <Search className="w-5 h-5" />
            </IconButton>
          </>
        );
      }}
    >
      {(closeDialog) => {
        closeDialogRef.current = closeDialog;
        return (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="p-4 border-b border-divider/60 bg-bg-default/50">
              <div className="flex items-center gap-3 px-3.5 rounded-2xl border border-divider bg-bg-paper shadow-xs focus-within:border-primary-main focus-within:ring-2 focus-within:ring-primary-main/20 transition-all">
                <Search className="w-5 h-5 text-text-secondary shrink-0" />
                <input
                  ref={inputRef}
                  autoFocus
                  type="text"
                  placeholder={`${t("topbar.search.placeholder")} (${isMac ? "⌘K" : "Ctrl+K"})`}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    if (activeIndex !== 0) setActiveIndex(0);
                  }}
                  onKeyDown={handleInputKeyDown}
                  className="w-full py-3 bg-transparent text-sm font-medium text-text-primary placeholder:text-text-disabled focus:outline-none"
                />
                {search ? (
                  <IconButton
                    variant="text"
                    size="sm"
                    color="error"
                    onClick={() => {
                      setSearch("");
                      setActiveIndex(0);
                      inputRef.current?.focus();
                    }}
                    aria-label={t("topbar.search.clear")}
                  >
                    <X className="w-4 h-4" />
                  </IconButton>
                ) : (
                  <kbd className="hidden md:flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-divider bg-bg-default text-xs font-bold text-text-secondary shrink-0">
                    {isMac ? "⌘" : "Ctrl"}K
                  </kbd>
                )}
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1 custom-scrollbar flex flex-col gap-4">
              {search ? (
                <div className="flex flex-col gap-1">
                  {filteredResults.length > 0 ? (
                    filteredResults.map((item, i) => {
                      const accent = ACCENT_PALETTE[i % ACCENT_PALETTE.length];
                      return (
                        <MenuItem
                          key={item.path}
                          id={`search-result-${i}`}
                          rippleColor={accent.color}
                          iconStart={
                            <div
                              className={twMerge(
                                "w-9 h-9 rounded-xl flex items-center justify-center",
                                accent.iconBg,
                              )}
                            >
                              {item.icon}
                            </div>
                          }
                          iconEnd={
                            <ChevronRight className="w-4 h-4 text-text-disabled" />
                          }
                          onClick={() => handleSelect(item)}
                          active={i === activeIndex}
                          className={twMerge(
                            "group transition-all duration-200 rounded-2xl p-2.5",
                            i === activeIndex
                              ? "bg-primary-main/10 shadow-xs"
                              : "hover:bg-divider/20",
                          )}
                        >
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span
                                className={twMerge(
                                  "text-sm",
                                  i === activeIndex
                                    ? "font-bold text-primary-main"
                                    : "font-medium text-text-primary",
                                )}
                              >
                                {item.name}
                              </span>
                              {item.parentName && (
                                <span className="text-xs text-text-secondary opacity-70 italic">
                                  ({item.parentName})
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-text-secondary opacity-75 truncate">
                              {item.groupLabel} · {item.path}
                            </span>
                          </div>
                        </MenuItem>
                      );
                    })
                  ) : (
                    <div className="flex-1 py-12 m-auto flex flex-col items-center justify-center text-center opacity-60 gap-2">
                      <div className="w-14 h-14 rounded-full bg-divider/30 flex items-center justify-center text-text-secondary">
                        <Search className="w-7 h-7" />
                      </div>
                      <p className="text-sm font-bold text-text-primary">
                        {t("topbar.search.noResults")}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {t("topbar.search.noResultsHint")}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex-1 flex flex-col">
                    <div className="flex items-center justify-between mb-3">
                      <p className="uppercase tracking-widest text-text-secondary text-xs font-bold">
                        {t("topbar.search.recent")}
                      </p>
                      {recentSearches.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearHistory}
                          className="text-xs font-bold text-text-secondary/70 hover:text-error-main transition-colors uppercase tracking-tight"
                        >
                          {t("topbar.search.clear")}
                        </button>
                      )}
                    </div>

                    {recentSearches.length > 0 ? (
                      <div className="space-y-1">
                        {recentSearches.map((item, i) => (
                          <MenuItem
                            key={item.path}
                            id={`recent-search-${i}`}
                            iconStart={
                              <div className="w-8 h-8 rounded-xl bg-divider/40 flex items-center justify-center text-text-secondary">
                                <Clock className="w-4 h-4" />
                              </div>
                            }
                            iconEnd={
                              <div className="flex items-center gap-2">
                                <span
                                  role="button"
                                  tabIndex={0}
                                  aria-label={t("topbar.search.clear")}
                                  onClick={(e) =>
                                    handleRemoveRecent(e, item.path)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      handleRemoveRecent(e, item.path);
                                    }
                                  }}
                                  className="p-1 rounded-md text-error-main opacity-0 group-hover:opacity-100 hover:bg-error-main/10 transition-opacity"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </span>
                                <ChevronRight className="w-4 h-4 group-hover:text-primary-main transition-colors opacity-40" />
                              </div>
                            }
                            onClick={() => handleSelect(item)}
                            active={i === activeIndex}
                            className={twMerge(
                              "text-sm group transition-all duration-200 rounded-2xl",
                              i === activeIndex
                                ? "bg-primary-main/10"
                                : "hover:bg-divider/20",
                            )}
                          >
                            {item.name}
                          </MenuItem>
                        ))}
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center py-8 px-4 border border-dashed border-divider rounded-2xl bg-bg-default/50">
                        <div className="w-10 h-10 rounded-full bg-bg-paper shadow-xs flex items-center justify-center mb-3 text-text-disabled border border-divider">
                          <Clock className="w-5 h-5" />
                        </div>
                        <p className="text-xs text-text-secondary text-center max-w-55 leading-relaxed opacity-75">
                          {t("topbar.search.emptyHistory")}
                        </p>
                      </div>
                    )}
                  </div>

                  {quickLinks.length > 0 && (
                    <div className="shrink-0">
                      <p className="uppercase tracking-widest text-text-secondary text-xs font-bold mb-2">
                        {t("topbar.search.quickLinks")}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {quickLinks.map((link, i) => {
                          const accent =
                            ACCENT_PALETTE[i % ACCENT_PALETTE.length];
                          return (
                            <MenuItem
                              key={link.path}
                              rippleColor={accent.color}
                              className={twMerge(
                                "px-3 py-2.5 rounded-2xl border border-divider/60 bg-bg-paper shadow-xs hover:shadow-sm transition-all group",
                                accent.cardHover,
                              )}
                              iconStart={
                                <div
                                  className={twMerge(
                                    "w-8 h-8 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform",
                                    accent.iconBg,
                                  )}
                                >
                                  {link.icon}
                                </div>
                              }
                              onClick={() => handleSelect(link)}
                            >
                              <span
                                className={twMerge(
                                  "font-semibold text-xs text-text-primary transition-colors",
                                )}
                              >
                                {link.name}
                              </span>
                            </MenuItem>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="hidden md:flex p-3 border-divider/60 bg-bg-default/50 border-t items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <kbd className="px-1.5 py-0.5 rounded border border-divider bg-bg-paper text-xs font-bold text-text-secondary shadow-xs">
                    ESC
                  </kbd>
                  <span className="text-xs text-text-secondary">
                    {t("topbar.search.closeHint")}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <kbd className="px-1.5 py-0.5 rounded border border-divider bg-bg-paper text-xs font-bold text-text-secondary shadow-xs">
                    ↵
                  </kbd>
                  <span className="text-xs text-text-secondary">
                    {t("topbar.search.selectHint")}
                  </span>
                </div>
              </div>
              <span className="text-xs text-text-secondary italic">
                psych-web
              </span>
            </div>
          </div>
        );
      }}
    </Dialog>
  );
}

export default SearchMenu;
