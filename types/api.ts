// Mirror API response types (no Prisma)

export interface ApiUser {
  id: string;
  email: string;
  name: string | null;
  username?: string | null;
  image: string | null;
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
  role: "USER" | "ADMIN";
  createAt?: string;
  emailVerified?: string | null;
  hasPassword?: boolean;
  stats?: {
    trips: number;
    activities: number;
    locations: number;
    upcomingTrips: number;
  };
}

export interface ApiLocation {
  id: string;
  tripId: string;
  locationTitle: string;
  latitude: number;
  longitude: number;
  order: number;
  createAt: string;
  updateAt: string | null;
}

export type TripRole = "OWNER" | "EDITOR" | "VIEWER";
export type TripVisibility = "PRIVATE" | "FOLLOWERS";

export interface ApiTripMember {
  id: string;
  role: TripRole;
  createAt: string;
  user: {
    id: string;
    email: string;
    name: string | null;
    image: string | null;
    username?: string | null;
  };
}

export interface ApiPublicUser {
  id: string;
  username: string;
  name: string | null;
  image: string | null;
  homeCity: string | null;
  createAt: string;
  isFollowing: boolean;
  followsYou: boolean;
}

export interface ApiSuggestedUser extends ApiPublicUser {
  mutualCount: number;
}

export interface ApiUserProfile extends Omit<ApiPublicUser, "isFollowing" | "followsYou"> {
  counts: { followers: number; following: number };
  isFollowing: boolean;
  followsYou: boolean;
  isMutual: boolean;
  isSelf: boolean;
}

export interface ApiNotificationTrip {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  imageUrl: string | null;
  isDraft: boolean;
}

export interface ApiNotification {
  id: string;
  type:
    | "FOLLOW"
    | "TRIP_SHARED"
    | "TRIP_ADDED"
    | "TRIP_COMMENT"
    | "TRIP_ROLE_CHANGED"
    | "TRIP_REMOVED";
  readAt: string | null;
  createAt: string;
  actor: Omit<ApiPublicUser, "isFollowing" | "followsYou"> | null;
  trip: ApiNotificationTrip | null;
  isFollowing: boolean;
}

export interface ApiNotificationsResponse {
  unreadCount: number;
  notifications: ApiNotification[];
}

export interface ApiBlockedUser
  extends Omit<ApiPublicUser, "isFollowing" | "followsYou"> {
  blockedAt: string;
}

export type ReportReason =
  | "SPAM"
  | "HARASSMENT"
  | "IMPERSONATION"
  | "OTHER";

export interface TripDateOption {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  targetFare?: string | number | null;
  currency?: string | null;
  airline?: string | null;
  note?: string | null;
  createAt: string;
}

export interface ApiTrip {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  imageCredit?: string | null;
  imageCreditUrl?: string | null;
  startDate: string;
  endDate: string;
  isDraft?: boolean;
  visibility?: TripVisibility;
  userId: string;
  destinationCity?: string | null;
  destinationLat?: number | null;
  destinationLng?: number | null;
  travelers?: string[];
  localCurrency?: string | null;
  timeZone?: string | null;
  role?: TripRole | null;
  createAt: string;
  updateAt: string | null;
  locations?: ApiLocation[];
  activities?: ApiActivity[];
  dateOptions?: TripDateOption[];
}

export interface ApiTripCounts {
  activities: number;
  expenses: number;
  suggestions: number;
}

export type ApiTripShell = ApiTrip & { counts: ApiTripCounts };

export interface ApiPaginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export type BookingKind = "flight" | "hotel" | "train" | "activity";

export interface BookingPreviewItem {
  title: string;
  kind: BookingKind;
  start: string;
  end: string;
  address: string | null;
  notes: string | null;
  source: string;
}

export interface ApiTripPhoto {
  id: string;
  url: string;
  caption: string | null;
  createAt: string;
  user: {
    id: string;
    email: string;
    name: string | null;
    image: string | null;
  };
}

export interface ApiActivity {
  id: string;
  tripId: string;
  title: string;
  description: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  startTime: string;
  endTime: string;
  order: number;
  version: number;
  clientId?: string | null;
  createAt: string;
  updateAt: string | null;
  syncedLocation?: ApiLocation | null;
}

