import { notFound, redirect } from "next/navigation";
import SharedTripView from "@/components/shared-trip-view";
import { fetchApiServer, getSession } from "@/lib/auth";
import type { SharedTrip } from "@/types/api";

export const metadata = {
  title: "Shared plan | Musafir-Go",
  description: "A read-only itinerary shared with followers.",
  robots: { index: false, follow: false },
};

export default async function FollowerTripPage({
  params,
}: {
  params: Promise<{ username: string; tripId: string }>;
}) {
  const { username, tripId } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  let trip: SharedTrip | null = null;
  try {
    trip = await fetchApiServer<SharedTrip>(
      `/api/users/${encodeURIComponent(username)}/trips/${encodeURIComponent(tripId)}`,
    );
  } catch {
    trip = null;
  }

  if (!trip) notFound();

  return (
    <SharedTripView
      trip={trip}
      variant='follower'
      backHref={`/u/${username}`}
      backLabel={`Back to @${username}`}
      copySource={{ username, tripId }}
    />
  );
}
