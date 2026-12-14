import "./playback.css";
import type { ReactNode } from "react";
import { Check, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@snackbit/opendil/lib";
import { HeroRate } from "./hero-rate";

export interface PlaybackControlsProps {
  rate: number;
  onRate: (rate: number) => void;
  running: boolean;
  complete: boolean;
  preparing: boolean;
  onPause: () => void;
  onReplay: () => void;
  onFinish: () => void;
  onReset: () => void;
  disabled?: boolean;
  canPause?: boolean;
  /**
   * Icons that replace the defaults. The landing demo shows its buttons icon-only on phones,
   * where Replay and Reset need different icons.
   */
  icons?: { finish?: ReactNode; reset?: ReactNode } | undefined;
}

/**
 * Rate slider and playback buttons. Each label sits in .od-playback-label, so a layout can hide
 * it visually while it stays the button's accessible name.
 */
export function PlaybackControls({
  rate,
  onRate,
  running,
  complete,
  preparing,
  onPause,
  onReplay,
  onFinish,
  onReset,
  disabled = false,
  canPause = true,
  icons,
}: PlaybackControlsProps) {
  const resettable = complete && !preparing;
  // A finished stream shows a disabled Pause, whether it ended by itself or through Finish.
  const pausable = running || complete;
  return (
    <>
      <HeroRate value={rate} onChange={onRate} />
      <Button
        size="xs"
        variant="ghost"
        onClick={onPause}
        disabled={disabled || complete || preparing || !canPause}
      >
        {pausable ? <Pause size={14} /> : <Play size={14} />}
        <span className="od-playback-label">
          {pausable ? "Pause" : "Resume"}
        </span>
      </Button>
      <Button
        size="xs"
        variant="ghost"
        onClick={onReplay}
        disabled={disabled || preparing}
      >
        <RotateCcw size={14} />
        <span className="od-playback-label">Replay</span>
      </Button>
      <Button
        size="xs"
        variant="ghost"
        onClick={resettable ? onReset : onFinish}
        disabled={disabled && !complete}
      >
        {resettable
          ? (icons?.reset ?? <RotateCcw size={14} />)
          : (icons?.finish ?? <Check size={14} />)}
        <span className="od-playback-label">
          {resettable ? "Reset" : "Finish"}
        </span>
      </Button>
    </>
  );
}
