import { notFound } from "next/navigation";
import { PlaylistTools, PlaylistTrackList } from "@/components/playlist-tools";
import { requireUser } from "@/lib/auth";
import { getPlaylistDetail } from "@/lib/music";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: `Lista ${id}` };
}

export default async function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const data = await getPlaylistDetail(user.id, Number(id));
  if (!data) notFound();
  return (
    <div className="playlist-layout">
      <div>
        <div className={`plist-cover mood-${data.playlist.coverMood}`} style={{ height: 280, borderRadius: 22 }}>
          {data.playlist.coverUrl ? <img src={data.playlist.coverUrl} alt="" /> : <img src="/brand/logo.jpg" alt="" />}
        </div>
      </div>
      <div>
        <p className="kicker">Lista privada · {data.tracks.length} piezas</p>
        <h1 className="display" style={{ fontSize: "clamp(2.6rem, 5vw, 4.6rem)", margin: "8px 0" }}>
          {data.playlist.name}
        </h1>
        <p className="lede">{data.playlist.description || "Sin nota. Solo la música."}</p>
        <PlaylistTools id={data.playlist.id} name={data.playlist.name} description={data.playlist.description} />
        <div style={{ marginTop: 18 }}>
          <PlaylistTrackList playlistId={data.playlist.id} tracks={data.tracks} />
        </div>
      </div>
    </div>
  );
}
