import { SalaView } from "@/components/sala-view";
import { requireUser } from "@/lib/auth";
import { getHome } from "@/lib/music";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sala" };

export default async function HomePage() {
  const user = await requireUser();
  const data = await getHome(user.id);
  return <SalaView {...data} />;
}
