import { notFound } from "next/navigation";
import SharedTripView from "@/components/shared-trip-view";
import type { SharedTrip } from "@/types/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const metadata = {
  title: "Shared itinerary | Musafir-Go",
  description: "A read-only Muslim-friendly travel itinerary shared with you.",
  robots: { index: false, follow: false },
};

export default async function SharedTripPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const response = await fetch(
    `${API_URL}/api/shared/trips/${encodeURIComponent(token)}`,
    { cache: "no-store" },
  );

  if (!response.ok) {
    notFound();
  }

  const trip = (await response.json()) as SharedTrip;
  return <SharedTripView trip={trip} token={token} />;
}
