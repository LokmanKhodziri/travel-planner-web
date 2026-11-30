import { Suspense } from "react";
import ResetPasswordForm from "@/components/reset-password-form";
import AuthShell from "@/components/auth-shell";
import { ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Reset password | Musafir-Go",
  description: "Choose a new password for your Musafir-Go account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      icon={<ShieldCheck className='h-6 w-6' />}
      eyebrow='Account security'
      title='Choose a new password'
      description='This link can only be used once.'
    >
      <Suspense fallback={<div className='h-40' />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
