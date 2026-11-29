import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import GlobeExplorer from "@/components/globe-explorer";

export const metadata = {
  title: "Travel Globe | Musafir-Go",
  description:
    "See every saved stop, replay your journeys, and highlight visited countries on a 3D globe.",
};

export default async function GlobePage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return <GlobeExplorer />;
}
