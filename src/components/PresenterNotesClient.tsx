"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  createClientId,
  createSyncBus,
  readCachedSyncState,
  type SyncBus,
} from "@/lib/sync";
import type { VideoManifest } from "@/lib/types";

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PresenterNotesClient({
  manifest: initialManifest,
}: {
  manifest: VideoManifest;
}) {
  const [manifest, setManifest] = useState<VideoManifest>(initialManifest);
  const scenes = manifest.scenes;
  const syncBusRef = useRef<SyncBus | null>(null);
  const clientIdRef = useRef<string>("");
  const lastStageSeenRef = useRef<number>(0);
  const scenesLengthRef = useRef<number>(scenes.length);
  scenesLengthRef.current = scenes.length;

  const [sceneIndex, setSceneIndex] = useState(0);
  const [stageConnected, setStageConnected] = useState(false);
  const [stageCleanMode, setStageCleanMode] = useState(false);
  const [fontScale, setFontScale] = useState(1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const sendNavigate = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(scenes.length - 1, nextIndex));
      setSceneIndex(clamped);
      syncBusRef.current?.publish({
        type: "NAVIGATE",
        slug: manifest.slug,
        sceneIndex: clamped,
        senderId: clientIdRef.current,
        timestamp: Date.now(),
      });
    },
    [manifest.slug, scenes.length]
  );

  // Live SSE updates when an MCP agent updates scenes/notes
  useEffect(() => {
    const source = new EventSource(
      `/api/events?slug=${encodeURIComponent(manifest.slug)}`
    );
    source.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type?: string;
          sceneIndex?: number;
        };
        if (msg.type === "board_updated") {
          const res = await fetch(`/api/videos/${encodeURIComponent(manifest.slug)}`);
          if (res.ok) {
            const data = await res.json();
            if (data.manifest) {
              setManifest(data.manifest);
              setSceneIndex((prev) =>
                Math.min(prev, Math.max(0, data.manifest.scenes.length - 1))
              );
            }
          }
        } else if (
          msg.type === "scene_changed" &&
          typeof msg.sceneIndex === "number"
        ) {
          setSceneIndex(
            Math.max(0, Math.min(scenesLengthRef.current - 1, msg.sceneIndex))
          );
        }
      } catch {
        // ignore malformed event
      }
    };
    return () => source.close();
  }, [manifest.slug]);

  // Dual-window sync with Stage window
  useEffect(() => {
    const cached = readCachedSyncState(manifest.slug);
    if (cached && cached.sceneIndex >= 0 && cached.sceneIndex < scenes.length) {
      setSceneIndex(cached.sceneIndex);
      setStageCleanMode(cached.cleanMode);
    }

    const clientId = createClientId();
    clientIdRef.current = clientId;
    const bus = createSyncBus(manifest.slug, clientId, (msg) => {
      if (msg.type === "STATE_UPDATE") {
        lastStageSeenRef.current = Date.now();
        setStageConnected(true);
        if (msg.sceneIndex >= 0 && msg.sceneIndex < scenes.length) {
          setSceneIndex(msg.sceneIndex);
        }
        setStageCleanMode(msg.cleanMode);
      } else if (msg.type === "HEARTBEAT" && msg.role === "stage") {
        lastStageSeenRef.current = Date.now();
        setStageConnected(true);
      }
    });
    syncBusRef.current = bus;

    bus.publish({
      type: "SYNC_REQUEST",
      slug: manifest.slug,
      senderId: clientId,
      timestamp: Date.now(),
    });

    const heartbeat = window.setInterval(() => {
      bus.publish({
        type: "HEARTBEAT",
        slug: manifest.slug,
        role: "presenter",
        senderId: clientId,
        timestamp: Date.now(),
      });
      setStageConnected(Date.now() - lastStageSeenRef.current < 5000);
    }, 2000);

    return () => {
      window.clearInterval(heartbeat);
      bus.close();
      syncBusRef.current = null;
    };
  }, [manifest.slug, scenes.length]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        sendNavigate(sceneIndex + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        sendNavigate(sceneIndex - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        sendNavigate(0);
      } else if (e.key === "End") {
        e.preventDefault();
        sendNavigate(scenes.length - 1);
      } else if (/^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < scenes.length) {
          e.preventDefault();
          sendNavigate(idx);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sceneIndex, scenes.length, sendNavigate]);

  const active = scenes[Math.min(sceneIndex, Math.max(0, scenes.length - 1))];
  const nextScene = scenes[sceneIndex + 1];

  if (!active) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050806] p-6 text-[#f4f7f5]">
        <div className="max-w-sm rounded-xl border border-[#1d2922] bg-[#0b100d] p-6 text-center">
          <p className="text-sm font-medium text-slate-200">
            No scenes in this board yet.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#050806] text-[#f4f7f5]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1d2922] bg-[#080d0a] px-5 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#4ade80]">
              {sceneIndex + 1} / {scenes.length}
            </span>
            <span className="text-slate-600">·</span>
            <span className="truncate text-xs font-medium text-slate-400">
              {manifest.title}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                stageConnected ? "text-[#4ade80]" : "text-amber-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  stageConnected ? "bg-[#4ade80]" : "bg-amber-400"
                }`}
              />
              {stageConnected ? "Stage Synced" : "Waiting for Stage"}
            </span>
            {stageConnected && stageCleanMode && (
              <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-300">
                OBS Clean ON
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-[#1d2922] bg-[#0b100d] px-2.5 py-1">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            <span className="font-mono text-sm font-semibold tabular-nums text-[#f4f7f5]">
              {formatClock(elapsedSec)}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              title={timerRunning ? "Pause timer" : "Start timer"}
              className="ml-1 rounded p-0.5 text-slate-300 hover:bg-[#111915]"
            >
              {timerRunning ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setElapsedSec(0);
              }}
              title="Reset timer"
              className="rounded p-0.5 text-slate-400 hover:bg-[#111915] hover:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center rounded-lg border border-[#1d2922] bg-[#0b100d]">
            <button
              type="button"
              onClick={() =>
                setFontScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))
              }
              title="Smaller text"
              className="px-2 py-1 text-slate-400 hover:text-slate-100"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setFontScale((s) => Math.min(1.5, Number((s + 0.1).toFixed(2))))
              }
              title="Larger text"
              className="px-2 py-1 text-slate-400 hover:text-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-7">
        <div>
          <h1
            className="font-semibold tracking-tight text-[#f4f7f5]"
            style={{ fontSize: `${1.6 * fontScale}rem`, lineHeight: 1.2 }}
          >
            {active.title}
          </h1>
          {active.durationSec && (
            <p className="mt-1 font-mono text-xs text-slate-500">
              Target pace: ~{active.durationSec}s
            </p>
          )}
        </div>

        {active.hookLine && (
          <section className="rounded-xl border border-[#4ade80]/25 border-l-4 border-l-[#4ade80] bg-[#0b100d] px-5 py-4">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#4ade80]">
              Opening Hook
            </p>
            <p
              className="font-medium leading-relaxed text-[#f4f7f5]"
              style={{ fontSize: `${1.15 * fontScale}rem` }}
            >
              &ldquo;{active.hookLine}&rdquo;
            </p>
          </section>
        )}

        <section>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Talking Points
          </p>
          <ul className="space-y-3">
            {active.talkingPoints.map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 leading-snug text-slate-200"
                style={{ fontSize: `${1.12 * fontScale}rem` }}
              >
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#4ade80]" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {active.mustHitNumbers && active.mustHitNumbers.length > 0 && (
          <section>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-amber-300/90">
              Must-Hit Numbers
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {active.mustHitNumbers.map((stat, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-amber-300/25 bg-[#19170f] px-4 py-3"
                >
                  <div
                    className="font-mono font-bold text-amber-300"
                    style={{ fontSize: `${1.35 * fontScale}rem` }}
                  >
                    {stat.value}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {active.visualCue && (
          <div className="inline-flex items-center gap-2 self-start rounded-lg border border-[#1d2922] bg-[#0b100d] px-3 py-1.5 text-xs text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-rose-400" />
            <span>{active.visualCue}</span>
          </div>
        )}
      </main>

      <footer className="border-t border-[#1d2922] bg-[#080d0a] px-5 py-3.5">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => sendNavigate(sceneIndex - 1)}
            disabled={sceneIndex === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1d2922] bg-[#0b100d] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="mb-1.5 flex items-center justify-center gap-1.5">
              {scenes.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => sendNavigate(idx)}
                  title={`${idx + 1}. ${scene.title}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === sceneIndex
                      ? "w-6 bg-[#4ade80]"
                      : "w-2 bg-slate-700 hover:bg-slate-500"
                  }`}
                />
              ))}
            </div>
            {nextScene ? (
              <p className="truncate text-[11px] text-slate-500">
                Up next: <span className="text-slate-300">{nextScene.title}</span>
              </p>
            ) : (
              <p className="text-[11px] text-[#4ade80]/80">Final scene</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => sendNavigate(sceneIndex + 1)}
            disabled={sceneIndex >= scenes.length - 1}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4ade80] px-3.5 py-2 text-xs font-semibold text-[#080d0a] transition hover:bg-[#86efac] disabled:opacity-30"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </footer>
    </div>
  );
}
