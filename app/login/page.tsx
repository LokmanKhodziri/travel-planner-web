import LoginForm from "@/components/login-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Image from "next/image";
import Link from "next/link";
import { Moon } from "lucide-react";

const oauthErrors: Record<string, string> = {
  google:
    "Google sign-in was cancelled or could not be completed. Please try again.",
  facebook:
    "Facebook sign-in was cancelled or could not be completed. Please try again.",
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
    <div className='relative min-h-[calc(100vh-5rem)] overflow-hidden bg-background'>
      <div className='paper-grain pointer-events-none absolute inset-0' />
      <div className='page-shell relative grid min-h-[calc(100vh-5rem)] items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16'>
        <div className='hidden lg:block'>
          <div className='relative mx-auto max-w-sm'>
            <div className='arch relative h-[26rem] overflow-hidden border border-border shadow-2xl shadow-primary/15'>
              <Image
                src='https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=900&q=80'
                alt='Istanbul skyline at dusk'
                fill
                sizes='380px'
                className='object-cover'
              />
              <div className='absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent' />
              <div className='absolute inset-x-6 bottom-6 text-white'>
                <Moon className='h-5 w-5 text-saffron' />
                <p className='mt-3 font-display text-2xl font-semibold leading-snug'>
                  The journey is part of the worship.
                </p>
                <p className='mt-2 text-xs text-white/75'>
                  Plan with prayer, Halal food and the road in mind.
                </p>
              </div>
            </div>
            <div className='editorial-card absolute -bottom-6 -right-4 max-w-[15rem] p-4'>
              <p className='text-[10px] font-bold uppercase tracking-[0.18em] text-primary'>
                Next prayer
              </p>
              <p className='mt-1 font-display text-lg font-semibold text-foreground'>
                Maghrib · 19:12
              </p>
              <p className='mt-1 text-xs text-muted-foreground'>
                Masjid Sultan Ahmed · 600 m
              </p>
            </div>
          </div>
        </div>

        <Card className='mx-auto w-full max-w-md border-border bg-card/95 shadow-xl shadow-primary/5 backdrop-blur'>
          <CardHeader className='text-center'>
            <div className='mb-3 flex justify-center'>
              <span className='relative flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/15'>
                <Image
                  src="/logo.png"
                  alt="Musafir-Go logo"
                  width={72}
                  height={72}
                  priority
                  className="relative h-12 w-12 object-contain"
                />
              </span>
            </div>
            <CardTitle className='font-display text-3xl font-semibold'>
              Welcome back
            </CardTitle>
            <p className='text-sm text-muted-foreground'>
              Sign in to pick up your journey where you left it.
            </p>
          </CardHeader>
          <CardContent>
            <LoginForm initialError={oauthError} />
            <div className="mt-5 text-center text-sm">
              <Link
                href="/"
                className="font-medium text-primary hover:underline"
              >
                Back to homepage
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
