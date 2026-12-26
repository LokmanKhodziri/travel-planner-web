import { redirect } from "next/navigation";
import PageHeader from "@/components/page-header";
import HalalLabelScanner from "@/components/halal-label-scanner";
import { getSession } from "@/lib/auth";

export const metadata = {
  title: "Halal label scanner | Musafir-Go",
  description:
    "Scan a packaged food ingredient label for pork, alcohol and ingredients that need halal verification.",
  robots: { index: false, follow: false },
};

export default async function HalalScannerPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <main className='page-shell min-w-0 space-y-6 py-8 sm:py-10'>
      <PageHeader
        eyebrow='Halal food'
        title='Halal label scanner'
        description='Photograph an ingredients panel to screen for pork, alcohol and additives that need checking.'
      />
      <HalalLabelScanner />
    </main>
  );
}
