import { Suspense } from "react";
import VerifyEmailView from "@/components/verify-email-view";
import AuthShell from "@/components/auth-shell";
import { MailCheck } from "lucide-react";

export const metadata = {
  title: "Verify email | Musafir-Go",
  description: "Confirm the email address on your Musafir-Go account.",
};

export default function VerifyEmailPage() {
  return (
    <AuthShell
      icon={<MailCheck className='h-6 w-6' />}
      eyebrow='Account security'
      title='Verify your email'
      description='Confirming your address helps protect your account.'
    >
      <Suspense fallback={<div className='h-40' />}>
        <VerifyEmailView />
      </Suspense>
    </AuthShell>
  );
}
