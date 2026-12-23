"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Clock,
  Layers,
  NotebookPen,
  Plus,
  X,
} from "lucide-react";
import {
  BOARD_THEMES,
  getBoardTheme,
  THEME_STORAGE_KEY,
  type BoardThemeId,
} from "@/lib/theme";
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
  const [themeId, setThemeId] = useState<BoardThemeId>("obsidian");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const theme = getBoardTheme(themeId);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY) as BoardThemeId | null;
      if (saved && BOARD_THEMES.some((t) => t.id === saved)) {
        setThemeId(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const selectTheme = (nextId: BoardThemeId) => {
    setThemeId(nextId);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextId);
    } catch {
      // ignore
    }
  };

  // Auto-refresh when a board is created or edited via MCP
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
      setError("Enter a title.");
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
    <div
      className="flex min-h-screen flex-col transition-colors duration-300"
      style={{ backgroundColor: theme.canvas, color: theme.textPrimary }}
    >
      {/* Ultra-Minimal Header */}
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-6 pt-12 pb-8">
        <div className="flex items-center gap-3">
          <img
            src="/drawlel-icon.svg"
            alt="Drawlel"
            className="h-8 w-8 rounded-lg border"
            style={{ borderColor: theme.border }}
          />
          <span className="text-base font-semibold tracking-tight">
            Drawlel
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Subtle Theme Swatch Dots */}
          <div
            className="flex items-center gap-1.5 rounded-full border px-2.5 py-1.5"
            style={{ borderColor: theme.border, backgroundColor: theme.surface }}
            title="Switch studio theme"
          >
            {BOARD_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.name}
                onClick={() => selectTheme(t.id)}
                className="h-3 w-3 rounded-full transition-transform hover:scale-125"
                style={{
                  backgroundColor: t.swatch,
                  outline:
                    themeId === t.id
                      ? `2px solid ${theme.textPrimary}`
                      : "none",
                  outlineOffset: "2px",
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
            style={{ backgroundColor: theme.accent, color: theme.accentText }}
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>
      </header>

      {/* Quiet Centered Board List */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 pb-16">
        <div className="mb-6 flex items-baseline justify-between">
          <h1 className="text-2xl font-medium tracking-tight">Boards</h1>
          <span
            className="font-mono text-xs"
            style={{ color: theme.textMuted }}
          >
            {videos.length}
          </span>
        </div>

        {videos.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed px-6 py-16 text-center"
            style={{ borderColor: theme.border, color: theme.textMuted }}
          >
            <p className="text-sm">No boards yet. Click New to start.</p>
          </div>
        ) : (
          <div
            className="divide-y overflow-hidden rounded-2xl border"
            style={{ borderColor: theme.border, backgroundColor: theme.surface }}
          >
            {videos.map((video) => (
              <div
                key={video.slug}
                className="group flex flex-col justify-between gap-4 px-6 py-5 transition sm:flex-row sm:items-center"
                style={{ borderColor: theme.border }}
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/present/${video.slug}`}
                    className="inline-flex items-center gap-2 text-base font-medium tracking-tight transition hover:opacity-80"
                  >
                    <span className="truncate">{video.title}</span>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 opacity-0 transition group-hover:opacity-60"
                    />
                  </Link>
                  <div
                    className="mt-1 flex items-center gap-4 text-xs"
                    style={{ color: theme.textMuted }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3 w-3" />
                      {video.sceneCount} scenes
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDuration(video.totalDurationSec)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openWithNotes(video.slug)}
                    title="Open board with private Speaker Notes popup"
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition hover:opacity-90"
                    style={{
                      borderColor: theme.border,
                      backgroundColor: theme.elevated,
                      color: theme.textPrimary,
                    }}
                  >
                    <NotebookPen className="h-3.5 w-3.5" />
                    + Notes
                  </button>
                  <Link
                    href={`/present/${video.slug}`}
                    className="inline-flex items-center rounded-lg px-4 py-2 text-xs font-semibold transition hover:opacity-90"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.accentText,
                    }}
                  >
                    Open
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Whisper-quiet footer */}
        <footer
          className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-12 text-xs"
          style={{ color: theme.textMuted }}
        >
          <span>
            Press <kbd className="font-mono opacity-90">P</kbd> to hide UI while recording
          </span>
          <details className="group relative">
            <summary className="cursor-pointer select-none opacity-75 hover:opacity-100">
              MCP &amp; files
            </summary>
            <div
              className="mt-2 rounded-xl border p-3 font-mono text-[11px]"
              style={{
                borderColor: theme.border,
                backgroundColor: theme.surface,
                color: theme.textPrimary,
              }}
            >
              node mcp/server.mjs
            </div>
          </details>
        </footer>
      </main>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-sm rounded-2xl border p-6"
            style={{
              borderColor: theme.border,
              backgroundColor: theme.surface,
              color: theme.textPrimary,
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">New board</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 opacity-60 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Board title..."
                autoFocus
                className="w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none"
                style={{
                  borderColor: theme.border,
                  backgroundColor: theme.canvas,
                  color: theme.textPrimary,
                }}
              />
              {error && (
                <p className="text-xs text-rose-400">{error}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg px-3 py-1.5 text-xs opacity-70 hover:opacity-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg px-4 py-1.5 text-xs font-semibold transition hover:opacity-90 disabled:opacity-50"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentText,
                  }}
                >
                  {creating ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
