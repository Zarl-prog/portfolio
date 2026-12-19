import { symbiote } from "./symbiote";

let instance = null;

// Record the manual choice the moment the button is clicked. Symbiote itself
// writes the theme value (it gets mid-animation reversals right), so only the
// freshness timestamp lives here.
document.addEventListener(
  "click",
  (event) => {
    if (!(event.target instanceof Element) || !event.target.closest("#theme-btn")) return;
    try {
      localStorage.setItem("themeSetTimestamp", Date.now().toString());
    } catch {
      /* ignore */
    }
  },
  { capture: true },
);

function mount() {
  const button = document.querySelector("#theme-btn");
  if (!(button instanceof HTMLButtonElement) || button.dataset.symbioteReady) return;
  button.dataset.symbioteReady = "true";
  instance = symbiote(button, { storageKey: "theme" });
  // The button mounted after the head script's early paint; refresh its label.
  window.__reflectThemePreference?.();
}

function unmount() {
  instance?.destroy();
  instance = null;
}

mount();
document.addEventListener("astro:before-swap", unmount);
document.addEventListener("astro:page-load", mount);
