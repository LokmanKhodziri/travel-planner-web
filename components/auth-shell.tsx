import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

interface AuthShellProps {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}

/**
 * Shared frame for the account flows (forgot password, reset, verify).
 * Keeps them in the same parchment/emerald world as the login page without
 * repeating the split-photo composition.
 */
export default function AuthShell({
  icon,
  eyebrow,
  title,
  description,
  children,
}: AuthShellProps) {
  return (
    <main className='relative min-h-[calc(100vh-5rem)] overflow-hidden bg-background'>
      <div className='paper-grain pointer-events-none absolute inset-0' />
      <div className='pointer-events-none absolute -right-24 top-16 h-72 w-72 rounded-full border border-primary/10' />
      <div className='page-shell relative flex min-h-[calc(100vh-5rem)] items-center justify-center py-12'>
        <Card className='w-full max-w-md border-border bg-card/95 shadow-xl shadow-primary/5 backdrop-blur'>
          <CardHeader className='text-center'>
            <div className='mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15'>
              {icon}
            </div>
            <p className='eyebrow'>{eyebrow}</p>
            <CardTitle className='font-display text-3xl font-semibold'>
              {title}
            </CardTitle>
            <p className='text-sm leading-6 text-muted-foreground'>
              {description}
            </p>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </div>
    </main>
  );
}
