import LoginForm from "@/components/login-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Image from "next/image";
import Link from "next/link";

const oauthErrors: Record<string, string> = {
  google:
    "Google sign-in was cancelled or could not be completed. Please try again.",
  github:
    "GitHub sign-in was cancelled or could not be completed. Please try again.",
  "no-user":
    "We couldn't find an account for that provider. Try a different sign-in method.",
  session: "We couldn't finish signing you in. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const params = await searchParams;
  const errorCode = Array.isArray(params.error) ? params.error[0] : params.error;
  const oauthError = errorCode ? oauthErrors[errorCode] : undefined;

  return (
    <div className="flex justify-center items-center h-screen bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-3 flex justify-center">
            <Image
              src="/logo.png"
              alt="Musafir-Go logo"
              width={72}
              height={72}
              priority
              className="h-16 w-16 rounded-full object-cover shadow-sm ring-1 ring-black/10"
            />
          </div>
          <CardTitle className="text-2xl">Sign In</CardTitle>
          <p className="text-gray-500">Use email or choose a social provider</p>
        </CardHeader>
        <CardContent>
          <LoginForm initialError={oauthError} />
          <div className="mt-4 text-center text-sm">
            <Link href="/" className="text-blue-600 hover:underline">
              Back to Homepage
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
