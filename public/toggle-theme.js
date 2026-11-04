/* eslint-env browser */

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

function setPreference(isManualChange = false) {
  if (isManualChange) {
    // User clicked the toggle button
    localStorage.setItem("theme", themeValue);
    localStorage.setItem("themeSetTimestamp", Date.now().toString());
    userHasManuallySetTheme = true;
  } else if (!userHasManuallySetTheme) {
    // System changed and user hasn't manually set theme
    // Don't save to localStorage, just update the display
  }
  reflectPreference();
}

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

window.onload = () => {
  function setThemeFeature() {
    // set on load so screen readers can get the latest value on the button
    reflectPreference();

    // now this script can find and listen for clicks on the control
    document.querySelector("#theme-btn")?.addEventListener("click", (event) => {
      themeValue = themeValue === "light" ? "dark" : "light";

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Fallback for browsers without View Transitions, and for reduced motion
      if (!document.startViewTransition || reduceMotion) {
        setPreference(true); // true = manual change
        return;
      }

      const root = document.documentElement;
      const button = event.currentTarget || document.querySelector("#theme-btn");
      const { top, left, width, height } = button.getBoundingClientRect();
      const x = left + width / 2;
      const y = top + height / 2;
      // Reach the farthest corner, so the wipe always covers the whole viewport.
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      root.classList.add("theme-reveal");

      let applied = false;
      const transition = document.startViewTransition(() => {
        applied = true;
        setPreference(true); // true = manual change
      });

      // Never leave the toggle dead if the transition is throttled or stalled
      // (background tab, browser quirk): apply the theme directly instead.
      setTimeout(() => {
        if (applied) return;
        applied = true;
        setPreference(true);
      }, 250);

      transition.ready
        .then(() => {
          // Hold the outgoing snapshot still instead of cross-fading it...
          root.animate(
            { opacity: [1, 1] },
            {
              duration: 650,
              pseudoElement: "::view-transition-old(root)",
            },
          );
          // ...then grow the new theme out of the toggle button, corner by corner.
          root.animate(
            {
              clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
            },
            {
              duration: 650,
              easing: "cubic-bezier(0.33, 0, 0.2, 1)",
              fill: "both",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {
          /* ignore */
        });

      transition.finished
        .catch(() => {
          /* ignore */
        })
        .finally(() => root.classList.remove("theme-reveal"));

      // Safety net: if the transition is skipped or never settles, don't leave
      // the reveal class behind - it switches off the normal root cross-fade.
      setTimeout(() => root.classList.remove("theme-reveal"), 1000);
    });
  }

  setThemeFeature();

  // Runs on view transitions navigation
  document.addEventListener("astro:after-swap", setThemeFeature);
};

// sync with system changes
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", ({ matches: isDark }) => {
    const newSystemTheme = isDark ? "dark" : "light";

    // If user hasn't manually set theme, follow system
    if (!userHasManuallySetTheme) {
      themeValue = newSystemTheme;
      setPreference(false); // false = system change
    }
  });
