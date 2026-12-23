"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  Layers,
  MonitorPlay,
  NotebookPen,
  Plus,
  Sparkles,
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
  const [slug, setSlug] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-refresh board list when an MCP agent creates or edits a board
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

  const openDualWindow = (videoSlug: string) => {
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
      setError("Please enter a video title.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to create board.");
        setCreating(false);
        return;
      }

      setTitle("");
      setSlug("");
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
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src="/drawlel-icon.svg"
              alt="Drawlel"
              className="h-9 w-9 rounded-lg border border-sky-400/25"
            />
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[#f4f7f5]">
                Drawlel
              </h1>
              <p className="text-xs text-slate-400">
                Original Chalk Whiteboard Studio · HiDPI + MCP
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#4ade80]/30 bg-[#4ade80]/10 px-3.5 py-2 text-sm font-medium text-emerald-200 transition hover:bg-[#4ade80]/20"
          >
            <Plus className="h-4 w-4" />
            New Board
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#f4f7f5]">
              Your Chalk Boards
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Stored locally in{" "}
              <code className="rounded bg-[#111915] px-1.5 py-0.5 font-mono text-xs text-[#4ade80]">
                videos/&lt;slug&gt;/
              </code>{" "}
              with <code className="font-mono text-xs text-slate-300">scenes.json</code>{" "}
              and{" "}
              <code className="font-mono text-xs text-slate-300">
                board.drawlel.json
              </code>
              .
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-[#4ade80]" />
            {videos.length} {videos.length === 1 ? "board" : "boards"} ready
          </span>
        </div>

        {videos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#1d2922] bg-[#0b100d] p-12 text-center">
            <Layers className="mx-auto mb-3 h-8 w-8 text-slate-500" />
            <p className="text-sm font-medium text-slate-200">
              No boards yet
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Click New Board or ask a connected MCP agent to draw one.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {videos.map((video) => (
              <div
                key={video.slug}
                className="flex flex-col justify-between rounded-xl border border-[#1d2922] bg-[#0b100d] p-5 transition hover:border-slate-600"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-semibold text-[#f4f7f5]">
                        {video.title}
                      </h3>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        {video.slug}
                      </p>
                    </div>
                    {video.valid ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-0.5 text-[11px] font-medium text-teal-200">
                        <CheckCircle2 className="h-3 w-3" />
                        Ready
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-400/30 bg-rose-400/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-200">
                        <AlertTriangle className="h-3 w-3" />
                        {video.errorCount} error{video.errorCount === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>

                  {video.subtitle && (
                    <p className="mt-2.5 line-clamp-2 text-sm text-slate-400">
                      {video.subtitle}
                    </p>
                  )}

                  {video.loadError && (
                    <p className="mt-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                      {video.loadError}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-slate-500" />
                      {video.sceneCount} scenes
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      {formatDuration(video.totalDurationSec)}
                    </span>
                    {video.warningCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {video.warningCount} warning
                        {video.warningCount === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#1d2922]/70 pt-4">
                  <button
                    type="button"
                    onClick={() => openDualWindow(video.slug)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#4ade80] px-3.5 py-2 text-sm font-semibold text-[#050806] transition hover:bg-[#34e89e]"
                  >
                    <MonitorPlay className="h-4 w-4" />
                    Dual-Window Present
                  </button>
                  <Link
                    href={`/present/${video.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1d2922] bg-[#111915] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500"
                  >
                    Stage
                  </Link>
                  <Link
                    href={`/presenter/${video.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1d2922] bg-[#111915] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500"
                  >
                    <NotebookPen className="h-3.5 w-3.5" />
                    Notes
                    <ExternalLink className="h-3 w-3 text-slate-500" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <section className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#1d2922] bg-[#0b100d]/80 p-5">
            <h3 className="text-sm font-semibold text-[#f4f7f5]">
              OBS Clean Chalk Recording
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-400">
              <li>
                1. Launch <strong className="text-slate-200">Dual-Window Present</strong>{" "}
                for the Stage + hidden Notes popup.
              </li>
              <li>
                2. Capture only the Stage window with OBS{" "}
                <strong className="text-slate-200">Window Capture</strong>.
              </li>
              <li>
                3. Press <kbd className="rounded bg-[#111915] px-1.5 py-0.5 font-mono text-[#4ade80]">P</kbd>{" "}
                for zero-chrome mode,{" "}
                <kbd className="rounded bg-[#111915] px-1.5 py-0.5 font-mono text-[#4ade80]">←</kbd>{" "}
                <kbd className="rounded bg-[#111915] px-1.5 py-0.5 font-mono text-[#4ade80]">→</kbd>{" "}
                to glide between scenes, and{" "}
                <kbd className="rounded bg-[#111915] px-1.5 py-0.5 font-mono text-[#4ade80]">A</kbd>{" "}
                to replay the chalk draw-on animation.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#1d2922] bg-[#0b100d]/80 p-5">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#4ade80]" />
              <h3 className="text-sm font-semibold text-[#f4f7f5]">
                Live MCP Agent Drawing
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Connect any MCP-compatible AI agent to{" "}
              <code className="font-mono text-[#4ade80]">drawlel-mcp</code> and watch
              chalk diagrams draw themselves live onto your open browser canvas.
            </p>
            <code className="mt-2.5 block rounded-lg border border-[#1d2922] bg-[#0a0e14] px-3 py-2 font-mono text-xs text-[#4ade80]">
              node mcp/server.mjs
            </code>
          </div>
        </section>
      </main>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-[#1d2922] bg-[#0b100d] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#f4f7f5]">
                Create New Chalk Board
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
                  Video Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="How Vector Search Actually Works"
                  className="w-full rounded-lg border border-[#1d2922] bg-[#050806] px-3 py-2 text-sm text-[#f4f7f5] placeholder-slate-600 focus:border-sky-400 focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Folder Slug <span className="text-slate-500">(optional)</span>
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="vector-search-explained"
                  className="w-full rounded-lg border border-[#1d2922] bg-[#050806] px-3 py-2 font-mono text-sm text-[#f4f7f5] placeholder-slate-600 focus:border-sky-400 focus:outline-none"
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
