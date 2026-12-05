import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import DarkMode from "../../components/layout/Topbar/DarkMode";
import { ButtonShowcase } from "./-component/ButtonShowcase";
import { TabsPage } from "./-component/TabsPage";
import { ChipShowcase } from "./-component/ChipShowcase";
import { InputDateShowcase } from "./-component/InputDateShowcase";

export const Route = createFileRoute("/example-page/")({
  component,
});

function component() {
  type MenuKey = "button" | "tabs" | "chip" | "input-date";

  interface MenuItem {
    id: MenuKey;
    label: string;
    description: string;
    icon: React.ReactNode;
  }
  const MENU_ITEMS: MenuItem[] = [
    {
      id: "button",
      label: "Button",
      description: "Standard & Icon buttons",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"
          />
        </svg>
      ),
    },
    {
      id: "tabs",
      label: "Tabs",
      description: "Navigation & segment tabs",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M4 10h16M4 14h16M4 18h16"
          />
        </svg>
      ),
    },
    {
      id: "chip",
      label: "Chip",
      description: "Tags, badges & status",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
          />
        </svg>
      ),
    },
    {
      id: "input-date",
      label: "Input Date",
      description: "Single, range, time & custom",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
      ),
    },
  ];
  const [activeMenu, setActiveMenu] = useState<MenuKey>("button");

  return (
    <div className="min-h-screen bg-bg-default text-text-primary flex flex-col md:flex-row">
      {/* SIDEBAR NAVIGATION */}
      <aside className="w-full md:w-72 bg-bg-paper border-b md:border-b-0 md:border-r border-divider shrink-0 md:sticky md:top-0 md:h-screen flex flex-col justify-between">
        <div className="p-6">
          {/* Brand / Title Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-9 h-9 rounded-xl bg-primary-main flex items-center justify-center text-primary-contrast font-bold text-lg shadow-sm">
              DS
            </div>
            <div>
              <h2 className="font-bold text-base tracking-tight leading-tight">
                Design System
              </h2>
              <p className="text-xs text-text-secondary">
                UI Component Gallery
              </p>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="space-y-1">
            <p className="text-xs flex justify-between font-semibold uppercase tracking-wider text-text-disabled px-3 mb-2">
              Components
              <DarkMode />
            </p>
            {MENU_ITEMS.map((item) => {
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveMenu(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-all duration-150 group ${
                    isActive
                      ? "bg-primary-main/10 text-primary-main font-semibold"
                      : "text-text-secondary hover:bg-bg-default hover:text-text-primary"
                  }`}
                >
                  <span
                    className={`transition-colors ${
                      isActive
                        ? "text-primary-main"
                        : "text-text-disabled group-hover:text-text-secondary"
                    }`}
                  >
                    {item.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm leading-none">{item.label}</div>
                    <div className="text-[11px] text-text-disabled truncate mt-1 font-normal">
                      {item.description}
                    </div>
                  </div>
                  {isActive && (
                    <div className="w-1.5 h-1.5 rounded-full bg-primary-main" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-divider text-xs text-text-disabled text-center">
          Tailwind v4 • Custom Tokens
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto">
          {activeMenu === "button" && <ButtonShowcase />}
          {activeMenu === "tabs" && <TabsPage />}
          {activeMenu === "chip" && <ChipShowcase />}
          {activeMenu === "input-date" && <InputDateShowcase />}
        </div>
      </main>
    </div>
  );
}
