/**
 * theme system for flux-16
 * each theme defines the complete color palette
 */

/** @public theme definition for external tooling */
export interface Theme {
  name: string;
  /** color for preview dot in theme selector */
  preview: string;
  colors: {
    // base colors
    background: string;
    foreground: string;

    // ui elements
    card: string;
    cardForeground: string;
    popover: string;
    popoverForeground: string;

    // primary (main accent - used for highlights, terminal glow)
    primary: string;
    primaryForeground: string;

    // secondary
    secondary: string;
    secondaryForeground: string;

    // muted (for less important ui)
    muted: string;
    mutedForeground: string;

    // accent (for special highlights)
    accent: string;
    accentForeground: string;

    // destructive (errors, warnings)
    destructive: string;
    destructiveForeground: string;

    // borders and inputs
    border: string;
    input: string;
    ring: string;
  };
}

export const themes: Record<string, Theme> = {
  catppuccin: {
    name: "catppuccin mocha",
    preview: "#cba6f7",
    colors: {
      background: "#1e1e2e",
      foreground: "#cdd6f4",
      card: "#313244",
      cardForeground: "#cdd6f4",
      popover: "#181825",
      popoverForeground: "#cdd6f4",
      primary: "#cba6f7",
      primaryForeground: "#1e1e2e",
      secondary: "#89b4fa",
      secondaryForeground: "#1e1e2e",
      muted: "#45475a",
      mutedForeground: "#bac2de",
      accent: "#94e2d5",
      accentForeground: "#1e1e2e",
      destructive: "#f38ba8",
      destructiveForeground: "#cdd6f4",
      border: "#585b70",
      input: "#585b70",
      ring: "#cba6f7",
    },
  },

  tokyonight: {
    name: "tokyo night",
    preview: "#7aa2f7",
    colors: {
      background: "#1a1b26",
      foreground: "#c0caf5",
      card: "#24283b",
      cardForeground: "#c0caf5",
      popover: "#16161e",
      popoverForeground: "#c0caf5",
      primary: "#7aa2f7",
      primaryForeground: "#1a1b26",
      secondary: "#bb9af7",
      secondaryForeground: "#1a1b26",
      muted: "#414868",
      mutedForeground: "#9aa5ce",
      accent: "#7dcfff",
      accentForeground: "#1a1b26",
      destructive: "#f7768e",
      destructiveForeground: "#c0caf5",
      border: "#565f89",
      input: "#565f89",
      ring: "#7aa2f7",
    },
  },

  dracula: {
    name: "dracula",
    preview: "#bd93f9",
    colors: {
      background: "#282a36",
      foreground: "#f8f8f2",
      card: "#383a59",
      cardForeground: "#f8f8f2",
      popover: "#21222c",
      popoverForeground: "#f8f8f2",
      primary: "#bd93f9",
      primaryForeground: "#282a36",
      secondary: "#8be9fd",
      secondaryForeground: "#282a36",
      muted: "#44475a",
      mutedForeground: "#6272a4",
      accent: "#50fa7b",
      accentForeground: "#282a36",
      destructive: "#ff5555",
      destructiveForeground: "#f8f8f2",
      border: "#6272a4",
      input: "#6272a4",
      ring: "#bd93f9",
    },
  },

  nord: {
    name: "nord",
    preview: "#88c0d0",
    colors: {
      background: "#2e3440",
      foreground: "#eceff4",
      card: "#3b4252",
      cardForeground: "#eceff4",
      popover: "#2e3440",
      popoverForeground: "#eceff4",
      primary: "#88c0d0",
      primaryForeground: "#2e3440",
      secondary: "#81a1c1",
      secondaryForeground: "#2e3440",
      muted: "#4c566a",
      mutedForeground: "#d8dee9",
      accent: "#8fbcbb",
      accentForeground: "#2e3440",
      destructive: "#bf616a",
      destructiveForeground: "#eceff4",
      border: "#4c566a",
      input: "#4c566a",
      ring: "#88c0d0",
    },
  },

  gruvbox: {
    name: "gruvbox dark",
    preview: "#fe8019",
    colors: {
      background: "#282828",
      foreground: "#ebdbb2",
      card: "#3c3836",
      cardForeground: "#ebdbb2",
      popover: "#1d2021",
      popoverForeground: "#ebdbb2",
      primary: "#fe8019",
      primaryForeground: "#282828",
      secondary: "#fabd2f",
      secondaryForeground: "#282828",
      muted: "#504945",
      mutedForeground: "#bdae93",
      accent: "#b8bb26",
      accentForeground: "#282828",
      destructive: "#fb4934",
      destructiveForeground: "#ebdbb2",
      border: "#665c54",
      input: "#665c54",
      ring: "#fe8019",
    },
  },

  monokai: {
    name: "monokai pro",
    preview: "#fc9867",
    colors: {
      background: "#2d2a2e",
      foreground: "#fcfcfa",
      card: "#403e41",
      cardForeground: "#fcfcfa",
      popover: "#221f22",
      popoverForeground: "#fcfcfa",
      primary: "#fc9867",
      primaryForeground: "#2d2a2e",
      secondary: "#ffd866",
      secondaryForeground: "#2d2a2e",
      muted: "#5b595c",
      mutedForeground: "#c1c0c0",
      accent: "#78dce8",
      accentForeground: "#2d2a2e",
      destructive: "#ff6188",
      destructiveForeground: "#fcfcfa",
      border: "#727072",
      input: "#727072",
      ring: "#fc9867",
    },
  },

  solarized: {
    name: "solarized dark",
    preview: "#268bd2",
    colors: {
      background: "#002b36",
      foreground: "#839496",
      card: "#073642",
      cardForeground: "#839496",
      popover: "#002b36",
      popoverForeground: "#839496",
      primary: "#268bd2",
      primaryForeground: "#002b36",
      secondary: "#2aa198",
      secondaryForeground: "#002b36",
      muted: "#586e75",
      mutedForeground: "#93a1a1",
      accent: "#859900",
      accentForeground: "#002b36",
      destructive: "#dc322f",
      destructiveForeground: "#839496",
      border: "#586e75",
      input: "#586e75",
      ring: "#268bd2",
    },
  },

  phosphor: {
    name: "phosphor green",
    preview: "#4ade80",
    colors: {
      background: "#0a0a0a",
      foreground: "#4ade80",
      card: "#111111",
      cardForeground: "#4ade80",
      popover: "#0d0d0d",
      popoverForeground: "#4ade80",
      primary: "#4ade80",
      primaryForeground: "#0a0a0a",
      secondary: "#22c55e",
      secondaryForeground: "#0a0a0a",
      muted: "#1a1a1a",
      mutedForeground: "#86efac",
      accent: "#10b981",
      accentForeground: "#0a0a0a",
      destructive: "#ef4444",
      destructiveForeground: "#fecaca",
      border: "#166534",
      input: "#166534",
      ring: "#4ade80",
    },
  },
};

