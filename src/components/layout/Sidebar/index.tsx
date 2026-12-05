import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { twMerge } from "tailwind-merge";
import { useSidebar } from "../../../contexts/SidebarContext";
import { getAuthorizedMenuGroups, type NavGroup, type NavItem } from "./menu";
import { authStore } from "../../../utils/authStore";
import { Ad, ChevronsLeft, ChevronsRight } from "lucide-react";
import Tooltip from "../../ui/Tooltip";
import useMediaQuery from "../../utility/useMediaQuery";

const GroupItem = (props: { item: NavItem; dynamicMenu: NavGroup[] }) => {
  const { item, dynamicMenu } = props;

  const { isMini, toggleMobile } = useSidebar();
  const isDesktop = useMediaQuery("lg");
  const location = useLocation();
  const { t } = useTranslation();

  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);

  const hasChildren = item.children && item.children.length > 0;
  const isExpanded = expandedMenus.includes(item.titleKey);

  const handleToggleExpand = (titleKey: string) => {
    setExpandedMenus((prev) =>
      prev.includes(titleKey)
        ? prev.filter((item) => item !== titleKey)
        : [...prev, titleKey],
    );
  };

  useEffect(() => {
    const activeKeys = dynamicMenu
      .flatMap((group) => group.items)
      .filter((item) =>
        item.children?.some(
          (child) =>
            child.path &&
            (location.pathname === child.path ||
              location.pathname.startsWith(`${child.path}/`)),
        ),
      )
      .map((item) => item.titleKey);

    if (activeKeys.length > 0) {
      setExpandedMenus((prev) => Array.from(new Set([...prev, ...activeKeys])));
    }
  }, [location.pathname, dynamicMenu]);

  return (
    <div className="relative">
      <Tooltip
        disabled={!isMini || !isDesktop}
        position={hasChildren ? "right-top" : "right-center"}
        interactive={hasChildren}
        arrow
        classNames={{
          children: "block w-full",
          tooltip:
            "p-1 ml-3 bg-primary-dark text-primary-contrast border-primary-contrast/20 shadow-xl rounded-2xl",
        }}
        title={(close) =>
          hasChildren ? (
            <div className="w-52">
              <div className="py-3 px-5 font-bold text-xs text-primary-contrast">
                {t(item.titleKey as any)}
              </div>
              <div className="border-b border-primary-contrast/20 mx-4" />
              <div className="p-1">
                {(item.children || []).map((c, i) => (
                  <Link
                    key={i}
                    to={c.path!}
                    onClick={() => {
                      close();
                      if (!isDesktop) toggleMobile();
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-primary-contrast/70 hover:text-primary-contrast hover:bg-primary-contrast/10 [&.active]:text-primary-contrast [&.active]:bg-primary-contrast/20 [&.active]:font-bold transition-all"
                  >
                    {c.icon}
                    <span>{t(c.titleKey as any)}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="px-3.5 py-2 font-semibold text-xs whitespace-nowrap">
              {t(item.titleKey as any)}
            </div>
          )
        }
      >
        {hasChildren ? (
          <button
            onClick={() => handleToggleExpand(item.titleKey)}
            className={`w-full overflow-hidden flex items-center py-2.5 ${isMini ? "pl-4.5 pr-0.5" : "px-3"} justify-between rounded-xl text-xs font-medium text-primary-contrast/80 hover:bg-primary-contrast/10 hover:text-primary-contrast transition-all focus:outline-none`}
          >
            <div className="flex items-center">
              {item.icon}
              <span
                className={`ml-3 transition-all duration-300 whitespace-nowrap ${isMini ? "lg:w-0 lg:opacity-0" : ""}`}
              >
                {t(item.titleKey as any)}
              </span>
            </div>
            <svg
              className={`w-4 h-4 transition-transform duration-200 ${isMini ? "lg:hidden" : ""} ${isExpanded ? "rotate-90" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        ) : (
          <Link
            to={item.path!}
            onClick={() => !isDesktop && toggleMobile()}
            className={`overflow-hidden flex items-center py-2.5 ${isMini ? "pl-4.5 pr-0.5" : "px-3"} rounded-xl text-xs font-medium text-primary-contrast/80 hover:bg-primary-contrast/10 hover:text-primary-contrast [&.active]:bg-primary-contrast/25 [&.active]:text-primary-contrast [&.active]:shadow-inner [&.active]:font-bold transition-all duration-200`}
          >
            {item.icon}
            <span
              className={`ml-3 transition-all duration-300 whitespace-nowrap ${isMini ? "lg:w-0 lg:opacity-0" : ""}`}
            >
              {t(item.titleKey as any)}
            </span>
          </Link>
        )}
      </Tooltip>

      {hasChildren && (
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out ${isMini ? "lg:max-h-0" : ""} ${isExpanded ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}`}
        >
          <div className="ml-5 pl-2 border-l border-primary-contrast/20">
            {(item.children || []).map((c, i) => (
              <Link
                key={i}
                to={c.path!}
                className="flex items-center whitespace-nowrap gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-primary-contrast/70 hover:text-primary-contrast hover:bg-primary-contrast/10 [&.active]:text-primary-contrast [&.active]:bg-primary-contrast/20 [&.active]:font-bold transition-all"
              >
                {t(c.titleKey as any)}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export function Sidebar() {
  const { isMobileOpen, isMini, toggleMobile, toggleMini } = useSidebar();
  const { t } = useTranslation();

  const user = authStore.get().user;

  const handleCollapse = () => {
    window.innerWidth < 1024 ? toggleMobile() : toggleMini();
  };

  const dynamicMenu = useMemo(() => getAuthorizedMenuGroups(user), [user]);

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={toggleMobile}
          aria-hidden="true"
        />
      )}
      <div className="p-0 lg:p-4 z-50">
        <aside
          className={twMerge(
            "fixed lg:static inset-y-0 left-0 flex flex-col h-full rounded-r-2xl lg:rounded-2xl shadow-xl",
            "transition-all duration-300 ease-in-out border-none",
            "bg-linear-to-b from-primary-main to-primary-dark text-primary-contrast",
            isMobileOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0",
            isMini ? "lg:w-20" : "lg:w-64",
            "w-64",
          )}
        >
          {/* HEADER */}
          <div className="group/brand shrink-0">
            <div className="flex h-16 items-center justify-between px-4">
              <div className="flex items-center gap-3 overflow-hidden">
                <div
                  className={`relative shrink-0 flex items-center justify-center overflow-hidden rounded-xl ${isMini ? "ml-1" : ""}`}
                >
                  <div
                    className={`flex items-center justify-center bg-linear-to-br from-secondary-light to-secondary-main text-primary-dark font-black shadow-sm ring-1 ring-primary-contrast/20 transition-all duration-300 ${
                      isMini ? "h-10 w-10" : "h-9 w-9"
                    }`}
                  >
                    <Ad size={20} />
                  </div>

                  {isMini && (
                    <button
                      type="button"
                      onClick={handleCollapse}
                      aria-label="Perluas sidebar"
                      className="absolute inset-0 hidden items-center justify-center bg-primary-dark text-primary-contrast opacity-0 ring-1 ring-primary-contrast/30 transition-opacity focus-visible:opacity-100 group-hover/brand:opacity-100 lg:flex"
                    >
                      <ChevronsRight size={18} />
                    </button>
                  )}
                </div>

                <h1
                  className={`whitespace-nowrap flex items-center ${
                    isMini ? "lg:w-0 lg:opacity-0" : "lg:opacity-100"
                  }`}
                >
                  <span className="text-xl font-black tracking-tighter text-secondary-light">
                    psych
                  </span>
                  <span className="text-xl font-light tracking-wide text-primary-contrast/90">
                    -web
                  </span>
                </h1>
              </div>

              <button
                type="button"
                onClick={handleCollapse}
                aria-label="Ciutkan sidebar"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-primary-contrast/60 transition hover:bg-primary-contrast/10 hover:text-primary-contrast focus-visible:opacity-100 lg:opacity-0 lg:group-hover/brand:opacity-100 ${
                  isMini ? "lg:hidden" : ""
                }`}
              >
                <ChevronsLeft size={18} />
              </button>
            </div>

            {/* Pemisah tipis */}
            <div className="mx-4 h-px bg-primary-contrast/20" />
          </div>

          <nav className="flex-1 space-y-3 py-1.5 px-3 custom-scrollbar overflow-y-auto overflow-x-hidden">
            {dynamicMenu.map((group, groupIdx) => (
              <div key={groupIdx} className="">
                {/* GROUP LABEL */}
                <>
                  {!isMini ? (
                    <span
                      className={`px-3 whitespace-nowrap text-xs font-bold text-primary-contrast/40 uppercase tracking-widest transition-opacity duration-300 ${isMini ? "opacity-0" : ""}`}
                    >
                      {t(group.groupLabelKey as any)}
                    </span>
                  ) : (
                    <div className="py-[0.345rem] mb-3">
                      <div
                        className={`mx-1 h-px bg-primary-contrast/20 transition-all ${groupIdx !== 0 ? "" : "opacity-0"}`}
                      />
                    </div>
                  )}
                </>

                {group.items.map((v, i) => {
                  return (
                    <GroupItem key={i} item={v} dynamicMenu={dynamicMenu} />
                  );
                })}
              </div>
            ))}
          </nav>

          {/* FOOTER */}
          <div className="shrink-0 overflow-hidden">
            <div className="mx-4 h-px bg-primary-contrast/20" />
            <div className="p-4">
              <p
                className={`whitespace-nowrap text-center text-xs font-medium text-primary-contrast/50 transition-all duration-300 ${
                  isMini ? "lg:hidden lg:opacity-0" : ""
                }`}
              >
                &copy; {new Date().getFullYear()}{" "}
                <span className="font-bold text-primary-contrast/70">
                  PsyCorp
                </span>
              </p>
              {isMini && (
                <p className="hidden text-center text-[10px] font-bold uppercase tracking-widest text-primary-contrast/50 lg:block">
                  Psy
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
