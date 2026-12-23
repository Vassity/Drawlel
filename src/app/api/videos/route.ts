import { NextResponse } from "next/server";
import { emitLiveEvent } from "@/lib/events";
import { createStarterVideo, listVideos, VideoError } from "@/lib/videos";

export const dynamic = "force-dynamic";

export async function GET() {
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
  try {
    const body = (await request.json()) as { title?: string; slug?: string };
    const created = await createStarterVideo(body?.title ?? "", body?.slug);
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
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create video." },
      { status: 500 }
    );
  }
}
