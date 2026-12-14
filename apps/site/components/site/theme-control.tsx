"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, type MouseEvent } from "react";
import { switchTheme, syncThemeColor } from "./motion/theme-transition";
import { useSiteTheme } from "./site-theme";

/**
 * Switches the whole site between light and dark; next-themes stores the choice. Until a visitor
 * picks one, the site follows the system preference. Both icons render and CSS shows the one for
 * the painted theme (moon in light, sun in dark), so the server markup never mismatches.
 */
export function ThemeControl() {
  const { setTheme } = useTheme();
  const current = useSiteTheme();
  const path = usePathname();
  const next = current === "dark" ? "light" : "dark";
  const toggle = useCallback(
    (event: MouseEvent<HTMLButtonElement>) =>
      switchTheme(() => setTheme(next), event.currentTarget),
    [setTheme, next],
  );
  // Every painted theme, the first included, tints the browser toolbar. Navigation can re-render
  // the theme-color tags from the route's metadata, so they are tinted again after it.
  useEffect(() => syncThemeColor(), [current, path]);
  return (
    <button
      type="button"
      className="od-icon-button od-theme-toggle"
      aria-label={`Switch to ${next} theme`}
      onClick={toggle}
    >
      <Moon className="od-theme-icon-light" size={18} aria-hidden="true" />
      <Sun className="od-theme-icon-dark" size={18} aria-hidden="true" />
    </button>
  );
}
