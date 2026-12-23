import { NextResponse } from "next/server";
import { loadVideo, VideoError } from "@/lib/videos";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const data = await loadVideo(slug);
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof VideoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load video." },
      { status: 500 }
    );
  }
}