export type ExpenseCategory =
  | "TRANSPORT"
  | "ACCOMMODATION"
  | "FOOD"
  | "ACTIVITIES"
  | "SHOPPING"
  | "OTHER";

export interface ApiExpense {
  id: string;
  tripId: string;
  title: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  expenseDate: string;
  notes: string | null;
  activityId: string | null;
  paidBy?: string | null;
  splitBetween?: string[];
  clientId?: string | null;
  createAt: string;
  updateAt: string | null;
  /** Client-side conversion metadata. */
  originalAmount?: number;
  originalCurrency?: string;
  exchangeRate?: number;
  rateDate?: string;
  conversionMissing?: boolean;
}

export interface ApiTripBudget {
  id: string;
  tripId: string;
  currency: string;
  totalAmount: number | null;
  categoryBudgets: Partial<Record<ExpenseCategory, number>> | null;
  createAt: string;
  updateAt: string | null;
}

export interface PrayerTimings {
  date: string;
  timezone: string;
  hijri?: {
    date: string;
    day: string;
    month: string;
    year: string;
    designation: string | null;
  };
  method?: number;
  school?: number;
  latitudeAdjustmentMethod?: number | null;
  timings: {
    Fajr: string;
    Dhuhr: string;
    Asr: string;
    Maghrib: string;
    Isha: string;
  };
}

export interface PlaceOpeningPeriod {
  openDay: number;
  openTime: string;
  closeDay: number;
  closeTime?: string;
}

export interface PlaceOpeningHours {
  openNow?: boolean;
  weekdayText?: string[];
  periods?: PlaceOpeningPeriod[];
}

export interface NearbyPlace {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  rating?: number;
  userRatingsTotal?: number;
  openNow?: boolean;
  openingHours?: PlaceOpeningHours;
  category?: string;
  about: string;
  distanceMeters?: number;
}

export interface NearbyRouteResponse {
  date: string;
  buffer: number;
  stops: number;
  source: string;
  mosques: NearbyPlace[];
  halal: NearbyPlace[];
  explore: NearbyPlace[];
}

export interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
  rateDate: string;
}

export type TripEventType =
  | "MEMBER_ADDED"
  | "MEMBER_REMOVED"
  | "ROLE_CHANGED"
  | "SHARED_FOLLOWERS"
  | "SHARING_STOPPED"
  | "EXPENSE_ADDED"
  | "EXPENSE_DELETED"
  | "ACTIVITY_ADDED"
  | "ACTIVITY_DELETED";

export interface ApiTripEvent {
  id: string;
  type: TripEventType;
  metadata: Record<string, unknown> | null;
  createAt: string;
  actor: {
    id: string;
    username: string;
    name: string | null;
    image: string | null;
  };
}

export interface ApiTripComment {
  id: string;
  body: string;
  parentId: string | null;
  createAt: string;
  canEdit: boolean;
  canDelete: boolean;
  author: {
    id: string;
    username: string;
    name: string | null;
    image: string | null;
  };
}

export interface SharedTrip {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  imageCredit?: string | null;
  imageCreditUrl?: string | null;
  startDate: string;
  endDate: string;
  isDraft?: boolean;
  destinationCity: string | null;
  timeZone?: string | null;
  locations: {
    id: string;
    locationTitle: string;
    latitude: number;
    longitude: number;
    order: number;
  }[];
  activities: {
    id: string;
    title: string;
    description: string | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    startTime: string;
    endTime: string;
    order: number;
  }[];
}

export interface ApiFollowerTripSummary {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  startDate: string;
  endDate: string;
  isDraft: boolean;
  destinationCity: string | null;
  createAt: string;
  updateAt: string | null;
  _count: { locations: number; activities: number };
}

export interface ApiFollowerTripsResponse {
  canView: boolean;
  isFollowing: boolean;
  isSelf: boolean;
  trips: ApiFollowerTripSummary[];
}

export type AiActivityKind =
  | "activity"
  | "food"
  | "prayer"
  | "transport"
  | "lodging"
  | "other";

export interface AiDraftActivity {
  title: string;
  description?: string | null;
  address?: string | null;
  startTime: string;
  endTime: string;
  placeId?: string | null;
  kind?: AiActivityKind | null;
}

export interface AiDraftDay {
  date: string;
  activities: AiDraftActivity[];
}

