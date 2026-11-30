import PageHeader from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { ArrowRight, Trash2 } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Delete your account | Musafir-Go",
  description:
    "How to delete your Musafir-Go account and the data attached to it.",
};

export default function AccountDeletionPage() {
  return (
    <main className='page-shell py-10'>
      <div className='mx-auto max-w-3xl space-y-8'>
        <PageHeader
          eyebrow='Your data'
          title='Delete your account'
          description='Remove your Musafir-Go account, trips, expenses, photos and suggestions.'
        />

        <div className='editorial-card space-y-8 p-6 sm:p-10'>
          <section className='space-y-3'>
            <div className='flex items-center gap-2'>
              <span className='flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                <Trash2 className='h-4 w-4' />
              </span>
              <h2 className='font-display text-xl font-semibold text-foreground'>
                Delete it in the app
              </h2>
            </div>
            <ol className='list-decimal space-y-2 pl-5 text-sm leading-7 text-muted-foreground'>
              <li>Sign in to Musafir-Go.</li>
              <li>Open your Profile.</li>
              <li>
                Scroll to <strong className='text-foreground'>Danger zone</strong>{" "}
                and choose <strong className='text-foreground'>Delete account</strong>.
              </li>
              <li>
                Confirm with your password and type{" "}
                <strong className='text-foreground'>DELETE</strong>.
              </li>
            </ol>
            <Button asChild className='mt-2 gap-2'>
              <Link href='/profile'>
                Open profile
                <ArrowRight className='h-4 w-4' />
              </Link>
            </Button>
          </section>

          <section className='space-y-3 border-t border-border pt-6'>
            <h2 className='font-display text-xl font-semibold text-foreground'>
              What gets deleted
            </h2>
            <p className='text-sm leading-7 text-muted-foreground'>
              Your account, profile details, trips, saved places, activities,
              expenses, budgets, photos, shared links, guest suggestions and
              feedback are removed. Shared links stop working immediately.
            </p>
          </section>

          <section className='space-y-3 border-t border-border pt-6'>
            <h2 className='font-display text-xl font-semibold text-foreground'>
              If you cannot sign in
            </h2>
            <p className='text-sm leading-7 text-muted-foreground'>
              Email{" "}
              <a
                href='mailto:support@musafirgo.app'
                className='font-medium text-primary hover:underline'
              >
                support@musafirgo.app
              </a>{" "}
              from the address on the account, or open an issue at{" "}
              <a
                href='https://github.com/LokmanKhodziri/travel-planner/issues'
                target='_blank'
                rel='noreferrer'
                className='font-medium text-primary hover:underline'
              >
                github.com/LokmanKhodziri/travel-planner
              </a>
              . We will verify ownership and delete the account for you.
            </p>
          </section>

          <p className='border-t border-border pt-6 text-xs leading-5 text-muted-foreground'>
            For details about what is stored and why, read the{" "}
            <Link href='/privacy' className='font-medium text-primary hover:underline'>
              privacy policy
            </Link>
            .
          </p>
        </div>
      </div>
    </main>
  );
}
