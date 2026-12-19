/* eslint-env browser */

// Early theme paint (this file runs synchronously in <head>) plus
// system-preference sync. The toggle animation itself is driven by
// src/scripts/theme-toggle.js (symbiote), which flips data-theme when its
// sweep finishes.

// Get theme data from local storage
let currentTheme = localStorage.getItem("theme");
let themeSetTimestamp = localStorage.getItem("themeSetTimestamp");
let userHasManuallySetTheme = false;

// Check if manual theme preference has expired (24 hours)
if (themeSetTimestamp) {
  const now = Date.now();
  const setTime = parseInt(themeSetTimestamp);
  const hoursSinceSet = (now - setTime) / (1000 * 60 * 60);

  if (hoursSinceSet < 24) {
    userHasManuallySetTheme = true;
  } else {
    // Expired - clear manual settings
    localStorage.removeItem("theme");
    localStorage.removeItem("themeSetTimestamp");
    currentTheme = null;
  }
}

function getSystemTheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getPreferredTheme() {
  // If user manually set a theme, use it
  if (userHasManuallySetTheme && currentTheme) {
    return currentTheme;
  }

  // Otherwise, follow system preference
  return getSystemTheme();
}

let themeValue = getPreferredTheme();

function reflectPreference() {
  document.documentElement.setAttribute("data-theme", themeValue);

  document.querySelector("#theme-btn")?.setAttribute("aria-label", themeValue);

  // Get a reference to the body element
  const body = document.body;

  // Check if the body element exists before using it
  if (body) {
    // Set the `color-scheme` CSS property to the current theme
    body.style.colorScheme = themeValue;
  }
}

// set early so no page flashes / CSS is made aware
reflectPreference();

// Symbiote applies data-theme when a sweep finishes; keep the cached value,
// aria-label and color-scheme in step with it.
new MutationObserver(() => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  if (next === themeValue) return;
  themeValue = next;
  reflectPreference();
}).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-theme"],
});

// Called once the button has mounted (initial load and after view transitions).
window.__reflectThemePreference = reflectPreference;

// sync with system changes
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", ({ matches: isDark }) => {
    // A manual choice from the last 24 hours wins over the system preference.
    try {
      const stamp = Number(localStorage.getItem("themeSetTimestamp"));
      const hasFreshManual =
        localStorage.getItem("theme") !== null &&
        Number.isFinite(stamp) &&
        Date.now() - stamp < 24 * 60 * 60 * 1000;
      if (hasFreshManual) return;
    } catch {
      /* ignore */
    }

    themeValue = isDark ? "dark" : "light";
    reflectPreference();
  });
