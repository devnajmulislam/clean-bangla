export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "cleanbangla-theme";

export function normalizeThemeMode(value: unknown): ThemeMode | null {
  if (value === "dark") return "dark";
  if (value === "light") return "light";
  return null;
}

export function resolveInitialTheme(options: {
  storedValue?: string | null;
  prefersDark?: boolean;
}): ThemeMode {
  const stored = normalizeThemeMode(options.storedValue);
  if (stored) {
    return stored;
  }
  return options.prefersDark ? "dark" : "light";
}

export function getNextThemeMode(current: ThemeMode): ThemeMode {
  return current === "dark" ? "light" : "dark";
}

/**
 * Synchronous pre-hydration script embedded in `<head>` so saved dark/light mode
 * is applied before first paint without flashing.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k='${THEME_STORAGE_KEY}';var s=localStorage.getItem(k);var t=(s==='dark'||s==='light')?s:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var r=document.documentElement;if(t==='dark'){r.classList.add('dark');}else{r.classList.remove('dark');}r.style.colorScheme=t;}catch(e){}})();`;
