"use client";
import { Check, Copy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/** How long "Copied" or "Copy failed" shows before the button returns to "Copy". */
const statusDuration = 2000;

/** Copies `text` and announces the result. Disabled until hydrated, when copying can work. */
export function CopyButton({
  text,
  label = "Copy code",
}: {
  text: string;
  label?: string;
}) {
  const [status, setStatus] = useState("Copy");
  const [ready, setReady] = useState(false);
  const timer = useRef(0);
  useEffect(() => {
    setReady(true);
    return () => clearTimeout(timer.current);
  }, []);
  const show = useCallback((result: string) => {
    setStatus(result);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus("Copy"), statusDuration);
  }, []);
  const copy = useCallback(() => {
    const write = navigator.clipboard?.writeText(text);
    if (!write) {
      show("Copy failed");
      return;
    }
    void write.then(
      () => show("Copied"),
      () => show("Copy failed"),
    );
  }, [text, show]);
  const Icon = status === "Copied" ? Check : Copy;
  return (
    <>
      <button
        type="button"
        className="od-copy"
        aria-label={label}
        disabled={!ready}
        onClick={copy}
      >
        <Icon size={14} aria-hidden="true" />
        <span>{status}</span>
      </button>
      <span className="sr-only" role="status">
        {status === "Copy" ? "" : status}
      </span>
    </>
  );
}
