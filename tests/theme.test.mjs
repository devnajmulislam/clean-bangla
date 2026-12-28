import assert from "node:assert/strict";
import test from "node:test";
import {
  getNextThemeMode,
  normalizeThemeMode,
  resolveInitialTheme,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
} from "../src/lib/theme.ts";

test("theme helpers resolve stored preference before OS preference and toggle cleanly", () => {
  assert.equal(normalizeThemeMode("dark"), "dark");
  assert.equal(normalizeThemeMode("light"), "light");
  assert.equal(normalizeThemeMode("system"), null);
  assert.equal(normalizeThemeMode(null), null);

  assert.equal(
    resolveInitialTheme({ storedValue: "dark", prefersDark: false }),
    "dark",
  );
  assert.equal(
    resolveInitialTheme({ storedValue: "light", prefersDark: true }),
    "light",
  );
  assert.equal(
    resolveInitialTheme({ storedValue: null, prefersDark: true }),
    "dark",
  );
  assert.equal(
    resolveInitialTheme({ storedValue: "invalid", prefersDark: false }),
    "light",
  );

  assert.equal(getNextThemeMode("light"), "dark");
  assert.equal(getNextThemeMode("dark"), "light");
  assert.ok(THEME_INIT_SCRIPT.includes(THEME_STORAGE_KEY));
});
