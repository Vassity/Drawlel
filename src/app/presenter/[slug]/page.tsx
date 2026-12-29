import Link from "next/link";
import { loadVideo, VideoError } from "@/lib/videos";
import { PresenterNotesClient } from "@/components/PresenterNotesClient";

export const dynamic = "force-dynamic";

export default async function PresenterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  try {
    const data = await loadVideo(slug);
    return <PresenterNotesClient manifest={data.manifest} />;
  } catch (err) {
    const message =
      err instanceof VideoError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Unable to load presenter notes.";
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050806] p-6 text-[#f4f7f5]">
        <div className="max-w-md rounded-xl border border-rose-500/30 bg-[#0b100d] p-6 text-center">
          <h1 className="text-base font-semibold text-rose-200">
            Notes unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-400">{message}</p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-lg bg-[#4ade80] px-4 py-2 text-xs font-semibold text-[#050806] hover:bg-[#86efac]"
          >
            Back to Video Boards
          </Link>
        </div>
      </div>
    );
  }
}
