// Device preference is independent of the account and its study data.
export type Appearance = "system" | "light" | "dark";
export const storageKey = "opogc:appearance";
const mediaQuery = "(prefers-color-scheme: dark)";
export const changed = "opogc:appearance-changed";
const lightChrome = "#285943", darkChrome = "#15221d";
function valid(value: unknown): Appearance {
  return value === "light" || value === "dark" ? value : "system";
}
function saved(): Appearance {
  try { return valid(localStorage.getItem(storageKey)); } catch { return "system"; }
}
export function preference(): Appearance {
  return valid(document.documentElement.dataset.appearance);
}
function apply(mode: Appearance) {
  const root = document.documentElement;
  const dark = mode === "dark" || (mode === "system" && window.matchMedia(mediaQuery).matches);
  root.dataset.appearance = mode;
  root.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? darkChrome : lightChrome);
  window.dispatchEvent(new Event(changed));
}
export function chooseAppearance(mode: Appearance) {
  try { localStorage.setItem(storageKey, mode); } catch { /* still applies for this visit */ }
  apply(mode);
}
export function subscribe(callback: () => void) {
  window.addEventListener(changed, callback);
  return () => window.removeEventListener(changed, callback);
}
export function watchAppearance() {
  const media = window.matchMedia(mediaQuery);
  function onDevice() { if (preference() === "system") apply("system"); }
  function onStorage(e: StorageEvent) {
    if (e.key === storageKey || e.key === null) apply(saved());
  }
  apply(saved());
  media.addEventListener("change", onDevice);
  window.addEventListener("storage", onStorage);
  return () => {
    media.removeEventListener("change", onDevice);
    window.removeEventListener("storage", onStorage);
  };
}
export const firstPaint = `(function(){var p;try{p=localStorage.getItem("${storageKey}")}catch(e){}if(p!=="light"&&p!=="dark")p="system";var d=p==="dark"||(p==="system"&&matchMedia("${mediaQuery}").matches);var r=document.documentElement;r.dataset.appearance=p;r.dataset.theme=d?"dark":"light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=d?"${darkChrome}":"${lightChrome}";})()`;