export interface AiDateSuggestion {
  startDate: string;
  endDate: string;
  reason: string;
}

export interface AiDraftBudget {
  totalAmount: number;
  categoryBudgets?: Partial<Record<ExpenseCategory, number>>;
}

export interface AiDraftExpense {
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes?: string | null;
}

export interface AiClarifyDetected {
  destination: string | null;
  startDate: string | null;
  endDate: string | null;
  travelers: number | null;
  tripPurpose: string | null;
  halalFood: "strict" | "prefer" | "none" | null;
  prayerStyle: "on_time" | "jamak" | "mixed" | null;
  pace: "relaxed" | "balanced" | "packed" | null;
  interests: string[];
  budgetStyle: "budget" | "comfort" | "luxury" | null;
  hasExistingPlan: boolean;
}

export interface AiClarifyQuestion {
  id: string;
  question: string;
  why: string;
  type: "single" | "multi" | "text";
  options: string[];
  required: boolean;
}

export interface AiTripClarify {
  summary: string;
  detected: AiClarifyDetected;
  questions: AiClarifyQuestion[];
  readyToPlan: boolean;
}

export interface AiTripDraft {
  title: string;
  description: string;
  destinationCity?: string | null;
  currency: string;
  timeZone?: string | null;
  startDate: string;
  endDate: string;
  dateSuggestions: AiDateSuggestion[];
  days: AiDraftDay[];
  prayerNotes?: string | null;
  halalNotes?: string | null;
  budget?: AiDraftBudget;
  expenses?: AiDraftExpense[];
}

export type AiValidationIssueCode =
  | "INVALID_DATE"
  | "INVALID_TIME"
  | "ACTIVITY_OVERLAP"
  | "TRAVEL_TIME_CONFLICT"
  | "PLACE_NOT_VERIFIED"
  | "OUTSIDE_OPENING_HOURS"
  | "PRAYER_CONFLICT"
  | "JUMMAH_CONFLICT"
  | "MISSING_RETURN_JOURNEY";

export interface AiValidationIssue {
  code: AiValidationIssueCode;
  message: string;
  severity: "error" | "warning";
  day?: string;
  activityTitle?: string;
}

export interface AiItineraryValidation {
  valid: boolean;
  errors: AiValidationIssue[];
  warnings: AiValidationIssue[];
  stats: {
    days: number;
    activities: number;
    verified: number;
    unverified: number;
  };
}

export type AiRevisionOperation =
  | {
      type: "add_activity";
      date: string;
      title: string;
      description?: string | null;
      address?: string | null;
      startTime: string;
      endTime: string;
    }
  | {
      type: "update_activity";
      activityId: string;
      title?: string;
      description?: string | null;
      address?: string | null;
      startTime?: string;
      endTime?: string;
    }
  | {
      type: "delete_activity";
      activityId: string;
    };

export interface AiItineraryRevision {
  summary: string;
  operations: AiRevisionOperation[];
  memoryNotes?: string[];
}

export type BudgetTier = "budget" | "comfort" | "luxury";

export interface AiBudgetDayAllocation {
  date: string;
  amount: number;
  focus: string;
  transport: string;
  notes?: string | null;
}

export interface AiBudgetPlan {
  summary: string;
  tier: BudgetTier;
  tierNotes: string;
  totalBudget: number;
  budget: AiDraftBudget;
  dayAllocations: AiBudgetDayAllocation[];
  expenses: AiDraftExpense[];
  warnings: string[];
  suggestions: string[];
}

export interface AiBudgetTier {
  id: BudgetTier;
  label: string;
  transport: string;
  accommodation: string;
  food: string;
  activities: string;
}

export type AiExpenseSuggestion = AiBudgetPlan;

export interface AiBillScanResult {
  isReceipt: boolean;
  title: string;
  amount: number;
  currency: string;
  date: string;
  category: ExpenseCategory;
  notes: string;
  confidence: "high" | "medium" | "low";
}

export type HalalVerdict = "contains_haram" | "doubtful" | "no_haram_found";

export interface HalalScanFlag {
  id: string;
  category: "haram" | "doubtful";
  term: string;
  reason: string;
}

