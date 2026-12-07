import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayAll, TrackRow } from "@/components/pieces";
import { requireUser } from "@/lib/auth";
import { moodMeta } from "@/lib/format";
import { getAlbum } from "@/lib/music";

export const dynamic = "force-dynamic";
export const metadata = { title: "Álbum" };

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const data = await getAlbum(decodeURIComponent(id));
  if (!data) notFound();
  const { album, tracks } = data;
  const mood = moodMeta(album.mood);
  return (
    <div className="album-layout">
      <div>
        <img className="poster" src={album.coverUrl} alt="" />
        <p className="license-note">
          {tracks[0]?.license} · {tracks[0]?.source}.{" "}
          {tracks[0]?.licenseUrl ? (
            <a href={tracks[0].licenseUrl} target="_blank" rel="noreferrer">
              Licencia
            </a>
          ) : null}
          {album.artist.includes("Kevin MacLeod") ? " Kevin MacLeod (incompetech.com), CC BY." : null}
        </p>
      </div>
      <div>
        <p className="kicker">
          {mood.label} · {album.year || "libre"} · {album.trackCount} piezas
        </p>
        <h1 className="display" style={{ fontSize: "clamp(2.4rem, 5vw, 4.4rem)", margin: "8px 0" }}>
          {album.album}
        </h1>
        <p className="lede">{album.artist}</p>
        <div className="row-actions">
          <PlayAll tracks={tracks} label="Poner el disco" />
          <Link href="/explorar" className="btn-ghost">
            Volver
          </Link>
        </div>
        <div className="track-list" style={{ marginTop: 18 }}>
          {tracks.map((track, index) => (
            <TrackRow key={track.id} track={track} queue={tracks} index={index} showAlbum={false} />
          ))}
        </div>
      </div>
    </div>
  );
}
