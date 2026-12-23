import { NextResponse } from "next/server";
import { emitLiveEvent } from "@/lib/events";
import { saveBoard, VideoError } from "@/lib/videos";

export const dynamic = "force-dynamic";

export async function PUT(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const result = await saveBoard(slug, body);
    emitLiveEvent({
      type: "board_updated",
      slug,
      replay: false,
      timestamp: Date.now(),
    });
    return NextResponse.json({ ok: true, ...result });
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
      { error: err instanceof Error ? err.message : "Failed to save board." },
      { status: 500 }
    );
  }
}
