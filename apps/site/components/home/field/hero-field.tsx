"use client";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { useSiteTheme } from "@/components/site/site-theme";
import { startField, type FieldController } from "./field-controller";

/**
 * The light field's canvas in the hero slot. Loaded as its own chunk after the page is idle
 * (field-slot.tsx). The canvas is created per mount, so a remount never reuses a released
 * context; without WebGL2 nothing is added and the slot keeps its CSS poster.
 */
export function HeroField({
  slot,
}: {
  slot: RefObject<HTMLDivElement | null>;
}) {
  const theme = useSiteTheme();
  const current = useRef(theme);
  const field = useRef<FieldController | null>(null);
  // Before paint, so a theme switch redraws in the frame that repaints the page.
  useLayoutEffect(() => {
    current.current = theme;
    field.current?.setTheme(theme);
  }, [theme]);
  useEffect(() => {
    const host = slot.current;
    if (!host) return;
    const canvas = document.createElement("canvas");
    host.append(canvas);
    const controller = startField(host, canvas, current.current);
    if (!controller) {
      canvas.remove();
      return;
    }
    field.current = controller;
    return () => {
      field.current = null;
      controller.dispose();
      canvas.remove();
    };
  }, [slot]);
  return null;
}
