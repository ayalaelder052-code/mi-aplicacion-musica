import { AhoraView } from "@/components/ahora-view";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ahora" };

export default async function NowPage() {
  await requireUser();
  return <AhoraView />;
}
