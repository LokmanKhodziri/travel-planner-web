import { getSession } from "@/lib/auth";
import PrintableTrip from "@/components/printable-trip";
import Link from "next/link";

export default async function PrintTripPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = await params;
  const session = await getSession();

  if (!session) {
    return (
      <main className="page-shell py-16 text-center">
        <p className="text-gray-700">Please sign in to print this trip.</p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-white"
        >
          Sign in
        </Link>
      </main>
    );
  }

  return <PrintableTrip tripId={tripId} />;
}
