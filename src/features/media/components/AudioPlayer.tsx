"use client";

import React, { useEffect, useId, useRef, useState } from "react";

interface AudioPlayerProps {
  src: string;
  label?: string;
  compact?: boolean;
}

const WAVEFORM_BARS = [
  28, 46, 70, 52, 88, 62, 40, 76, 94, 58, 36, 82, 68, 48, 90, 54, 42, 74, 86,
  50, 38, 66, 44, 30,
];

const SPEEDS = [1, 1.5, 2] as const;

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const rounded = Math.floor(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function AudioPlayer({
  src,
  label = "Nota de voz",
  compact = false,
}: AudioPlayerProps) {
  const sliderId = useId();
  const audioRef = useRef<HTMLAudioElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(0);

  const playbackRate = SPEEDS[speedIndex];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const syncDuration = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener("loadedmetadata", syncDuration);
    audio.addEventListener("durationchange", syncDuration);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("loadedmetadata", syncDuration);
      audio.removeEventListener("durationchange", syncDuration);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
    };
  }, [src]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const togglePlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(event.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
  };

  const cycleSpeed = () => {
    setSpeedIndex((prev) => (prev + 1) % SPEEDS.length);
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const activeBarsCount = Math.round(progressRatio * WAVEFORM_BARS.length);

  return (
    <div
      className={`flex items-center gap-2.5 ${
        compact ? "min-w-0 flex-1" : "min-w-[235px]"
      }`}
    >
      <audio ref={audioRef} src={src} preload="metadata" className="hidden" />

      {/* Play / Pause button */}
      <button
        type="button"
        onClick={togglePlayback}
        aria-label={isPlaying ? `Pausar ${label}` : `Reproducir ${label}`}
        className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--accent-bot)] text-white shadow-sm transition-colors hover:bg-[var(--accent-bot-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)] ${
          compact ? "size-8" : "size-9"
        }`}
      >
        {isPlaying ? (
          <svg
            viewBox="0 0 16 16"
            fill="currentColor"
            className="size-3.5"
            aria-hidden="true"
          >
            <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
            <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 16 16"
            fill="currentColor"
            className="size-3.5 translate-x-[1px]"
            aria-hidden="true"
          >
            <path d="M3.5 2.4L13.2 8L3.5 13.6V2.4Z" />
          </svg>
        )}
      </button>

      {/* Waveform scrubber + time/speed row */}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="relative flex h-6 items-center">
          {/* Visual waveform bars */}
          <div
            aria-hidden="true"
            className="pointer-events-none flex h-full w-full items-center justify-between gap-[2.5px]"
          >
            {WAVEFORM_BARS.map((height, index) => {
              const isPlayed = index < activeBarsCount;
              return (
                <span
                  key={index}
                  style={{ height: `${height}%` }}
                  className={`w-[3px] flex-1 rounded-full transition-colors ${
                    isPlayed
                      ? "bg-[var(--accent-bot)]"
                      : "bg-[var(--ink-primary)]/25"
                  }`}
                />
              );
            })}
          </div>

          {/* Accessible range input overlaid on waveform */}
          <label htmlFor={sliderId} className="sr-only">
            Posición del audio
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={duration || 1}
            step={0.05}
            value={Math.min(currentTime, duration || 1)}
            onChange={handleSeek}
            disabled={duration === 0}
            className="absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tabular-nums text-[var(--ink-secondary)]">
          <span>
            {isPlaying || currentTime > 0
              ? `${formatAudioTime(currentTime)} / ${formatAudioTime(duration)}`
              : formatAudioTime(duration)}
          </span>

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label={`Velocidad de reproducción ${playbackRate}x`}
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-chrome)]/80 px-1.5 py-[1px] text-[10.5px] font-bold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-bot)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-bot)]"
          >
            {playbackRate}x
          </button>
        </div>
      </div>
    </div>
  );
}
