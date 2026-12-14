"use client";
import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

const tabs = [
  { value: "install", label: "Install" },
  { value: "agents", label: "For agents" },
] as const;

type TabValue = (typeof tabs)[number]["value"];

/** The index of the tab a key selects from tab `index`; undefined for other keys. */
function targetIndex(key: string, index: number): number | undefined {
  if (key === "ArrowRight") return (index + 1) % tabs.length;
  if (key === "ArrowLeft") return (index - 1 + tabs.length) % tabs.length;
  if (key === "Home") return 0;
  if (key === "End") return tabs.length - 1;
  return undefined;
}

/**
 * The closing card's two ways in: the install commands for people, a prompt for coding agents.
 * A local tablist styled with site tokens, so the landing page loads no renderer styles up
 * front. Both panels are server-rendered. closing.css hides the panel without data-active, but
 * only when scripting is enabled: without JavaScript both show and the tablist is hidden.
 */
export function ClosingTabs({
  install,
  agents,
}: {
  install: ReactNode;
  agents: ReactNode;
}) {
  const id = useId();
  const [selected, setSelected] = useState<TabValue>("install");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const panels: Record<TabValue, ReactNode> = { install, agents };
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = tabs.findIndex((tab) => tab.value === selected);
    const next = targetIndex(event.key, current);
    const tab = next === undefined ? undefined : tabs[next];
    if (next === undefined || !tab) return;
    event.preventDefault();
    setSelected(tab.value);
    buttons.current[next]?.focus();
  };
  return (
    <div className="od-closing-tabs">
      <div
        className="od-closing-tablist"
        role="tablist"
        aria-label="Ways to add OpenDIL"
        onKeyDown={move}
      >
        {tabs.map(({ value, label }, index) => (
          <button
            key={value}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-${value}-tab`}
            aria-controls={`${id}-${value}`}
            aria-selected={selected === value}
            tabIndex={selected === value ? 0 : -1}
            onClick={() => setSelected(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ value }) => (
        <div
          key={value}
          role="tabpanel"
          id={`${id}-${value}`}
          aria-labelledby={`${id}-${value}-tab`}
          data-active={selected === value ? "" : undefined}
        >
          {panels[value]}
        </div>
      ))}
    </div>
  );
}
