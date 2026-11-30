import ForgotPasswordForm from "@/components/forgot-password-form";
import AuthShell from "@/components/auth-shell";
import { KeyRound } from "lucide-react";

export const metadata = {
  title: "Forgot password | Musafir-Go",
  description: "Request a password reset link for your Musafir-Go account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      icon={<KeyRound className='h-6 w-6' />}
      eyebrow='Account recovery'
      title='Forgot password'
      description='We will email you a secure link to choose a new one.'
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
