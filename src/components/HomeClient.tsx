"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Clock,
  EyeOff,
  Layers,
  NotebookPen,
  Play,
  Plus,
  X,
} from "lucide-react";
import type { VideoSummary } from "@/lib/types";

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function HomeClient({
  initialVideos,
}: {
  initialVideos: VideoSummary[];
}) {
  const router = useRouter();
  const [videos, setVideos] = useState<VideoSummary[]>(initialVideos);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-refresh when a new board is created by an agent
  useEffect(() => {
    const source = new EventSource("/api/events");
    source.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data) as { type?: string };
        if (
          msg.type === "board_list_changed" ||
          msg.type === "board_updated"
        ) {
          const res = await fetch("/api/videos");
          if (res.ok) {
            const data = await res.json();
            setVideos(data.videos ?? []);
          }
        }
      } catch {
        // ignore
      }
    };
    return () => source.close();
  }, []);

  const openWithNotes = (videoSlug: string) => {
    window.open(
      `/presenter/${videoSlug}`,
      `drawlel-presenter-${videoSlug}`,
      "popup=yes,width=640,height=780"
    );
    router.push(`/present/${videoSlug}`);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Give your board a short title.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not create board.");
        setCreating(false);
        return;
      }

      setTitle("");
      setShowCreate(false);
      router.push(`/present/${data.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050806] text-[#f4f7f5]">
      <header className="border-b border-[#1d2922]/80 bg-[#050806]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src="/drawlel-icon.svg"
              alt="Drawlel"
              className="h-9 w-9 rounded-lg border border-[#1d2922]"
            />
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[#f4f7f5]">
                Drawlel
              </h1>
              <p className="text-xs text-slate-400">
                Chalk whiteboard for your videos
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4ade80] px-4 py-2 text-sm font-semibold text-[#050806] transition hover:bg-[#34e89e]"
          >
            <Plus className="h-4 w-4" />
            New Board
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        {/* Clear, friendly welcome */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold tracking-tight text-[#f4f7f5]">
            Your Boards
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Click <strong className="text-slate-200">Open Board</strong> to jump
            straight into your chalkboard canvas.
          </p>
        </div>

        {/* Simple 3-step visual strip */}
        <div className="mb-8 grid gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-xl border border-[#1d2922] bg-[#0b100d] p-4">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#4ade80] font-mono text-xs font-bold text-[#050806]">
              1
            </span>
            <div>
              <p className="text-sm font-medium text-[#f4f7f5]">Open Board</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Drag, sketch, zoom, and animate charts in chalk.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-[#1d2922] bg-[#0b100d] p-4">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#5b8cff] font-mono text-xs font-bold text-[#050806]">
              2
            </span>
            <div>
              <p className="text-sm font-medium text-[#f4f7f5]">
                Speaker Notes <span className="text-slate-500">(optional)</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Opens your private bullet points in a separate popup.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-[#1d2922] bg-[#0b100d] p-4">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#facc15] font-mono text-xs font-bold text-[#050806]">
              3
            </span>
            <div>
              <p className="text-sm font-medium text-[#f4f7f5]">
                Press <kbd className="rounded bg-[#111915] px-1.5 py-0.5 font-mono text-[11px] text-[#4ade80]">P</kbd> to record
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Hides all buttons so only the chalkboard shows on video.
              </p>
            </div>
          </div>
        </div>

        {/* Boards Grid */}
        {videos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#1d2922] bg-[#0b100d] p-12 text-center">
            <Layers className="mx-auto mb-3 h-8 w-8 text-slate-500" />
            <p className="text-sm font-medium text-slate-200">
              No boards yet
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Click <strong>New Board</strong> above to create your first one.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {videos.map((video) => (
              <div
                key={video.slug}
                className="flex flex-col justify-between rounded-xl border border-[#1d2922] bg-[#0b100d] p-6 transition hover:border-[#2e4438]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold text-[#f4f7f5]">
                      {video.title}
                    </h3>
                    {!video.valid && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-400/30 bg-rose-400/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-200">
                        <AlertTriangle className="h-3 w-3" />
                        Needs fix
                      </span>
                    )}
                  </div>

                  {video.subtitle && (
                    <p className="mt-2 line-clamp-2 text-sm text-slate-400">
                      {video.subtitle}
                    </p>
                  )}

                  {video.loadError && (
                    <p className="mt-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                      {video.loadError}
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-slate-500" />
                      {video.sceneCount} scenes
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      ~{formatDuration(video.totalDurationSec)}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-2 border-t border-[#1d2922]/70 pt-4">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/present/${video.slug}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#4ade80] px-4 py-2.5 text-sm font-semibold text-[#050806] transition hover:bg-[#34e89e]"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Open Board
                    </Link>
                    <button
                      type="button"
                      onClick={() => openWithNotes(video.slug)}
                      title="Opens the chalkboard plus a private popup window with your talking points"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1d2922] bg-[#111915] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:border-[#2e4438]"
                    >
                      <NotebookPen className="h-3.5 w-3.5 text-[#5b8cff]" />
                      + Speaker Notes
                    </button>
                  </div>
                  <div className="flex items-center justify-between px-0.5 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <EyeOff className="h-3 w-3" />
                      Notes stay private when you record only the board window
                    </span>
                    <Link
                      href={`/presenter/${video.slug}`}
                      target="_blank"
                      className="text-slate-400 underline decoration-slate-700 hover:text-slate-200"
                    >
                      Notes only
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quiet collapsible technical section for MCP / files */}
        <details className="mt-10 rounded-xl border border-[#1d2922] bg-[#0b100d]/60 px-5 py-3.5 text-xs text-slate-400">
          <summary className="cursor-pointer select-none font-medium text-slate-300 hover:text-[#f4f7f5]">
            Advanced: Connect an AI agent (MCP) or locate board files
          </summary>
          <div className="mt-3 space-y-2 border-t border-[#1d2922]/70 pt-3">
            <p>
              Boards live locally in{" "}
              <code className="font-mono text-[#4ade80]">videos/&lt;name&gt;/</code>{" "}
              (<code className="font-mono text-slate-300">scenes.json</code> +{" "}
              <code className="font-mono text-slate-300">board.drawlel.json</code>).
            </p>
            <p>
              Connect any MCP-compatible agent to draw live onto open boards:
            </p>
            <code className="block rounded-lg border border-[#1d2922] bg-[#050806] px-3 py-2 font-mono text-[#4ade80]">
              node mcp/server.mjs
            </code>
          </div>
        </details>
      </main>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-[#1d2922] bg-[#0b100d] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#f4f7f5]">
                New Board
              </h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-[#111915] hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  What is this video about?
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="How Vector Search Actually Works"
                  className="w-full rounded-lg border border-[#1d2922] bg-[#050806] px-3 py-2.5 text-sm text-[#f4f7f5] placeholder-slate-600 focus:border-[#4ade80] focus:outline-none"
                  autoFocus
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-[#1d2922] px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-[#111915]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-[#4ade80] px-4 py-2 text-xs font-semibold text-[#050806] transition hover:bg-[#34e89e] disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create & Open"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
