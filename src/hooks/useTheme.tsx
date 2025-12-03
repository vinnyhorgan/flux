import { useEffect, useState } from "react";

import { applyTheme, getTheme, themes } from "@/lib/themes";

const THEME_STORAGE_KEY = "flux16-theme";

/**
 * theme management hook
 * handles theme selection, persistence, and application
 */
export const useTheme = () => {
  const [currentTheme, setCurrentTheme] = useState<string>(() => {
    // load saved theme or default to catppuccin
    return localStorage.getItem(THEME_STORAGE_KEY) || "catppuccin";
  });

  // apply theme whenever it changes
  useEffect(() => {
    const theme = getTheme(currentTheme);
    applyTheme(theme);
    localStorage.setItem(THEME_STORAGE_KEY, currentTheme);
  }, [currentTheme]);

  // build theme list for dropdown
  const themeList = Object.entries(themes).map(([id, theme]) => ({
    id,
    name: theme.name,
    preview: theme.preview,
  }));

  return {
    currentTheme,
    setTheme: setCurrentTheme,
    themes: Object.keys(themes),
    themeName: getTheme(currentTheme).name,
    themeList,
  };
};
