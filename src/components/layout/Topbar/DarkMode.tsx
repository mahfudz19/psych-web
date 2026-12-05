import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import IconButton from "../../ui/IconButton";
import Menu from "../../ui/Menu";
import MenuItem from "../../ui/Menu/MenuItem";
import Skeleton from "../../ui/Skeleton";

type ThemeMode = "light" | "dark" | "system";

const THEME_STORAGE_KEY = "psych_theme";
const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

const THEMES: Array<{
  mode: ThemeMode;
  labelKey: "topbar.theme.light" | "topbar.theme.dark" | "topbar.theme.system";
  icon: typeof Sun;
}> = [
  { mode: "light", labelKey: "topbar.theme.light", icon: Sun },
  { mode: "dark", labelKey: "topbar.theme.dark", icon: Moon },
  { mode: "system", labelKey: "topbar.theme.system", icon: Monitor },
];

function DarkMode() {
  const { t } = useTranslation();

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    return savedTheme === "dark" || savedTheme === "light"
      ? savedTheme
      : "system";
  });

  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(DARK_MEDIA_QUERY).matches
      : false,
  );

  useEffect(() => {
    const media = window.matchMedia(DARK_MEDIA_QUERY);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const isDarkMode = theme === "dark" || (theme === "system" && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    if (theme === "system") {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  }, [theme, isDarkMode]);

  return (
    <Menu
      position="bottom-end"
      skeleton={<Skeleton height={32} width={32} variant="circular" />}
      widthClass="w-44"
      trigger={
        <IconButton
          variant="text"
          size="sm"
          aria-label={t("topbar.theme.label")}
        >
          {!isDarkMode ? (
            <svg
              key="moon-to-sun"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
            >
              <g
                fill="none"
                stroke="currentColor"
                stroke-dasharray="2"
                stroke-dashoffset="2"
                stroke-linecap="round"
                stroke-width="2"
              >
                <path d="M0 0">
                  <animate
                    fill="freeze"
                    attributeName="d"
                    begin="1.2s"
                    dur="0.2s"
                    values="M12 19v1M19 12h1M12 5v-1M5 12h-1;M12 21v1M21 12h1M12 3v-1M3 12h-1"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="stroke-dashoffset"
                    begin="1.2s"
                    dur="0.2s"
                    values="2;0"
                  ></animate>
                </path>
                <path d="M0 0">
                  <animate
                    fill="freeze"
                    attributeName="d"
                    begin="1.5s"
                    dur="0.2s"
                    values="M17 17l0.5 0.5M17 7l0.5 -0.5M7 7l-0.5 -0.5M7 17l-0.5 0.5;M18.5 18.5l0.5 0.5M18.5 5.5l0.5 -0.5M5.5 5.5l-0.5 -0.5M5.5 18.5l-0.5 0.5"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="stroke-dashoffset"
                    begin="1.5s"
                    dur="1.2s"
                    values="2;0"
                  ></animate>
                </path>
              </g>
              <g fill="currentColor">
                <path d="M15.22 6.03L17.75 4.09L14.56 4L13.5 1L12.44 4L9.25 4.09L11.78 6.03L10.87 9.09L13.5 7.28L16.13 9.09L15.22 6.03Z">
                  <animate
                    fill="freeze"
                    attributeName="fill-opacity"
                    dur="0.4s"
                    values="1;0"
                  ></animate>
                </path>
                <path d="M19.61 12.25L21.25 11L19.19 10.95L18.5 9L17.81 10.95L15.75 11L17.39 12.25L16.8 14.23L18.5 13.06L20.2 14.23L19.61 12.25Z">
                  <animate
                    fill="freeze"
                    attributeName="fill-opacity"
                    begin="0.2s"
                    dur="0.4s"
                    values="1;0"
                  ></animate>
                </path>
              </g>
              <g
                fill="currentColor"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
              >
                <path d="M7 6 C7 12.08 11.92 17 18 17 C18.53 17 19.05 16.96 19.56 16.89 C17.95 19.36 15.17 21 12 21 C7.03 21 3 16.97 3 12 C3 8.83 4.64 6.05 7.11 4.44 C7.04 4.95 7 5.47 7 6 Z"></path>
                <animate
                  fill="freeze"
                  attributeName="opacity"
                  begin="0.6s"
                  dur="0.4s"
                  values="0;0"
                ></animate>
              </g>
              <mask id="lineMdMoonFilledToSunnyFilledTransition0">
                <circle cx="12" cy="12" r="12" fill="#fff"></circle>
                <circle cx="18" cy="6" r="12" fill="#fff">
                  <animate
                    fill="freeze"
                    attributeName="cx"
                    begin="0.6s"
                    dur="0.4s"
                    values="18;22"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="cy"
                    begin="0.6s"
                    dur="0.4s"
                    values="6;2"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="r"
                    begin="0.6s"
                    dur="0.4s"
                    values="12;3"
                  ></animate>
                </circle>
                <circle cx="18" cy="6" r="10">
                  <animate
                    fill="freeze"
                    attributeName="cx"
                    begin="0.6s"
                    dur="0.4s"
                    values="18;22"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="cy"
                    begin="0.6s"
                    dur="0.4s"
                    values="6;2"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="r"
                    begin="0.6s"
                    dur="0.4s"
                    values="10;1"
                  ></animate>
                </circle>
              </mask>
              <circle
                cx="12"
                cy="12"
                r="10"
                fill="currentColor"
                mask="url(#lineMdMoonFilledToSunnyFilledTransition0)"
                opacity="0"
              >
                <animate
                  fill="freeze"
                  attributeName="opacity"
                  begin="0.6s"
                  dur="0.4s"
                  to="1"
                ></animate>
                <animate
                  fill="freeze"
                  attributeName="r"
                  begin="0.6s"
                  dur="0.4s"
                  values="10;6"
                ></animate>
              </circle>
            </svg>
          ) : (
            <svg
              key="sun-to-moon"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
            >
              <g
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
              >
                <g stroke-dasharray="2">
                  <path d="M12 21v1M21 12h1M12 3v-1M3 12h-1">
                    <animate
                      fill="freeze"
                      attributeName="stroke-dashoffset"
                      dur="0.2s"
                      values="4;2"
                    ></animate>
                  </path>
                  <path d="M18.5 18.5l0.5 0.5M18.5 5.5l0.5 -0.5M5.5 5.5l-0.5 -0.5M5.5 18.5l-0.5 0.5">
                    <animate
                      fill="freeze"
                      attributeName="stroke-dashoffset"
                      begin="0.2s"
                      dur="0.2s"
                      values="4;2"
                    ></animate>
                  </path>
                </g>
                <path
                  fill="currentColor"
                  d="M7 6 C7 12.08 11.92 17 18 17 C18.53 17 19.05 16.96 19.56 16.89 C17.95 19.36 15.17 21 12 21 C7.03 21 3 16.97 3 12 C3 8.83 4.64 6.05 7.11 4.44 C7.04 4.95 7 5.47 7 6 Z"
                  opacity="0"
                >
                  <animate
                    fill="freeze"
                    attributeName="opacity"
                    begin="0.6s"
                    dur="0.4s"
                    to="1"
                  ></animate>
                </path>
              </g>
              <g fill="currentColor" fill-opacity="0">
                <path d="M15.22 6.03L17.75 4.09L14.56 4L13.5 1L12.44 4L9.25 4.09L11.78 6.03L10.87 9.09L13.5 7.28L16.13 9.09L15.22 6.03Z">
                  <animate
                    fill="freeze"
                    attributeName="fill-opacity"
                    begin="0.6s"
                    dur="0.4s"
                    values="0;1"
                  ></animate>
                </path>
                <path d="M19.61 12.25L21.25 11L19.19 10.95L18.5 9L17.81 10.95L15.75 11L17.39 12.25L16.8 14.23L18.5 13.06L20.2 14.23L19.61 12.25Z">
                  <animate
                    fill="freeze"
                    attributeName="fill-opacity"
                    begin="1s"
                    dur="0.4s"
                    values="0;1"
                  ></animate>
                </path>
              </g>
              <mask id="lineMdSunnyFilledLoopToMoonFilledTransition0">
                <circle cx="12" cy="12" r="12" fill="#fff"></circle>
                <circle cx="22" cy="2" r="3" fill="#fff">
                  <animate
                    fill="freeze"
                    attributeName="cx"
                    begin="0.1s"
                    dur="0.4s"
                    values="22;18"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="cy"
                    begin="0.1s"
                    dur="0.4s"
                    values="2;6"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="r"
                    begin="0.1s"
                    dur="0.4s"
                    values="3;12"
                  ></animate>
                </circle>
                <circle cx="22" cy="2" r="1">
                  <animate
                    fill="freeze"
                    attributeName="cx"
                    begin="0.1s"
                    dur="0.4s"
                    values="22;18"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="cy"
                    begin="0.1s"
                    dur="0.4s"
                    values="2;6"
                  ></animate>
                  <animate
                    fill="freeze"
                    attributeName="r"
                    begin="0.1s"
                    dur="0.4s"
                    values="1;10"
                  ></animate>
                </circle>
              </mask>
              <circle
                cx="12"
                cy="12"
                r="6"
                fill="currentColor"
                mask="url(#lineMdSunnyFilledLoopToMoonFilledTransition0)"
              >
                <animate
                  fill="freeze"
                  attributeName="opacity"
                  begin="0.6s"
                  dur="0.4s"
                  to="0"
                ></animate>
                <animate
                  fill="freeze"
                  attributeName="r"
                  begin="0.1s"
                  dur="0.4s"
                  values="6;10"
                ></animate>
              </circle>
            </svg>
          )}
        </IconButton>
      }
    >
      {(close) => (
        <div className="flex flex-col gap-1 p-1">
          {THEMES.map(({ mode, labelKey, icon: Icon }) => {
            const isActive = theme === mode;

            return (
              <MenuItem
                key={mode}
                iconStart={<Icon className="w-4 h-4 shrink-0" />}
                iconEnd={
                  isActive ? <Check className="w-4 h-4 shrink-0" /> : undefined
                }
                onClick={() => {
                  setTheme(mode);
                  close();
                }}
                active={isActive}
              >
                {t(labelKey)}
              </MenuItem>
            );
          })}
        </div>
      )}
    </Menu>
  );
}

export default DarkMode;
