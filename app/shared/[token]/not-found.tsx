import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Link2Off } from "lucide-react";

export default function SharedTripNotFound() {
  return (
    <main className='page-shell flex min-h-[60vh] flex-col items-center justify-center py-16 text-center'>
      <span className='flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-500'>
        <Link2Off className='h-6 w-6' />
      </span>
      <h1 className='mt-5 text-2xl font-bold text-gray-900'>
        This shared trip is no longer available
      </h1>
      <p className='mt-2 max-w-md text-gray-600'>
        The owner may have stopped sharing, or the link may be incomplete.
      </p>
      <Button asChild className='mt-6'>
        <Link href='/'>Go to Musafir-Go</Link>
      </Button>
    </main>
  );
}
