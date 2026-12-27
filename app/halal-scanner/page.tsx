import { redirect } from "next/navigation";
import PageHeader from "@/components/page-header";
import HalalLabelScanner from "@/components/halal-label-scanner";
import HalalProductSearch from "@/components/halal-product-search";
import { getSession } from "@/lib/auth";

export const metadata = {
  title: "Halal scanner | Musafir-Go",
  description:
    "Scan a food label or search packaged food by brand, product name or barcode for halal screening.",
  robots: { index: false, follow: false },
};

export default async function HalalScannerPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <main className='page-shell min-w-0 space-y-6 py-8 sm:py-10'>
      <PageHeader
        eyebrow='Halal food'
        title='Halal scanner'
        description='Scan an ingredients label or search packaged food by brand, product name or barcode.'
      />
      <HalalLabelScanner />
      <HalalProductSearch />
    </main>
  );
}
