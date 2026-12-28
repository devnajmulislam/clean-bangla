import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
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

test("CleanBangla brand theme tokens, dark surfaces, and reduced-motion rules are configured", () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const globalsCss = fs.readFileSync(path.join(rootDir, "src/app/globals.css"), "utf8");

  assert.equal(globalsCss.includes("--brand: #016300;"), true);
  assert.equal(globalsCss.includes("--primary: #016300;"), true);
  assert.equal(globalsCss.includes("--background: #f8fbf8;"), true);
  assert.equal(globalsCss.includes("--card: #ffffff;"), true);
  assert.equal(globalsCss.includes("--border: #d8e4d8;"), true);

  assert.equal(globalsCss.includes("--background: #0c140e;"), true);
  assert.equal(globalsCss.includes("--card: #131f16;"), true);
  assert.equal(globalsCss.includes("--border: #253b28;"), true);
  assert.equal(globalsCss.includes("--brand: #44bf3e;"), true);

  assert.equal(globalsCss.includes("@keyframes heroRevealUp"), true);
  assert.equal(globalsCss.includes(".animate-hero-reveal"), true);
  assert.equal(globalsCss.includes("prefers-reduced-motion: reduce"), true);
});

test("homepage hero includes updated heading, CTA targets, and custom banner image", () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const pageTsx = fs.readFileSync(path.join(rootDir, "src/app/page.tsx"), "utf8");
  const heroImagePath = path.join(rootDir, "public/hero-waste-collection.jpg");

  assert.equal(fs.existsSync(heroImagePath), true);
  assert.ok(fs.statSync(heroImagePath).size > 50_000);

  assert.equal(pageTsx.includes("Smart Waste Collection &amp;"), true);
  assert.equal(pageTsx.includes("Recycling Platform"), true);
  assert.equal(pageTsx.includes("/hero-waste-collection.jpg"), true);
  assert.equal(pageTsx.includes("Request Waste Pickup"), true);
  assert.equal(pageTsx.includes("/dashboard/request-pickup"), true);
  assert.equal(pageTsx.includes("Explore Services"), true);
  assert.equal(pageTsx.includes("/services"), true);
});
