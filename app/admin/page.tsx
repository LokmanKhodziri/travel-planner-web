import { fetchApiServer, getSession } from "@/lib/auth";
import { formatDateOnly } from "@/lib/trip-dates";
import AdminReportActions from "@/components/admin-report-actions";
import Link from "next/link";

interface AdminSummary {
  users: number;
  trips: number;
  locations: number;
  activities: number;
  activeSessions: number;
  openReports: number;
}

interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: "USER" | "ADMIN";
  createdAt: string;
  _count: {
    trip: number;
    sessions: number;
  };
}

interface AdminTrip {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  createAt: string;
  user: {
    email: string;
    name: string | null;
  };
  _count: {
    locations: number;
    activities: number;
  };
}

interface AdminLocation {
  id: string;
  locationTitle: string;
  latitude: number;
  longitude: number;
  order: number;
  createAt: string;
  trip: {
    id: string;
    title: string;
    user: {
      email: string;
      name: string | null;
    };
  };
}

interface AdminPlace {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  rating?: number;
  openNow?: boolean;
}

interface AdminPlaceRow {
  source: {
    id: string;
    title: string;
    latitude: number;
    longitude: number;
    tripTitle: string;
    userEmail: string;
    userName: string | null;
  };
  places: AdminPlace[];
  error: string | null;
}

interface AdminPlacesResponse {
  source: string;
  note: string;
  rows: AdminPlaceRow[];
}

interface AdminFeedback {
  id: string;
  message: string;
  page: string | null;
  status: "OPEN" | "RESOLVED";
  createAt: string;
  user: {
    email: string;
    name: string | null;
  };
}

interface AdminReport {
  id: string;
  reason: "SPAM" | "HARASSMENT" | "IMPERSONATION" | "OTHER";
  details: string | null;
  status: "OPEN" | "RESOLVED";
  createdAt: string;
  resolvedAt: string | null;
  reporter: {
    id: string;
    email: string;
    name: string | null;
    username: string | null;
  };
  reported: {
    id: string;
    email: string;
    name: string | null;
    username: string | null;
  };
}

interface AdminSettings {
  sessionTimeoutMinutes: number;
  accessTokenMinutes: number;
  refreshTokenDays: number;
  adminEmails: string[];
  rateLimits?: {
    placesLookupPerMinute: number;
    placesSearchPerMinute: number;
  };
  apiUrl: string;
  frontendUrl: string;
  oauth: {
    googleConfigured: boolean;
    facebookConfigured: boolean;
  };
  integrations: {
    googleMapsConfigured: boolean;
    googlePlacesConfigured: boolean;
    geoapifyConfigured?: boolean;
    placesProvider?: "geoapify" | "google";
    aladhanBase: string;
  };
}

const adminNav = [
  { href: "#overview", label: "Overview" },
  { href: "#users", label: "Users" },
  { href: "#trips", label: "Trips" },
  { href: "#locations", label: "Locations" },
  { href: "#prayer-facilities", label: "Prayer facilities" },
  { href: "#halal-restaurants", label: "Halal restaurants" },
  { href: "#feedback", label: "Feedback" },
  { href: "#reports", label: "Reports" },
  { href: "#settings", label: "System settings" },
];

const reportReasonLabels: Record<AdminReport["reason"], string> = {
  SPAM: "Spam or fake account",
  HARASSMENT: "Harassment or abuse",
  IMPERSONATION: "Impersonation",
  OTHER: "Something else",
};

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className='rounded-2xl border border-border bg-background/60 p-5'>
      <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground'>
        {label}
      </p>
      <p className='mt-2 font-display text-3xl font-semibold tabular-nums text-foreground'>
        {value}
      </p>
    </div>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className='editorial-card scroll-mt-24 p-6'>
      <div className='mb-5'>
        <h2 className='font-display text-2xl font-semibold tracking-tight text-foreground'>
          {title}
        </h2>
        {description && (
          <p className='mt-1 text-sm text-muted-foreground'>{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function StatusBadge({ enabled }: { enabled: boolean }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        enabled
          ? "bg-primary/10 text-primary"
          : "bg-saffron-soft text-amber-800"
      }`}
    >
      {enabled ? "Configured" : "Needs setup"}
    </span>
  );
}

function PlacesSection({ data }: { data: AdminPlacesResponse }) {
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{data.note}</p>
      {data.rows.length === 0 ? (
        <p className="text-sm text-gray-500">No saved trip locations yet.</p>
      ) : (
        data.rows.map((row) => (
          <div key={row.source.id} className="rounded-lg border border-gray-100 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium text-gray-900">{row.source.title}</p>
                <p className="text-sm text-gray-500">
                  {row.source.tripTitle} · {row.source.userName ?? row.source.userEmail}
                </p>
              </div>
              <Link
                href={`https://www.google.com/maps/search/?api=1&query=${row.source.latitude},${row.source.longitude}`}
                target="_blank"
                className="text-sm text-blue-600 hover:underline"
              >
                Open source location
              </Link>
            </div>

            {row.error ? (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{row.error}</p>
            ) : row.places.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No nearby results found.</p>
            ) : (
              <ul className="mt-4 grid gap-3 md:grid-cols-2">
                {row.places.map((place) => (
                  <li key={place.id} className="rounded-lg bg-gray-50 p-3">
                    <p className="font-medium text-gray-900">{place.name}</p>
                    <p className="text-sm text-gray-500">{place.address || "No address available"}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
                      {place.rating != null && <span>Rating {place.rating.toFixed(1)}</span>}
                      {place.openNow != null && <span>{place.openNow ? "Open now" : "Closed now"}</span>}
                      <Link
                        href={`https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`}
                        target="_blank"
                        className="text-blue-600 hover:underline"
                      >
                        Maps
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))
      )}
    </div>
  );
}

interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

function pageParam(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
}

function asParams(
  input: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(input)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first) params[key] = first;
  }
  return params;
}

