import type {
  ApiTrip,
  ApiLocation,
  ApiActivity,
  TransformedLocation,
  ApiUser,
  PrayerTimings,
  NearbyPlace,
  PlaceSuggestion,
  PlacePhotoResult,
  ActivityRecommendationsResponse,
  ActivityTravelTimesResponse,
  OptimizedDayResponse,
  NearbyRouteResponse,
  ExchangeRate,
  ApiExpense,
  ApiTripBudget,
  ExpenseCategory,
  GuestSuggestion,
  PlaceTrustSummary,
  TravelMode,
  ApiTripMember,
  ApiJob,
  ApiTripShell,
  ApiPaginated,
  ApiTripPhoto,
  BookingPreviewItem,
  TripDateOption,
  ApiPublicUser,
  ApiUserProfile,
  ApiNotificationsResponse,
  ApiBlockedUser,
  ApiSuggestedUser,
  ApiTripComment,
  ApiTripEvent,
  ReportReason,
  TripVisibility,
  ApiFollowerTripsResponse,
  ApiFeedTrip,
  SharedTrip,
  AiStatus,
  AiTripClarify,
  AiTripDraft,
  AiItineraryValidation,
  AiDraftBudget,
  AiDraftExpense,
  AiBudgetPlan,
  AiBudgetTier,
  BudgetTier,
  AiBillScanResult,
  HalalLabelScanResult,
  HalalProductSearchResponse,
  AiItineraryRevision,
  AiRevisionOperation,
} from "@/types/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

let refreshInFlight: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  // The refresh token is an HttpOnly cookie; the browser sends it with
  // credentials: "include" and JavaScript never sees it.
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: "{}",
  });
  if (!res.ok) return false;

  const data = (await res.json()) as { token?: string; refreshToken?: string };
  return Boolean(data.token && data.refreshToken);
}

function queueRefresh(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = refreshAccessToken().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function requestApi(path: string, options: RequestInit = {}): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    credentials: "include",
  });
}

