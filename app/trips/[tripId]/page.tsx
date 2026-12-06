import { getSession, fetchApiServer } from "@/lib/auth";
import TripDetailClient, {
  type TripWithLocations,
} from "@/components/trip-detail";
import type { ApiTripShell } from "@/types/api";

export default async function TripDetailPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = await params;
  const session = await getSession();

  if (!session) {
    return (
      <main className='flex min-h-screen items-center justify-center text-xl text-gray-700'>
        Please Sign In.
      </main>
    );
  }

  let trip: ApiTripShell | null = null;
  try {
    trip = await fetchApiServer<ApiTripShell>(`/api/trips/${tripId}/shell`);
  } catch {
    trip = null;
  }

  if (!trip) {
    return (
      <main className='flex min-h-screen items-center justify-center text-xl text-gray-700'>
        Trip Not Found.
      </main>
    );
  }

  const tripWithDates = {
    ...trip,
    startDate: new Date(trip.startDate),
    endDate: new Date(trip.endDate),
    locations: (trip.locations ?? []).map((loc) => ({
      ...loc,
      createAt: new Date(loc.createAt),
      updateAt: loc.updateAt ? new Date(loc.updateAt) : null,
    })),
  } as TripWithLocations;

  return (
    <main id='trip-main' className='min-w-0'>
      <TripDetailClient
        trip={tripWithDates}
        currentUserId={session.id}
        preferredCurrency={session.preferredCurrency ?? null}
        autoConvertCurrency={session.autoConvertCurrency ?? false}
      />
    </main>
  );
}