// get theme by name, fallback to catppuccin
export const getTheme = (name: string): Theme => {
  return themes[name] || themes.catppuccin;
};

// apply theme to document
export const applyTheme = (theme: Theme) => {
  const root = document.documentElement;
  const colors = theme.colors;

  root.style.setProperty("--background", colors.background);
  root.style.setProperty("--foreground", colors.foreground);
  root.style.setProperty("--card", colors.card);
  root.style.setProperty("--card-foreground", colors.cardForeground);
  root.style.setProperty("--popover", colors.popover);
  root.style.setProperty("--popover-foreground", colors.popoverForeground);
  root.style.setProperty("--primary", colors.primary);
  root.style.setProperty("--primary-foreground", colors.primaryForeground);
  root.style.setProperty("--secondary", colors.secondary);
  root.style.setProperty("--secondary-foreground", colors.secondaryForeground);
  root.style.setProperty("--muted", colors.muted);
  root.style.setProperty("--muted-foreground", colors.mutedForeground);
  root.style.setProperty("--accent", colors.accent);
  root.style.setProperty("--accent-foreground", colors.accentForeground);
  root.style.setProperty("--destructive", colors.destructive);
  root.style.setProperty("--destructive-foreground", colors.destructiveForeground);
  root.style.setProperty("--border", colors.border);
  root.style.setProperty("--input", colors.input);
  root.style.setProperty("--ring", colors.ring);
};
