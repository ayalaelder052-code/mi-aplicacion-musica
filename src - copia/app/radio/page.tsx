import { RadioView } from "@/components/radio-view";
import { requireUser } from "@/lib/auth";
import { pickDaily } from "@/lib/format";
import { getAllTracks } from "@/lib/music";

export const dynamic = "force-dynamic";
export const metadata = { title: "Radio" };

export default async function RadioPage() {
  await requireUser();
  const tracks = await getAllTracks();
  return <RadioView tracks={tracks} daily={pickDaily(tracks, 18)} />;
}
