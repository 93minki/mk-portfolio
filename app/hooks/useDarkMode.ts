import { useEffect, useState } from "react";

export type Theme = "light" | "dark";

const THEME_KEY = "theme";

export const themeInitScript = `(function() {
  var theme;
  try { theme = localStorage.getItem(${JSON.stringify(THEME_KEY)}); } catch (error) {}
  if (theme === "dark" || (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)) {
    document.documentElement.classList.add("dark");
  }
})();`;

export function useDarkMode() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof document === "undefined") return "light";
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.classList.toggle("dark", next === "dark");
    setTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* 저장할 수 없어도 현재 테마는 유지한다. */ }
  };

  const isDark = mounted && theme === "dark";

  return {
    theme,
    isDark,
    mounted,
    toggleTheme,
  };
}
