import { Suspense } from "react";
import ResetPasswordForm from "@/components/reset-password-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Reset password | Musafir-Go",
  description: "Choose a new password for your Musafir-Go account.",
};

export default function ResetPasswordPage() {
  return (
    <main className='page-shell flex min-h-[75vh] items-center justify-center py-10'>
      <Card className='w-full max-w-md'>
        <CardHeader>
          <CardTitle className='text-2xl'>Choose a new password</CardTitle>
          <p className='text-sm text-gray-500'>
            This link can only be used once.
          </p>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<div className='h-40' />}>
            <ResetPasswordForm />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
