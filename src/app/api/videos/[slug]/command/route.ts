import { NextResponse } from "next/server";
import { emitLiveEvent } from "@/lib/events";
import { isValidSlug } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!isValidSlug(slug)) {
    return NextResponse.json({ error: "Invalid slug." }, { status: 400 });
  }

  try {
    const body = (await request.json()) as {
      type?: "board_updated" | "scene_changed" | "replay_animation";
      sceneIndex?: number;
      replay?: boolean;
    };

    if (body.type === "board_updated") {
      emitLiveEvent({
        type: "board_updated",
        slug,
        replay: Boolean(body.replay),
        timestamp: Date.now(),
      });
    } else if (body.type === "scene_changed" && typeof body.sceneIndex === "number") {
      emitLiveEvent({
        type: "scene_changed",
        slug,
        sceneIndex: body.sceneIndex,
        timestamp: Date.now(),
      });
    } else if (body.type === "replay_animation") {
      emitLiveEvent({
        type: "replay_animation",
        slug,
        sceneIndex:
          typeof body.sceneIndex === "number" ? body.sceneIndex : undefined,
        timestamp: Date.now(),
      });
    } else {
      return NextResponse.json({ error: "Unsupported command type." }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
}
