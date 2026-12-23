import { listVideos } from "@/lib/videos";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const videos = await listVideos();
  return <HomeClient initialVideos={videos} />;
}