export interface HalalLabelScanResult {
  verdict: HalalVerdict;
  productName: string | null;
  ingredientsText: string;
  ingredientsTextEnglish: string | null;
  flags: HalalScanFlag[];
  halalLogo: {
    detected: boolean;
    detail: string | null;
  };
  textQuality: "good" | "partial";
}

export type HalalProductVerdict = HalalVerdict | "unknown";

export interface HalalProductSearchItem {
  code: string;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  imageUrlLarge: string | null;
  ingredientsText: string | null;
  ingredientsTextEnglish: string | null;
  halalLabels: string[];
  countries: string[];
  verdict: HalalProductVerdict;
  flags: HalalScanFlag[];
}

export interface HalalProductSearchResponse {
  query: string;
  mode: "search" | "barcode";
  count: number;
  pageSize: number;
  items: HalalProductSearchItem[];
}

export interface AiStatus {
  configured: boolean;
  model: string;
  visionConfigured?: boolean;
}

export interface ApiFeedTrip {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  startDate: string;
  endDate: string;
  isDraft: boolean;
  destinationCity: string | null;
  createAt: string;
  updateAt: string | null;
  user: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
    homeCity: string | null;
  };
  _count: { locations: number; activities: number };
}

export type GuestSuggestionStatus = "OPEN" | "RESOLVED";

export interface GuestSuggestion {
  id: string;
  authorName: string;
  body: string;
  activityId: string | null;
  activityTitle: string | null;
  dayKey: string | null;
  status: GuestSuggestionStatus;
  createAt: string;
  resolvedAt: string | null;
}

export type PlaceTrustType = "HALAL" | "MOSQUE";
export type PlaceTrustVerdict = "CONFIRMED" | "REPORTED";

export interface PlacePhotoResult {
  imageUrl: string | null;
  imageCredit: string | null;
  imageCreditUrl: string | null;
  latitude: number;
  longitude: number;
  placeName: string | null;
  formattedAddress: string | null;
  source: "geoapify" | "wikipedia" | null;
}

export interface PlaceTrustSummary {
  placeKey: string;
  confirmed: number;
  reported: number;
  lastConfirmedAt: string | null;
  myVerdict: PlaceTrustVerdict | null;
}

export interface ActivityRecommendationRow {
  sourceLocation: {
    id: string;
    title: string;
    latitude: number;
    longitude: number;
  };
  recommendations: NearbyPlace[];
  error: string | null;
}

export interface ActivityRecommendationsResponse {
  radius: number;
  source: string;
  attribution?: string;
  note: string;
  rows: ActivityRecommendationRow[];
}

export type TravelMode = "walking" | "driving" | "transit";

export type ApiJobStatus = "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED";

export interface ApiJob<T = unknown> {
  id: string;
  type: "ACTIVITY_RECOMMENDATIONS";
  status: ApiJobStatus;
  result: T | null;
  error: string | null;
  attempts: number;
  createAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface ActivityTravelTimeSegment {
  fromActivityId: string;
  fromTitle: string;
  toActivityId: string;
  toTitle: string;
  estimate: {
    distanceText: string;
    distanceMeters: number;
    durationText: string;
    durationSeconds: number;
    mode: TravelMode;
    modeLabel: string;
    autoWalk: boolean;
  } | null;
  error: string | null;
}

export interface OptimizedDayActivity {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  order: number;
}

export interface OptimizedDaySegment {
  fromActivityId: string;
  fromTitle: string;
  toActivityId: string;
  toTitle: string;
  distanceText: string;
  distanceMeters: number;
  durationText: string;
  durationSeconds: number;
  mode: string;
  modeLabel: string;
  autoWalk: boolean;
}

export interface OptimizedDayResponse {
  date: string;
  mode: TravelMode;
  startActivityId: string;
  endActivityId: string;
  activities: OptimizedDayActivity[];
  segments: OptimizedDaySegment[];
  currentTravelSeconds: number;
  optimizedTravelSeconds: number;
  savedSeconds: number;
}

export interface ActivityTravelTimesResponse {
  date: string | null;
  mode?: TravelMode;
  segments: ActivityTravelTimeSegment[];
}

export interface PlaceSuggestion {
  id: string;
  description: string;
}

export interface TransformedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  county?: string;
  tripId: string;
  tripTitle: string;
  locationTitle: string;
  order: number;
}
