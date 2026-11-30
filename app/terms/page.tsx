import PageHeader from "@/components/page-header";

export const metadata = {
  title: "Terms | Musafir-Go",
  description:
    "Terms of use for Musafir-Go, a Muslim-friendly travel planning project.",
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

export default function TermsPage() {
  return (
    <main className='page-shell py-10'>
      <div className='mx-auto max-w-3xl space-y-8'>
      <PageHeader
        eyebrow='Legal'
        title='Terms of use'
        description={`Last updated ${LAST_UPDATED}. Please read these terms before relying on Musafir-Go while travelling.`}
      />

      <div className='editorial-card space-y-8 p-6 sm:p-10'>
        <Section title='About the service'>
          <p>
            Musafir-Go is a travel planning project with itineraries, maps,
            prayer times, Halal and mosque discovery, budgets and sharing. It is
            not a booking platform, payment processor or emergency service.
          </p>
        </Section>

        <Section title='Accounts'>
          <p>
            You are responsible for the accuracy of your account details and for
            keeping your password secure. Do not share your login. You must be
            old enough to use the service lawfully in your location.
          </p>
        </Section>

        <Section title='Acceptable use'>
          <ul className='list-disc space-y-1.5 pl-5'>
            <li>Do not use the service to harass, spam or mislead other travellers.</li>
            <li>Do not submit false community reports or harmful content.</li>
            <li>Do not attempt to break authentication, rate limits or other users&apos; data.</li>
            <li>Do not upload content you do not have the right to use.</li>
          </ul>
        </Section>

        <Section title='Your content'>
          <p>
            You keep ownership of the trips, notes, photos and suggestions you
            add. You grant Musafir-Go permission to store and display that
            content so the service can work, including on view-only share links
            you create. Deleting your account removes your content as described
            in the privacy policy.
          </p>
        </Section>

        <Section title='Third-party data and accuracy'>
          <p>
            Maps, places, opening hours, photos, prayer times and Halal/mosque
            labels come from third parties and community signals. They may be
            incomplete, outdated or incorrect. Community labels are not official
            certification. Verify important details — especially prayer times,
            Halal status, opening hours, visas and travel advisories — with
            official sources.
          </p>
        </Section>

        <Section title='No emergency or navigation reliance'>
          <p>
            Do not rely on Musafir-Go for emergency navigation, medical
            decisions or safety-critical timing. Use official emergency services
            and local guidance.
          </p>
        </Section>

        <Section title='Availability and changes'>
          <p>
            The service is provided as-is and may change, pause or be unavailable.
            Free-tier providers, rate limits and maintenance can affect maps,
            prayer times, photo lookups and email delivery.
          </p>
        </Section>

        <Section title='Termination'>
          <p>
            You can delete your account at any time from Profile → Danger zone.
            We may suspend accounts that abuse the service, break these terms or
            put other users at risk.
          </p>
        </Section>

        <Section title='Disclaimers and liability'>
          <p>
            To the maximum extent permitted by law, Musafir-Go is provided
            without warranties. The project maintainer is not liable for losses
            arising from inaccurate third-party data, missed prayers or
            activities, travel disruption or reliance on the service.
          </p>
        </Section>

        <Section title='Changes and contact'>
          <p>
            We may update these terms as the app changes. Continued use after an
            update means you accept the revised terms. For questions, email{" "}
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
