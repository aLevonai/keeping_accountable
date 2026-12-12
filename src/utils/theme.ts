// Light / dark / follow-the-phone appearance. The choice lives in
// localStorage; an inline script in the root layout applies it before first
// paint (THEME_SCRIPT), so there's no flash of the wrong colours.

export type ThemePref = "system" | "light" | "dark";

export const THEME_KEY = "checkmate-theme";
const BG = { light: "#F8F4F0", dark: "#1B1714" } as const;

export const THEME_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_KEY)};var m=window.matchMedia("(prefers-color-scheme: dark)");function a(){var p=localStorage.getItem(k)||"system";var d=p==="dark"||(p==="system"&&m.matches);var r=document.documentElement;r.dataset.theme=d?"dark":"light";var t=document.querySelector('meta[name="theme-color"]');if(!t){t=document.createElement("meta");t.setAttribute("name","theme-color");document.head.appendChild(t);}t.setAttribute("content",d?"${BG.dark}":"${BG.light}");}a();window.__applyTheme=a;if(m.addEventListener)m.addEventListener("change",a);}catch(e){}})();`;

export function getThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function setThemePref(pref: ThemePref) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {
    // ignore
  }
  const apply = (window as unknown as { __applyTheme?: () => void }).__applyTheme;
  if (apply) apply();
  else {
    const dark = pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }
}