function Pager({
  section,
  page,
  totalPages,
  total,
  params,
}: {
  section: string;
  page: number;
  totalPages: number;
  total: number;
  params: Record<string, string>;
}) {
  const hrefFor = (nextPage: number) => {
    const next = new URLSearchParams(params);
    if (nextPage <= 1) next.delete(`${section}Page`);
    else next.set(`${section}Page`, String(nextPage));
    const query = next.toString();
    return `/admin${query ? `?${query}` : ""}#${section}`;
  };

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-sm">
      <span className="text-gray-500">
        {total} total{totalPages > 1 ? ` · page ${page} of ${totalPages}` : ""}
      </span>
      {totalPages > 1 && (
        <div className="flex items-center gap-3">
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} className="text-blue-600 hover:underline">
              ← Previous
            </Link>
          ) : (
            <span className="text-muted-foreground">← Previous</span>
          )}
          {page < totalPages ? (
            <Link href={hrefFor(page + 1)} className="text-blue-600 hover:underline">
              Next →
            </Link>
          ) : (
            <span className="text-muted-foreground">Next →</span>
          )}
        </div>
      )}
    </div>
  );
}

const ADMIN_PAGE_SIZE = 10;

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();

  if (!session) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Sign in required</h1>
        <p className="mt-2 text-gray-600">Please sign in before opening the admin dashboard.</p>
        <Link href="/login" className="mt-6 inline-block rounded-lg bg-blue-600 px-4 py-2 text-white">
          Go to login
        </Link>
      </div>
    );
  }

  if (session.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Admin access required</h1>
        <p className="mt-2 text-gray-600">Your account does not have permission to view this page.</p>
        <Link href="/dashboard" className="mt-6 inline-block rounded-lg bg-gray-900 px-4 py-2 text-white">
          Back to trips
        </Link>
      </div>
    );
  }

  const rawParams = await searchParams;
  const params = asParams(rawParams);
  const usersPage = pageParam(rawParams.usersPage);
  const tripsPage = pageParam(rawParams.tripsPage);
  const locationsPage = pageParam(rawParams.locationsPage);
  const reportsPage = pageParam(rawParams.reportsPage);

  const [summary, users, trips, locations, prayerFacilities, halalRestaurants, feedback, reports, settings] = await Promise.all([
    fetchApiServer<AdminSummary>("/api/admin/summary"),
    fetchApiServer<Paginated<AdminUser>>(
      `/api/admin/users?page=${usersPage}&limit=${ADMIN_PAGE_SIZE}`,
    ),
    fetchApiServer<Paginated<AdminTrip>>(
      `/api/admin/trips?page=${tripsPage}&limit=${ADMIN_PAGE_SIZE}`,
    ),
    fetchApiServer<Paginated<AdminLocation>>(
      `/api/admin/locations?page=${locationsPage}&limit=${ADMIN_PAGE_SIZE}`,
    ),
    fetchApiServer<AdminPlacesResponse>("/api/admin/prayer-facilities"),
    fetchApiServer<AdminPlacesResponse>("/api/admin/halal-restaurants"),
    fetchApiServer<Paginated<AdminFeedback>>(
      "/api/admin/feedback?page=1&limit=20",
    ),
    fetchApiServer<Paginated<AdminReport>>(
      `/api/admin/reports?page=${reportsPage}&limit=${ADMIN_PAGE_SIZE}`,
    ),
    fetchApiServer<AdminSettings>("/api/admin/settings"),
  ]);

  return (
    <main className='page-shell py-10'>
      <div className='mb-8'>
        <div className='mb-2 flex items-center gap-2'>
          <span className='h-px w-6 bg-saffron' />
          <span className='eyebrow'>Admin</span>
        </div>
        <h1 className='font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
          Musafir-Go dashboard
        </h1>
        <p className='mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base'>
          Monitor users, trips, locations, sessions and itinerary activity across
          the platform.
        </p>
      </div>

      <div className="grid min-w-0 gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-6 lg:h-fit">
          <div className='editorial-card p-4'>
            <p className='mb-3 font-display text-base font-semibold text-foreground'>
              Admin dashboard
            </p>
            <nav className='space-y-1'>
              {adminNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className='block rounded-lg border-l-2 border-transparent px-3 py-2 text-sm text-muted-foreground transition hover:border-saffron hover:bg-secondary hover:text-foreground'
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </aside>

        <div className="min-w-0 max-w-full space-y-8">
          <Section id="overview" title="Overview" description="High-level platform statistics.">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
              <StatCard label="Users" value={summary.users} />
              <StatCard label="Trips" value={summary.trips} />
              <StatCard label="Locations" value={summary.locations} />
              <StatCard label="Activities" value={summary.activities} />
              <StatCard label="Active Sessions" value={summary.activeSessions} />
              <StatCard label="Open Reports" value={summary.openReports} />
            </div>
          </Section>

          <Section id="users" title="Users" description="Recent registered users and their platform activity.">
            <div className="space-y-4">
              {users.items.map((user) => (
                <div key={user.id} className="rounded-lg border border-gray-100 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-gray-900">{user.name ?? "Unnamed user"}</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                      {user.role}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-gray-500">
                    {user._count.trip} trips · {user._count.sessions} sessions · Joined{" "}
                    {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
            <Pager
              section="users"
              page={users.page}
              totalPages={users.totalPages}
              total={users.total}
              params={params}
            />
          </Section>

          <Section id="trips" title="Trips" description="Recent trips created by users.">
            <div className="space-y-4">
              {trips.items.map((trip) => (
                <div key={trip.id} className="rounded-lg border border-gray-100 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-gray-900">{trip.title}</p>
                      <p className="text-sm text-gray-500">
                        {trip.user.name ?? trip.user.email} ·{" "}
                        {formatDateOnly(
                          trip.startDate,
                          { day: "numeric", month: "short", year: "numeric" },
                          "en-GB",
                        )}{" "}
                        -{" "}
                        {formatDateOnly(
                          trip.endDate,
                          { day: "numeric", month: "short", year: "numeric" },
                          "en-GB",
                        )}
                      </p>
                    </div>
                    <Link href={`/trips/${trip.id}`} className="text-sm text-blue-600 hover:underline">
                      View
                    </Link>
                  </div>
                  <p className="mt-2 text-sm text-gray-500">
                    {trip._count.locations} locations · {trip._count.activities} activities
                  </p>
                </div>
              ))}
            </div>
            <Pager
              section="trips"
              page={trips.page}
              totalPages={trips.totalPages}
              total={trips.total}
              params={params}
            />
          </Section>

          <Section id="locations" title="Locations" description="Latest saved destination locations across all trips.">
            <div
              className="max-w-full overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              tabIndex={0}
              role="region"
              aria-label="Locations table"
            >
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-gray-100 text-gray-500">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Location</th>
                    <th className="py-3 pr-4 font-medium">Trip</th>
                    <th className="py-3 pr-4 font-medium">User</th>
                    <th className="py-3 pr-4 font-medium">Coordinates</th>
                    <th className="py-3 pr-4 font-medium">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {locations.items.map((location) => (
                    <tr key={location.id}>
                      <td className="py-3 pr-4 font-medium text-gray-900">{location.locationTitle}</td>
                      <td className="py-3 pr-4 text-gray-600">{location.trip.title}</td>
                      <td className="py-3 pr-4 text-gray-600">
                        {location.trip.user.name ?? location.trip.user.email}
                      </td>
                      <td className="py-3 pr-4 text-gray-500">
                        {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                      </td>
                      <td className="py-3 pr-4 text-gray-500">
                        {new Date(location.createAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {locations.items.length === 0 && <p className="py-4 text-sm text-gray-500">No locations saved yet.</p>}
            </div>
            <Pager
              section="locations"
              page={locations.page}
              totalPages={locations.totalPages}
              total={locations.total}
              params={params}
            />
          </Section>

          <Section
            id="prayer-facilities"
            title="Prayer facilities"
            description="Live Google Places mosque discovery around recent trip locations."
          >
            <PlacesSection data={prayerFacilities} />
          </Section>

          <Section
            id="halal-restaurants"
            title="Halal restaurants"
            description="Live Google Places Halal restaurant discovery around recent trip locations."
          >
            <PlacesSection data={halalRestaurants} />
          </Section>

          <Section
            id="reports"
            title="Traveler reports"
            description="Private safety reports submitted from public traveler profiles."
          >
            {reports.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No traveler reports. Reports will appear here for review.
              </p>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  {reports.total} report{reports.total === 1 ? "" : "s"} · open
                  reports first
                </p>
                {reports.items.map((report) => (
                  <div
                    key={report.id}
                    className={`rounded-xl border p-4 ${
                      report.status === "OPEN"
                        ? "border-amber-200 bg-amber-50/40"
                        : "border-border"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display text-base font-semibold text-foreground">
                          {reportReasonLabels[report.reason]}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground/80">
                            {report.reporter.name ??
                              report.reporter.username ??
                              report.reporter.email}
                          </span>{" "}
                          reported{" "}
                          <span className="font-medium text-foreground/80">
                            {report.reported.name ??
                              report.reported.username ??
                              report.reported.email}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                            report.status === "OPEN"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-secondary text-muted-foreground"
                          }`}
                        >
                          {report.status}
                        </span>
                        <AdminReportActions
                          reportId={report.id}
                          status={report.status}
                        />
                      </div>
                    </div>

                    {report.details && (
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-foreground/90">
                        {report.details}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-muted-foreground">
                      Reported{" "}
                      {new Date(report.createdAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                      {report.resolvedAt && (
                        <>
                          {" "}
                          · resolved{" "}
                          {new Date(report.resolvedAt).toLocaleDateString(
                            "en-GB",
                          )}
                        </>
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}
            <Pager
              section="reports"
              page={reports.page}
              totalPages={reports.totalPages}
              total={reports.total}
              params={params}
            />
          </Section>

          <Section
            id="feedback"
            title="Beta feedback"
            description="Notes sent from the in-app feedback dialog."
          >
            {feedback.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No feedback yet. Notes will appear here as testers send them.
              </p>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  {feedback.total} note{feedback.total === 1 ? "" : "s"} · latest
                  first
                </p>
                {feedback.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-base font-semibold text-foreground">
                          {item.user.name ?? item.user.email}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.user.email}
                        </p>
                      </div>
                      <span className="rounded-full bg-secondary px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {new Date(item.createAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-foreground/90">
                      {item.message}
                    </p>
                    {item.page && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Page: {item.page}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section id="settings" title="System settings" description="Read-only runtime and integration settings.">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">API URL</p>
                <p className="mt-1 break-all font-medium text-gray-900">{settings.apiUrl}</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">Frontend URL</p>
                <p className="mt-1 break-all font-medium text-gray-900">{settings.frontendUrl}</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">Access token</p>
                <p className="mt-1 font-medium text-gray-900">
                  {settings.accessTokenMinutes ?? settings.sessionTimeoutMinutes} minutes
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">Refresh token</p>
                <p className="mt-1 font-medium text-gray-900">
                  {settings.refreshTokenDays ?? 7} days
                </p>
              </div>
              {settings.rateLimits ? (
                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">Places rate limits</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {settings.rateLimits.placesLookupPerMinute}/min nearby ·{" "}
                    {settings.rateLimits.placesSearchPerMinute}/min search
                  </p>
                </div>
              ) : null}
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">Admin emails</p>
                <p className="mt-1 break-all font-medium text-gray-900">{settings.adminEmails.join(", ")}</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-500">Google OAuth</p>
                  <StatusBadge enabled={settings.oauth.googleConfigured} />
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-500">Facebook OAuth</p>
                  <StatusBadge enabled={settings.oauth.facebookConfigured} />
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-500">Places provider</p>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium capitalize text-gray-700 ring-1 ring-gray-200">
                    {settings.integrations.placesProvider ?? "google"}
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-500">Geoapify</p>
                  <StatusBadge
                    enabled={Boolean(settings.integrations.geoapifyConfigured)}
                  />
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-500">Google Maps / Places</p>
                  <StatusBadge
                    enabled={
                      settings.integrations.googleMapsConfigured &&
                      settings.integrations.googlePlacesConfigured
                    }
                  />
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">Aladhan API</p>
                <p className="mt-1 break-all font-medium text-gray-900">{settings.integrations.aladhanBase}</p>
              </div>
            </div>
          </Section>
        </div>
      </div>
    </main>
  );
}