export async function fetchApi<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let res = await requestApi(path, options);

  if (res.status === 401 && path !== "/auth/refresh") {
    const refreshed = await queueRefresh();
    if (refreshed) {
      res = await requestApi(path, options);
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new ApiError(
      (err as { error?: string }).error ?? "Request failed",
      res.status,
      err,
    );
  }
  return res.json() as Promise<T>;
}

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export const api = {
  getMe: () => fetchApi<ApiUser>("/api/auth/me"),
  searchUsers: (query: string) =>
    fetchApi<ApiPublicUser[]>(
      `/api/users/search?q=${encodeURIComponent(query)}`,
    ),
  getUserProfile: (username: string) =>
    fetchApi<ApiUserProfile>(`/api/users/${encodeURIComponent(username)}`),
  getUserFollowers: (username: string) =>
    fetchApi<ApiPublicUser[]>(
      `/api/users/${encodeURIComponent(username)}/followers`,
    ),
  getUserFollowing: (username: string) =>
    fetchApi<ApiPublicUser[]>(
      `/api/users/${encodeURIComponent(username)}/following`,
    ),
  followUser: (username: string) =>
    fetchApi<{ following: boolean; followers: number }>(
      `/api/users/${encodeURIComponent(username)}/follow`,
      { method: "POST" },
    ),
  removeFollower: (username: string) =>
    fetchApi<{ removed: boolean; followers: number }>(
      `/api/users/followers/${encodeURIComponent(username)}`,
      { method: "DELETE" },
    ),
  unfollowUser: (username: string) =>
    fetchApi<{ following: boolean; followers: number }>(
      `/api/users/${encodeURIComponent(username)}/follow`,
      { method: "DELETE" },
    ),
  getNotifications: () =>
    fetchApi<ApiNotificationsResponse>("/api/notifications"),
  getUnreadNotificationCount: () =>
    fetchApi<{ unreadCount: number }>("/api/notifications/unread-count"),
  markNotificationsRead: (ids?: string[]) =>
    fetchApi<{ unreadCount: number }>("/api/notifications/read", {
      method: "POST",
      body: JSON.stringify(ids?.length ? { ids } : {}),
    }),
  getBlockedUsers: () =>
    fetchApi<ApiBlockedUser[]>("/api/users/blocks"),
  getUserSuggestions: () =>
    fetchApi<ApiSuggestedUser[]>("/api/users/suggestions"),
  blockUser: (username: string) =>
    fetchApi<{ blocked: boolean }>(
      `/api/users/${encodeURIComponent(username)}/block`,
      { method: "POST" },
    ),
  unblockUser: (username: string) =>
    fetchApi<{ blocked: boolean }>(
      `/api/users/${encodeURIComponent(username)}/block`,
      { method: "DELETE" },
    ),
  reportUser: (
    username: string,
    body: { reason: ReportReason; details?: string | null },
  ) =>
    fetchApi<{ reported: boolean }>(
      `/api/users/${encodeURIComponent(username)}/report`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  updateAdminReport: (id: string, status: "OPEN" | "RESOLVED") =>
    fetchApi<{ id: string; status: "OPEN" | "RESOLVED" }>(
      `/api/admin/reports/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify({ status }) },
    ),
  uploadImage: async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch(`${API_URL}/api/uploads/image`, {
      method: "POST",
      credentials: "include",
      body: form,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new Error(
        (error as { error?: string } | null)?.error ?? "Image upload failed",
      );
    }
    return (await response.json()) as {
      url: string;
      key: string;
      size: number;
      contentType: string;
    };
  },
  importCalendar: async (tripId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch(
      `${API_URL}/api/trips/${tripId}/import/calendar`,
      {
        method: "POST",
        credentials: "include",
        body: form,
      },
    );
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new Error(
        (error as { error?: string } | null)?.error ?? "Calendar import failed",
      );
    }
    return (await response.json()) as {
      imported: number;
      skipped: number;
    };
  },
  previewBookingImport: (
    tripId: string,
    text: string,
    timezoneOffsetMinutes: number,
  ) =>
    fetchApi<{ items: BookingPreviewItem[]; skippedOutside: number }>(
      `/api/trips/${tripId}/import/booking`,
      {
        method: "POST",
        body: JSON.stringify({
          text,
          preview: true,
          timezoneOffsetMinutes,
        }),
      },
    ),
  importBooking: (
    tripId: string,
    text: string,
    selected: number[],
    timezoneOffsetMinutes: number,
  ) =>
    fetchApi<{ imported: number; skipped: number }>(
      `/api/trips/${tripId}/import/booking`,
      {
        method: "POST",
        body: JSON.stringify({
          text,
          selected,
          timezoneOffsetMinutes,
        }),
      },
    ),
  createDateOption: (
    tripId: string,
    body: {
      label: string;
      startDate: string;
      endDate: string;
      targetFare?: number | null;
      currency?: string | null;
      airline?: string | null;
      note?: string | null;
    },
  ) =>
    fetchApi<TripDateOption>(`/api/trips/${tripId}/date-options`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteDateOption: (tripId: string, optionId: string) =>
    fetchApi<{ removed: boolean }>(
      `/api/trips/${tripId}/date-options/${optionId}`,
      { method: "DELETE" },
    ),
  setTripDates: (
    tripId: string,
    body: { startDate: string; endDate: string },
  ) =>
    fetchApi<{ trip: ApiTrip; shiftedSeconds: number }>(
      `/api/trips/${tripId}/set-dates`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),
  exportAccountData: () =>
    fetchApi<Record<string, unknown>>("/api/auth/me/export"),
  updateProfile: (body: {
    name?: string;
    username?: string;
    homeCity?: string | null;
    timezone?: string | null;
    preferredCurrency?: string | null;
    autoConvertCurrency?: boolean;
    notifyFollows?: boolean;
    notifyTripShares?: boolean;
    notifyTripInvites?: boolean;
    notifyTripComments?: boolean;
    discoverable?: boolean;
    prayerMethod?: number;
    asrSchool?: number;
    highLatitudeRule?: number | null;
    image?: string | null;
  }) =>
    fetchApi<ApiUser>("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    fetchApi<{ success: boolean; sessionsRevoked?: boolean }>(
      "/api/auth/me/password",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),
  resendVerification: () =>
    fetchApi<{
      sent?: boolean;
      alreadyVerified?: boolean;
      deliveryConfigured?: boolean;
      devVerificationUrl?: string;
    }>("/auth/resend-verification", { method: "POST" }),
  verifyEmail: (token: string) =>
    fetchApi<{ verified: boolean; email: string }>("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    }),
  forgotPassword: (email: string) =>
    fetchApi<{
      ok: boolean;
      deliveryConfigured?: boolean;
      devResetUrl?: string;
    }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, password: string) =>
    fetchApi<{ ok: boolean }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    }),
  deleteAccount: (body: { password?: string; confirm: string }) =>
    fetchApi<{ success: boolean }>("/api/auth/me", {
      method: "DELETE",
      body: JSON.stringify(body),
    }),
  getTrips: () => fetchApi<ApiTrip[]>("/api/trips"),
  getTrip: (id: string) =>
    fetchApi<ApiTrip & { locations: ApiLocation[]; activities: ApiActivity[] }>(
      `/api/trips/${id}`,
    ),
  getTripShell: (id: string) =>
    fetchApi<ApiTripShell>(`/api/trips/${id}/shell`),
  duplicateTrip: (
    id: string,
    body?: { title?: string; startDate?: string; endDate?: string },
  ) =>
    fetchApi<ApiTrip>(`/api/trips/${id}/duplicate`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),
  getTripCalendarUrl: (id: string) =>
    `${API_URL}/api/trips/${id}/calendar.ics`,
  getTripPhotos: (tripId: string, page = 1, limit = 24) =>
    fetchApi<ApiPaginated<ApiTripPhoto>>(
      `/api/trips/${tripId}/photos?page=${page}&limit=${limit}`,
    ),
  addTripPhoto: (
    tripId: string,
    body: { url: string; key?: string; caption?: string },
  ) =>
    fetchApi<ApiTripPhoto>(`/api/trips/${tripId}/photos`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateTripPhoto: (tripId: string, photoId: string, caption: string | null) =>
    fetchApi<ApiTripPhoto>(
      `/api/trips/${tripId}/photos/${encodeURIComponent(photoId)}`,
      { method: "PATCH", body: JSON.stringify({ caption }) },
    ),
  deleteTripPhoto: (tripId: string, photoId: string) =>
    fetchApi<{ success: boolean }>(
      `/api/trips/${tripId}/photos/${encodeURIComponent(photoId)}`,
      { method: "DELETE" },
    ),
  getOAuthProviders: async () => {
    const response = await fetch(`${API_URL}/auth/providers`, {
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error("Could not load sign-in providers");
    }
    return (await response.json()) as {
      google: boolean;
      facebook: boolean;
    };
  },
  sendFeedback: (body: { message: string; page?: string }) =>
    fetchApi<{ id: string; createdAt: string }>("/api/feedback", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  createDemoTrip: () =>
    fetchApi<ApiTrip>("/api/trips/demo", {
      method: "POST",
      body: "{}",
    }),
  createTrip: (body: {
    title: string;
    description: string;
    startDate?: string;
    endDate?: string;
    isDraft?: boolean;
    draftDays?: number;
    imageUrl?: string;
    imageCredit?: string | null;
    imageCreditUrl?: string | null;
    localCurrency?: string | null;
  }) =>
    fetchApi<ApiTrip>("/api/trips", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateTrip: (
    id: string,
    body: {
      title?: string;
      description?: string;
      startDate?: string;
      endDate?: string;
      imageUrl?: string | null;
      imageCredit?: string | null;
      imageCreditUrl?: string | null;
      localCurrency?: string | null;
    },
  ) =>
    fetchApi<ApiTrip>(`/api/trips/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  getTripShare: (id: string) =>
    fetchApi<{ enabled: boolean; token: string | null }>(
      `/api/trips/${id}/share`,
    ),
  getTripMembers: (id: string) =>
    fetchApi<ApiTripMember[]>(`/api/trips/${id}/members`),
  addTripMember: (
    id: string,
    body: {
      role: "EDITOR" | "VIEWER";
      email?: string;
      username?: string;
    },
  ) =>
    fetchApi<ApiTripMember>(`/api/trips/${id}/members`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateTripMember: (
    id: string,
    memberId: string,
    role: "EDITOR" | "VIEWER",
  ) =>
    fetchApi<ApiTripMember>(
      `/api/trips/${id}/members/${encodeURIComponent(memberId)}`,
      { method: "PATCH", body: JSON.stringify({ role }) },
    ),
  removeTripMember: (id: string, memberId: string) =>
    fetchApi<{ success: boolean }>(
      `/api/trips/${id}/members/${encodeURIComponent(memberId)}`,
      { method: "DELETE" },
    ),
  enableTripShare: (id: string) =>
    fetchApi<{ enabled: true; token: string }>(`/api/trips/${id}/share`, {
      method: "POST",
    }),
  disableTripShare: (id: string) =>
    fetchApi<{ enabled: false; token: null }>(`/api/trips/${id}/share`, {
      method: "DELETE",
    }),
  setTripVisibility: (id: string, visibility: TripVisibility) =>
    fetchApi<{ id: string; visibility: TripVisibility }>(
      `/api/trips/${id}/visibility`,
      { method: "PATCH", body: JSON.stringify({ visibility }) },
    ),
  getFollowerTrips: (username: string) =>
    fetchApi<ApiFollowerTripsResponse>(
      `/api/users/${encodeURIComponent(username)}/trips`,
    ),
  getFollowerTrip: (username: string, tripId: string) =>
    fetchApi<SharedTrip>(
      `/api/users/${encodeURIComponent(username)}/trips/${encodeURIComponent(tripId)}`,
    ),
  copyFollowerTrip: (username: string, tripId: string) =>
    fetchApi<ApiTrip>(
      `/api/users/${encodeURIComponent(username)}/trips/${encodeURIComponent(tripId)}/copy`,
      { method: "POST" },
    ),
  getFollowerTripComments: (username: string, tripId: string) =>
    fetchApi<ApiTripComment[]>(
      `/api/users/${encodeURIComponent(username)}/trips/${encodeURIComponent(tripId)}/comments`,
    ),
  createFollowerTripComment: (
    username: string,
    tripId: string,
    body: string,
    parentId?: string,
  ) =>
    fetchApi<ApiTripComment>(
      `/api/users/${encodeURIComponent(username)}/trips/${encodeURIComponent(tripId)}/comments`,
      {
        method: "POST",
        body: JSON.stringify({ body, ...(parentId ? { parentId } : {}) }),
      },
    ),
  updateFollowerTripComment: (
    username: string,
    tripId: string,
    commentId: string,
    body: string,
  ) =>
    fetchApi<ApiTripComment>(
      `/api/users/${encodeURIComponent(username)}/trips/${encodeURIComponent(tripId)}/comments/${encodeURIComponent(commentId)}`,
      { method: "PATCH", body: JSON.stringify({ body }) },
    ),
  deleteFollowerTripComment: (
    username: string,
    tripId: string,
    commentId: string,
  ) =>
    fetchApi<{ success: boolean }>(
      `/api/users/${encodeURIComponent(username)}/trips/${encodeURIComponent(tripId)}/comments/${encodeURIComponent(commentId)}`,
      { method: "DELETE" },
    ),
  getTripComments: (tripId: string) =>
    fetchApi<ApiTripComment[]>(
      `/api/trips/${encodeURIComponent(tripId)}/comments`,
    ),
  getTripActivity: (tripId: string) =>
    fetchApi<ApiTripEvent[]>(
      `/api/trips/${encodeURIComponent(tripId)}/activity`,
    ),
  createTripComment: (tripId: string, body: string, parentId?: string) =>
    fetchApi<ApiTripComment>(
      `/api/trips/${encodeURIComponent(tripId)}/comments`,
      {
        method: "POST",
        body: JSON.stringify({ body, ...(parentId ? { parentId } : {}) }),
      },
    ),
  updateTripComment: (tripId: string, commentId: string, body: string) =>
    fetchApi<ApiTripComment>(
      `/api/trips/${encodeURIComponent(tripId)}/comments/${encodeURIComponent(commentId)}`,
      { method: "PATCH", body: JSON.stringify({ body }) },
    ),
  deleteTripComment: (tripId: string, commentId: string) =>
    fetchApi<{ success: boolean }>(
      `/api/trips/${encodeURIComponent(tripId)}/comments/${encodeURIComponent(commentId)}`,
      { method: "DELETE" },
    ),
  getFollowingFeed: () => fetchApi<ApiFeedTrip[]>("/api/feed/following"),
  getAiStatus: () => fetchApi<AiStatus>("/api/ai/status"),
  clarifyAiTrip: (body: {
    prompt: string;
    context?: string;
    startDate?: string | null;
    endDate?: string | null;
  }) =>
    fetchApi<{ clarify: AiTripClarify }>("/api/ai/trip-clarify", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  generateAiTripDraft: (body: {
    prompt: string;
    context?: string;
    destination?: string;
    variant?: number;
    answers?: { id: string; answer: string }[];
    startDate?: string | null;
    endDate?: string | null;
    travelers?: number;
    interests?: string[];
  }) =>
    fetchApi<{ draft: AiTripDraft; validation: AiItineraryValidation }>(
      "/api/ai/trip-draft",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),
  getBudgetTiers: () =>
    fetchApi<{ tiers: AiBudgetTier[] }>("/api/ai/budget-tiers"),
  estimateAiDraftBudget: (
    draft: AiTripDraft,
    body?: {
      totalBudget?: number;
      budgetPeriod?: "trip" | "day";
      style?: BudgetTier;
      travelers?: number;
      notes?: string;
    },
  ) =>
    fetchApi<{ plan: AiBudgetPlan }>("/api/ai/trip-draft/budget", {
      method: "POST",
      body: JSON.stringify({ draft, ...body }),
    }),
  applyAiTripDraft: (
    draft: AiTripDraft,
    prompt?: string,
    context?: string,
    answers?: { id: string; answer: string }[],
  ) =>
    fetchApi<{ id: string; title: string; validation?: AiItineraryValidation }>(
      "/api/ai/trip-draft/apply",
      {
        method: "POST",
        body: JSON.stringify({ draft, prompt, context, answers }),
      },
    ),
  generateAiItineraryRevision: (
    tripId: string,
    instruction: string,
    variant?: number,
  ) =>
    fetchApi<{ revision: AiItineraryRevision }>(
      `/api/ai/trips/${encodeURIComponent(tripId)}/revise`,
      { method: "POST", body: JSON.stringify({ instruction, variant }) },
    ),
  applyAiItineraryRevision: (
    tripId: string,
    operations: AiRevisionOperation[],
    extra?: { instruction?: string; summary?: string; memoryNotes?: string[] },
  ) =>
    fetchApi<{ applied: number }>(
      `/api/ai/trips/${encodeURIComponent(tripId)}/revise/apply`,
      { method: "POST", body: JSON.stringify({ operations, ...extra }) },
    ),
  suggestAiExpenses: (
    tripId: string,
    body: {
      totalBudget?: number;
      budgetPeriod?: "trip" | "day";
      travelers?: number;
      style?: BudgetTier;
      currency?: string;
      notes?: string;
    },
  ) =>
    fetchApi<{ suggestion: AiBudgetPlan }>(
      `/api/ai/trips/${encodeURIComponent(tripId)}/expenses`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  applyAiExpenses: (
    tripId: string,
    budget: AiDraftBudget,
    expenses: AiDraftExpense[],
  ) =>
    fetchApi<{ created: number; skipped: number; updatedBudget: boolean }>(
      `/api/ai/trips/${encodeURIComponent(tripId)}/expenses/apply`,
      { method: "POST", body: JSON.stringify({ budget, expenses }) },
    ),
  scanAiBill: (tripId: string, file: Blob) =>
    fetchApi<{ expense: AiBillScanResult }>(
      `/api/ai/trips/${encodeURIComponent(tripId)}/expenses/scan`,
      {
        method: "POST",
        headers: { "Content-Type": file.type || "image/jpeg" },
        body: file,
      },
    ),
  searchHalalProducts: (query: string) =>
    fetchApi<HalalProductSearchResponse>(
      `/api/halal/products/search?q=${encodeURIComponent(query)}`,
    ),
  scanHalalLabel: (file: Blob) =>
    fetchApi<{ result: HalalLabelScanResult }>("/api/ai/halal/scan", {
      method: "POST",
      headers: { "Content-Type": file.type || "image/jpeg" },
      body: file,
    }),
  parseAiBillText: (tripId: string, text: string) =>
    fetchApi<{ expense: AiBillScanResult }>(
      `/api/ai/trips/${encodeURIComponent(tripId)}/expenses/parse-text`,
      { method: "POST", body: JSON.stringify({ text }) },
    ),
  getTripSuggestions: (id: string) =>
    fetchApi<GuestSuggestion[]>(`/api/trips/${id}/suggestions`),
  updateTripSuggestion: (
    id: string,
    suggestionId: string,
    status: GuestSuggestion["status"],
  ) =>
    fetchApi<GuestSuggestion>(
      `/api/trips/${id}/suggestions/${encodeURIComponent(suggestionId)}`,
      { method: "PATCH", body: JSON.stringify({ status }) },
    ),
  deleteTripSuggestion: (id: string, suggestionId: string) =>
    fetchApi<{ success: boolean }>(
      `/api/trips/${id}/suggestions/${encodeURIComponent(suggestionId)}`,
      { method: "DELETE" },
    ),
  getSharedSuggestions: (token: string) =>
    fetchApi<GuestSuggestion[]>(
      `/api/shared/trips/${encodeURIComponent(token)}/suggestions`,
    ),
  createSharedSuggestion: (
    token: string,
    body: {
      authorName: string;
      body: string;
      activityId?: string | null;
      dayKey?: string | null;
    },
  ) =>
    fetchApi<GuestSuggestion>(
      `/api/shared/trips/${encodeURIComponent(token)}/suggestions`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  getPlaceVerifications: (keys: string[]) =>
    fetchApi<PlaceTrustSummary[]>(
      `/api/places/verifications?keys=${encodeURIComponent(keys.join(","))}`,
    ),
  findPlacePhoto: (query: string) =>
    fetchApi<PlacePhotoResult>(
      `/api/place-photo?query=${encodeURIComponent(query)}`,
    ),
  submitPlaceVerification: (body: {
    placeKey: string;
    placeName: string;
    placeAddress?: string;
    placeType: "HALAL" | "MOSQUE";
    latitude: number;
    longitude: number;
    verdict: "CONFIRMED" | "REPORTED";
    note?: string;
  }) =>
    fetchApi<PlaceTrustSummary>("/api/places/verifications", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteTrip: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/trips/${id}`, {
      method: "DELETE",
    }),
  getLocations: () => fetchApi<TransformedLocation[]>("/api/locations"),
  addLocation: (
    tripId: string,
    address: string,
    options?: {
      locationTitle?: string;
      latitude?: number;
      longitude?: number;
    },
  ) =>
    fetchApi<ApiLocation>(`/api/trips/${tripId}/locations`, {
      method: "POST",
      body: JSON.stringify({ address, ...options }),
    }),
  syncLocationsFromActivities: (tripId: string) =>
    fetchApi<ApiLocation[]>(
      `/api/trips/${tripId}/locations/sync-from-activities`,
      { method: "POST" },
    ),
  deleteLocation: (locationId: string, tripId: string) =>
    fetchApi<{ success: boolean }>(
      `/api/locations/${locationId}?tripId=${encodeURIComponent(tripId)}`,
      {
        method: "DELETE",
      },
    ),
  reorderLocations: (tripId: string, locationIds: string[]) =>
    fetchApi<{ success: boolean }>("/api/locations/reorder", {
      method: "PATCH",
      body: JSON.stringify({ tripId, locationIds }),
    }),
  getPrayerTimes: (tripId: string, date: string) =>
    fetchApi<PrayerTimings>(
      `/api/trips/${tripId}/prayer-times?date=${encodeURIComponent(date)}`,
    ),
  getNearbyMosques: (
    tripId: string,
    radius = 5000,
    coords?: { latitude: number; longitude: number },
  ) => {
    const params = new URLSearchParams({ radius: String(radius) });
    if (coords) {
      params.set("latitude", String(coords.latitude));
      params.set("longitude", String(coords.longitude));
    }
    return fetchApi<NearbyPlace[]>(
      `/api/trips/${tripId}/nearby/mosques?${params.toString()}`,
    );
  },
  getNearbyHalal: (
    tripId: string,
    radius = 5000,
    coords?: { latitude: number; longitude: number },
  ) => {
    const params = new URLSearchParams({ radius: String(radius) });
    if (coords) {
      params.set("latitude", String(coords.latitude));
      params.set("longitude", String(coords.longitude));
    }
    return fetchApi<NearbyPlace[]>(
      `/api/trips/${tripId}/nearby/halal?${params.toString()}`,
    );
  },
  getNearbyActivities: (
    tripId: string,
    radius = 5000,
    coords?: { latitude: number; longitude: number },
  ) => {
    const params = new URLSearchParams({ radius: String(radius) });
    if (coords) {
      params.set("latitude", String(coords.latitude));
      params.set("longitude", String(coords.longitude));
    }
    return fetchApi<NearbyPlace[]>(
      `/api/trips/${tripId}/nearby/activities?${params.toString()}`,
    );
  },
  getNearbyRoute: (tripId: string, date: string, buffer = 500) =>
    fetchApi<NearbyRouteResponse>(
      `/api/trips/${tripId}/nearby/route?date=${encodeURIComponent(date)}&buffer=${buffer}`,
    ),
  getExchangeRate: (from: string, to: string, date: string) =>
    fetchApi<ExchangeRate>(
      `/api/exchange-rate?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}`,
    ),
  getActivityRecommendations: (
    tripId: string,
    radius = 5000,
    options?: { exclude?: string[]; extended?: boolean },
  ) => {
    const params = new URLSearchParams({ radius: String(radius) });
    if (options?.exclude?.length) {
      params.set("exclude", options.exclude.join(","));
    }
    if (options?.extended) {
      params.set("extended", "1");
    }
    return fetchApi<ActivityRecommendationsResponse>(
      `/api/trips/${tripId}/activity-recommendations?${params.toString()}`,
    );
  },
  enqueueRecommendations: (
    tripId: string,
    options?: { radius?: number; exclude?: string[]; extended?: boolean },
  ) =>
    fetchApi<{ jobId: string; status: string; pollUrl: string }>(
      `/api/trips/${tripId}/enrichment/recommendations`,
      {
        method: "POST",
        body: JSON.stringify(options ?? {}),
      },
    ),
  getJob: <T>(jobId: string) =>
    fetchApi<ApiJob<T>>(`/api/jobs/${encodeURIComponent(jobId)}`),
  searchPlaces: (input: string) =>
    fetchApi<PlaceSuggestion[]>(
      `/api/places/search?input=${encodeURIComponent(input)}`,
    ),
  getActivities: (tripId: string) =>
    fetchApi<ApiActivity[]>(`/api/trips/${tripId}/activities`),
  createActivity: (
    tripId: string,
    body: {
      title: string;
      description?: string;
      startTime: string;
      endTime: string;
      address?: string;
      latitude?: number;
      longitude?: number;
      clientId?: string;
    },
  ) =>
    fetchApi<ApiActivity>(`/api/trips/${tripId}/activities`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteActivity: (tripId: string, activityId: string) =>
    fetchApi<{ success: boolean }>(
      `/api/trips/${tripId}/activities/${activityId}`,
      {
        method: "DELETE",
      },
    ),
  updateActivity: (
    tripId: string,
    activityId: string,
    body: {
      title?: string;
      description?: string;
      startTime?: string;
      endTime?: string;
      address?: string;
      latitude?: number;
      longitude?: number;
      version: number;
    },
  ) =>
    fetchApi<ApiActivity>(`/api/trips/${tripId}/activities/${activityId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  optimizeActivityDay: (
    tripId: string,
    body: {
      date: string;
      mode?: TravelMode;
      startActivityId?: string;
      endActivityId?: string;
    },
  ) =>
    fetchApi<OptimizedDayResponse>(
      `/api/trips/${encodeURIComponent(tripId)}/activities/optimize-day`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  applyOptimizedDay: (
    tripId: string,
    body: {
      date: string;
      activities: {
        id: string;
        startTime: string;
        endTime: string;
        order: number;
      }[];
    },
  ) =>
    fetchApi<{ updated: number }>(
      `/api/trips/${encodeURIComponent(tripId)}/activities/optimize-day/apply`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  getActivityTravelTimes: (
    tripId: string,
    date: string,
    mode: TravelMode = "driving",
    order?: string[],
  ) => {
    const params = new URLSearchParams({
      date,
      mode,
    });
    if (order?.length) {
      params.set("order", order.join(","));
    }
    return fetchApi<ActivityTravelTimesResponse>(
      `/api/trips/${tripId}/activities/travel-times?${params.toString()}`,
    );
  },
  getExpenses: (tripId: string) =>
    fetchApi<ApiExpense[]>(`/api/trips/${tripId}/expenses`),
  createExpense: (
    tripId: string,
    body: {
      title: string;
      amount: number;
      currency?: string;
      category: ExpenseCategory;
      expenseDate: string;
      notes?: string;
      activityId?: string;
      paidBy?: string | null;
      splitBetween?: string[];
      clientId?: string;
    },
  ) =>
    fetchApi<ApiExpense>(`/api/trips/${tripId}/expenses`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateTripTravelers: (tripId: string, travelers: string[]) =>
    fetchApi<{ travelers: string[] }>(`/api/trips/${tripId}/travelers`, {
      method: "PUT",
      body: JSON.stringify({ travelers }),
    }),
  deleteExpense: (tripId: string, expenseId: string) =>
    fetchApi<{ success: boolean }>(
      `/api/trips/${tripId}/expenses/${expenseId}`,
      { method: "DELETE" },
    ),
  getTripBudget: (tripId: string) =>
    fetchApi<ApiTripBudget | null>(`/api/trips/${tripId}/budget`),
  saveTripBudget: (
    tripId: string,
    body: {
      currency: string;
      totalAmount?: number | null;
      categoryBudgets?: Partial<Record<ExpenseCategory, number>> | null;
    },
  ) =>
    fetchApi<ApiTripBudget>(`/api/trips/${tripId}/budget`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  clearTripBudget: (tripId: string) =>
    fetchApi<{ success: boolean }>(`/api/trips/${tripId}/budget`, {
      method: "DELETE",
    }),
};
