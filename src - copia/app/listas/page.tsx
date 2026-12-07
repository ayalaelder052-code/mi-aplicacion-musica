import { PlaylistCreator } from "@/components/playlist-creator";
import { PlaylistCard } from "@/components/pieces";
import { requireUser } from "@/lib/auth";
import { listPlaylists } from "@/lib/music";

export const dynamic = "force-dynamic";
export const metadata = { title: "Listas" };

export default async function PlaylistsPage() {
  const user = await requireUser();
  const playlists = await listPlaylists(user.id);
  return (
    <div>
      <header className="page-head">
        <div>
          <p className="kicker">Listas</p>
          <h1>Colecciones privadas.</h1>
          <p className="lede">Nadie más las ve. Ni siquiera hay un “compartir”.</p>
        </div>
      </header>
      <div className="two-col">
        <div className="plist-grid">
          {playlists.map((playlist) => (
            <PlaylistCard key={playlist.id} playlist={playlist} />
          ))}
        </div>
        <PlaylistCreator />
      </div>
    </div>
  );
}
