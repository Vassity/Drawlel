import { NextResponse } from "next/server";
import { emitLiveEvent } from "@/lib/events";
import { guardLocalRequest } from "@/lib/requestGuard";
import { isValidSlug } from "@/lib/validation";

export const dynamic = "force-dynamic";

function isNonNegativeInt(val: unknown): val is number {
  return typeof val === "number" && Number.isInteger(val) && val >= 0;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const denied = guardLocalRequest(request, { requireSameOrigin: true });
  if (denied) return denied;

  const { slug } = await context.params;
  if (!isValidSlug(slug)) {
    return NextResponse.json({ error: "Invalid slug." }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    const payload = body as {
      type?: unknown;
      sceneIndex?: unknown;
      replay?: unknown;
    };

    if (payload.type === "board_updated") {
      emitLiveEvent({
        type: "board_updated",
        slug,
        replay: Boolean(payload.replay),
        timestamp: Date.now(),
      });
    } else if (
      payload.type === "scene_changed" &&
      isNonNegativeInt(payload.sceneIndex)
    ) {
      emitLiveEvent({
        type: "scene_changed",
        slug,
        sceneIndex: payload.sceneIndex,
        timestamp: Date.now(),
      });
    } else if (payload.type === "replay_animation") {
      if (
        payload.sceneIndex !== undefined &&
        !isNonNegativeInt(payload.sceneIndex)
      ) {
        return NextResponse.json(
          { error: "sceneIndex must be a non-negative integer." },
          { status: 400 }
        );
      }
      emitLiveEvent({
        type: "replay_animation",
        slug,
        sceneIndex: payload.sceneIndex,
        timestamp: Date.now(),
      });
    } else {
      return NextResponse.json(
        { error: "Unsupported command type." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process command." },
      { status: 500 }
    );
  }
}
