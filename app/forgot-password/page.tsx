import ForgotPasswordForm from "@/components/forgot-password-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Forgot password | Musafir-Go",
  description: "Request a password reset link for your Musafir-Go account.",
};

export default function ForgotPasswordPage() {
  return (
    <main className='page-shell flex min-h-[75vh] items-center justify-center py-10'>
      <Card className='w-full max-w-md'>
        <CardHeader>
          <CardTitle className='text-2xl'>Forgot password</CardTitle>
          <p className='text-sm text-gray-500'>
            We will email you a secure link to reset it.
          </p>
        </CardHeader>
        <CardContent>
          <ForgotPasswordForm />
        </CardContent>
      </Card>
    </main>
  );
}
