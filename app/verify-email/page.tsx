import { Suspense } from "react";
import VerifyEmailView from "@/components/verify-email-view";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Verify email | Musafir-Go",
  description: "Confirm the email address on your Musafir-Go account.",
};

export default function VerifyEmailPage() {
  return (
    <main className='page-shell flex min-h-[75vh] items-center justify-center py-10'>
      <Card className='w-full max-w-md'>
        <CardHeader>
          <CardTitle className='text-2xl'>Verify your email</CardTitle>
          <p className='text-sm text-gray-500'>
            Confirming your address helps protect your account.
          </p>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<div className='h-40' />}>
            <VerifyEmailView />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
