import { LibraryView } from "@/components/library-view";
import { requireUser } from "@/lib/auth";
import { getAllTracks, getFavoriteIds, getHistory } from "@/lib/music";

export const dynamic = "force-dynamic";
export const metadata = { title: "Biblioteca" };

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const tab = params.tab || "favoritas";
  const [tracks, favoriteIds, history] = await Promise.all([
    getAllTracks(),
    getFavoriteIds(user.id),
    getHistory(user.id, 60),
  ]);
  const fav = new Set(favoriteIds);
  return (
    <LibraryView
      tab={tab}
      tracks={tracks}
      favorites={tracks.filter((track) => fav.has(track.id))}
      history={history}
    />
  );
}
