import PageHeader from "@/components/page-header";

export const metadata = {
  title: "Privacy | Musafir-Go",
  description:
    "How Musafir-Go stores account, trip, expense and community data, and how to export or delete it.",
};

const LAST_UPDATED = "29 November 2026";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className='space-y-3'>
      <h2 className='font-display text-xl font-semibold text-foreground'>{title}</h2>
      <div className='space-y-3 text-sm leading-7 text-muted-foreground'>
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className='page-shell py-10'>
      <div className='mx-auto max-w-3xl space-y-8'>
      <PageHeader
        eyebrow='Legal'
        title='Privacy policy'
        description={`Last updated ${LAST_UPDATED}. This page explains what Musafir-Go stores, why, and how to get your data back or delete it.`}
      />

      <div className='editorial-card space-y-8 p-6 sm:p-10'>
        <Section title='What we collect'>
          <ul className='list-disc space-y-1.5 pl-5'>
            <li>Account details: name, email address, profile photo and password hash.</li>
            <li>
              Public profile: your username, display name, photo and home city.
              These are visible to other travelers, and your follower list is
              public. You can hide your profile from traveler search in Edit
              profile. Your email address and trips are never shown.
            </li>
            <li>Travel data: trips, dates, locations, activities, budgets and expenses.</li>
            <li>Preferences: home city, timezone, prayer calculation method and Asr madhab.</li>
            <li>Sharing data: view-only trip links and guest suggestions.</li>
            <li>
              Follower-shared plans: trips you choose to show, read-only, to
              people who follow you. Private trips stay private.
            </li>
            <li>
              Safety data: accounts you block and private reports you send,
              including the reason and optional details, reviewed by the
              maintainer.
            </li>
            <li>Community trust votes for mosques and Halal places.</li>
            <li>Security data needed to keep sessions working, such as refresh-session records.</li>
          </ul>
        </Section>

        <Section title='How we use it'>
          <p>
            We use this data to provide the planner, maps, prayer times, expense
            tracking, sharing, offline plans and community trust signals. Product
            analytics count page views and a few activation actions, such as
            creating a trip or opening the sample trip; they do not include trip
            titles, notes, feedback messages or other free text. We do not sell
            personal data or use it for advertising.
          </p>
        </Section>

        <Section title='Cookies and local storage'>
          <p>
            Sign-in uses short-lived, HttpOnly authentication cookies. The app
            also uses browser local storage for your theme choice, saved offline
            plan and the name you use when leaving guest suggestions. To make
            the app work with a poor signal, the browser may cache pages you
            visited and map tiles you chose to download. Signing out clears
            cached pages; downloaded map tiles stay on the device until you
            remove them from the trip&apos;s Map tab. We do not use advertising
            cookies. If you send beta feedback, we store the message, the page
            you were on and your account so the maintainer can follow up.
          </p>
        </Section>

        <Section title='Third-party services'>
          <p>Depending on the features you use, data may be sent to:</p>
          <ul className='list-disc space-y-1.5 pl-5'>
            <li>Neon/PostgreSQL for database hosting.</li>
            <li>Geoapify and OpenStreetMap for maps, places, geocoding and place photos.</li>
            <li>Aladhan for prayer times and Hijri dates.</li>
            <li>Wikipedia/Wikimedia for destination photo lookups.</li>
            <li>Neon Object Storage for user-uploaded images.</li>
            <li>Resend for verification and password-reset emails.</li>
            <li>Google and Facebook when you choose social sign-in.</li>
            <li>Sentry for error monitoring, and Vercel Analytics for aggregate product analytics.</li>
            <li>Hosting providers for operating and improving the service.</li>
            <li>Vercel Analytics for pageviews and PostHog for product events. PostHog autocapture and session recording are disabled.</li>
          </ul>
          <p>
            These providers have their own privacy policies. Only the data needed
            for the specific feature is sent.
          </p>
        </Section>

        <Section title='Retention, export and deletion'>
          <p>
            Trip and account data stays until you delete it. You can download a
            machine-readable copy from Profile → Your data, including your
            trips, follows, comments, notifications and safety records, and
            permanently delete your account from Profile → Danger zone.
            Deleting an account cascades trips, expenses, suggestions, share
            links, comments, follows, blocks and community votes.
          </p>
          <p>
            Some backup or security logs may persist for a short period after
            deletion before rotating out.
          </p>
        </Section>

        <Section title='Security'>
          <p>
            Passwords are hashed, authentication tokens are stored in HttpOnly
            cookies, and password changes/resets invalidate existing access
            tokens. No system is perfectly secure, so use a unique password.
          </p>
        </Section>

        <Section title='Children'>
          <p>
            Musafir-Go is not directed at children under 13. If you believe a
            child has created an account, delete it from the account settings or
            contact the project maintainer.
          </p>
        </Section>

        <Section title='Changes and contact'>
          <p>
            We may update this policy as the app changes. Material changes will
            be reflected by the date above. For privacy requests, use the export
            and deletion tools in your profile or email{" "}
            <a
              href='mailto:support@musafirgo.app'
              className='font-medium text-primary hover:underline'
            >
              support@musafirgo.app
            </a>
            .
          </p>
        </Section>
      </div>
      </div>
    </main>
  );
}
