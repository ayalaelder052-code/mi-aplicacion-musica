import { ExploreView } from "@/components/explore-view";
import { requireUser } from "@/lib/auth";
import { groupAlbums } from "@/lib/format";
import { getAllTracks } from "@/lib/music";

export const dynamic = "force-dynamic";
export const metadata = { title: "Explorar" };

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireUser();
  const params = await searchParams;
  const tracks = await getAllTracks();
  return <ExploreView tracks={tracks} albums={groupAlbums(tracks)} initialQuery={params.q || ""} />;
}
