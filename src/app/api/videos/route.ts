import { NextResponse } from "next/server";
import { emitLiveEvent } from "@/lib/events";
import { guardLocalRequest } from "@/lib/requestGuard";
import { createStarterVideo, listVideos, VideoError } from "@/lib/videos";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = guardLocalRequest(request);
  if (denied) return denied;

  try {
    const videos = await listVideos();
    return NextResponse.json({ videos });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list videos." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const denied = guardLocalRequest(request, { requireSameOrigin: true });
  if (denied) return denied;

  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }
    const { title, slug } = body as { title?: unknown; slug?: unknown };
    if (typeof title !== "string") {
      return NextResponse.json(
        { error: "Video title must be a string." },
        { status: 400 }
      );
    }
    if (slug !== undefined && typeof slug !== "string") {
      return NextResponse.json(
        { error: "Video slug must be a string." },
        { status: 400 }
      );
    }

    const created = await createStarterVideo(title, slug);
    emitLiveEvent({
      type: "board_list_changed",
      slug: created.manifest.slug,
      timestamp: Date.now(),
    });
    return NextResponse.json(
      {
        slug: created.manifest.slug,
        manifest: created.manifest,
        validation: created.validation,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof VideoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create video." },
      { status: 500 }
    );
  }
}
