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
      <div className="flex min-h-screen items-center justify-center bg-[#0a0e14] p-6 text-[#eef2f7]">
        <div className="max-w-md rounded-xl border border-rose-500/30 bg-[#131922] p-6 text-center">
          <h1 className="text-base font-semibold text-rose-200">
            Notes unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-400">{message}</p>
        </div>
      </div>
    );
  }
}
