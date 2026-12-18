// ─── Yudo OT — Property + auth API backed by Django REST ─────────────────────

import {
  apiFetch,
  apiJson,
  clearTokens,
  getTokens,
  saveTokens,
} from "./restClient";

export type PropertySearchFilters = {
  county: string;
  town: string;
  locality: string;
  type: string;
  room: string;
  budget: string;
  query: string;
};

export type PropertyListing = {
  id: string | number;
  img: string;
  name: string;
  location: string;
  beds: number;
  baths: number;
  area: number;
  price: number;
  rating: number;
  reviews: number;
  type: string;
  roomType: string;
  county: string;
  town: string;
  locality: string;
  available: boolean;
  description?: string;
  amenities?: string[];
  deposit?: number;
  is_verified_tenant?: boolean;
};

export type PropertyVerificationStatus =
  | "pending_review"
  | "approved"
  | "changes_requested"
  | "rejected";

export type ManagedProperty = PropertyListing & {
  verificationStatus: PropertyVerificationStatus;
  reviewNotes: string;
  createdAt: string;
  ownerName?: string;
  ownerEmail?: string;
};

export type PropertySubmission = {
  name: string;
  location: string;
  county: string;
  town: string;
  locality: string;
  type: string;
  room_type: string;
  beds: number;
  baths: number;
  area: number;
  price: number;
  deposit: number;
  img: string;
  description: string;
  amenities: string[];
  available: boolean;
};

export type BookingRequest = {
  propertyId: string | number;
  phone: string;
  moveInDate: string;
  message: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role?: string;
  is_superuser?: boolean;
};

export type UserRole = "tenant" | "landlord" | "caretaker" | "property_manager";

/** Which dashboard this account may open, per role-based access rules. */
export function dashboardFor(
  user: AuthUser | null,
): "admin" | "landlord" | "tenant" | null {
  if (!user) return null;
  if (user.is_superuser) return "admin";
  if (
    user.role === "landlord" ||
    user.role === "caretaker" ||
    user.role === "property_manager"
  ) {
    return "landlord";
  }
  return "tenant";
}

export type AuthMode =
  | "login"
  | "register"
  | "landlord_login"
  | "landlord_register";

export type AuthResult = {
  user: AuthUser | null;
  requiresEmailConfirmation: boolean;
};

export { ApiError } from "./restClient";

import { ApiError } from "./restClient";

// ─── Types from Django ────────────────────────────────────────────────────────
type DjangoUser = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  role: string;
  name: string;
};

type DjangoProperty = {
  id: number;
  img: string;
  name: string;
  location: string;
  beds: number;
  baths: number;
  area: number;
  price: number;
  rating: string | number;
  reviews: number;
  propertyType: string;
  roomType: string;
  county: string;
  town: string;
  locality: string;
  available: boolean;
  description?: string;
  amenities?: string[];
  deposit?: number;
};

type DjangoManagedProperty = DjangoProperty & {
  verification_status: PropertyVerificationStatus;
  review_notes: string;
  created_at: string;
  owner_name?: string;
  owner_email?: string;
};

function mapDjangoProperty(property: DjangoProperty): PropertyListing {
  return {
    id: property.id,
    img: property.img,
    name: property.name,
    location: property.location,
    beds: numberOr(property.beds, 0),
    baths: numberOr(property.baths, 0),
    area: numberOr(property.area, 0),
    price: numberOr(property.price, 0),
    rating: numberOr(property.rating, 0),
    reviews: numberOr(property.reviews, 0),
    type: property.propertyType ?? "House",
    roomType: property.roomType ?? "",
    county: property.county ?? "",
    town: property.town ?? "",
    locality: property.locality ?? "",
    available: property.available,
    description: property.description,
    amenities: property.amenities,
    deposit: numberOr(property.deposit, 0),
  };
}

function mapManagedProperty(property: DjangoManagedProperty): ManagedProperty {
  return {
    ...mapDjangoProperty(property),
    verificationStatus: property.verification_status,
    reviewNotes: property.review_notes,
    createdAt: property.created_at,
    ownerName: property.owner_name,
    ownerEmail: property.owner_email,
  };
}

function mapUser(user: DjangoUser): AuthUser {
  return {
    id: String(user.id),
    email: user.email,
    name: user.name || user.first_name || user.username,
    role: user.role,
    is_superuser:
      "is_superuser" in user
        ? Boolean((user as { is_superuser?: boolean }).is_superuser)
        : false,
  };
}

function numberOr(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

// ─── Session bootstrap ───────────────────────────────────────────────────────
export function onAuthStateChange(callback: (user: AuthUser | null) => void) {
  // Django stores state server-side; the frontend keeps tokens in
  // localStorage. Emit the cached identity on mount so the UI can restore
  // the signed-in state after a page refresh.
  (async () => {
    if (!getTokens()) {
      callback(null);
      return;
    }
    try {
      const user = await getCurrentUser();
      callback(user);
    } catch {
      clearTokens();
      callback(null);
    }
  })();
  return () => {};
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!getTokens()) return null;
  try {
    const user = await apiJson<DjangoUser>("/auth/session/", { auth: true });
    return mapUser(user);
  } catch (error) {
    // 401 → expired/invalid token; treat as signed out.
    if (error instanceof ApiError && error.status === 401) {
      clearTokens();
      return null;
    }
    throw error;
  }
}

export async function getAuthConfig(): Promise<{ googleEnabled: boolean }> {
  // Google OAuth is handled by the Django backend flow; not exposed yet.
  return { googleEnabled: false };
}

export async function authenticate(
  mode: AuthMode,
  credentials: {
    name?: string;
    email: string;
    password: string;
    role?: string;
  },
): Promise<AuthResult> {
  if (mode === "register" || mode === "landlord_register") {
    // The account is created but not signed in: tokens are discarded so the
    // user is redirected to the login form and signs in with the credentials
    // just saved to the database.
    await apiJson<unknown>("/auth/register/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: credentials.name || "",
        email: credentials.email,
        password: credentials.password,
        role: credentials.role || "tenant",
      }),
    });
    clearTokens();
    return { user: null, requiresEmailConfirmation: true };
  }

  const payload = await apiJson<{
    access: string;
    refresh: string;
    user: DjangoUser;
  }>("/auth/login/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: credentials.email,
      password: credentials.password,
    }),
  });
  saveTokens({ access: payload.access, refresh: payload.refresh });
  return { user: mapUser(payload.user), requiresEmailConfirmation: false };
}

// Admin console sign-in: authenticates against the superuser-only endpoint
// so non-admin credentials never open the platform dashboard.
export async function authenticateAdmin(credentials: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  const payload = await apiJson<{
    access: string;
    refresh: string;
    user: DjangoUser & { is_superuser?: boolean };
  }>("/auth/admin/login/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: credentials.email,
      password: credentials.password,
    }),
  });
  saveTokens({ access: payload.access, refresh: payload.refresh });
  const user = mapUser(payload.user);
  user.is_superuser = true;
  return user;
}

export async function signInWithGoogle(): Promise<void> {
  throw new Error(
    "Google sign-in is served by the Django backend; use email and password for now.",
  );
}

export async function requestPasswordReset(email: string): Promise<void> {
  await apiJson("/auth/password-reset/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export async function signOut(): Promise<void> {
  const tokens = getTokens();
  if (tokens) {
    try {
      await apiJson("/auth/logout/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: tokens.refresh }),
      });
    } catch {
      // Backend unavailable — still clear the local session below.
    }
  }
  clearTokens();
}

export const isAuthConfigured = true;
export const isBookingApiConfigured = true;

// ─── Admin user management (admin dashboard) ─────────────────────────────────
export type AdminUser = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  name: string;
  is_active: boolean;
  is_staff: boolean;
  date_joined: string;
  bookings_count: number;
};

export async function listAllUsers(query = ""): Promise<AdminUser[]> {
  const params = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
  const payload = await apiJson<{ count: number; users: AdminUser[] }>(
    `/admin/users/${params}`,
    { auth: true },
  );
  return payload.users;
}

export async function updateUserRole(
  userId: number,
  patch: { role?: string; is_active?: boolean },
): Promise<AdminUser> {
  return apiJson<AdminUser>(`/admin/users/${userId}/`, {
    method: "PATCH",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
}

export async function deleteUserAccount(userId: number): Promise<void> {
  await apiJson(`/admin/users/${userId}/`, { method: "DELETE", auth: true });
}

// ─── Tenant dashboard ─────────────────────────────────────────────────────────
export type TenantBooking = {
  id: number;
  property_name: string;
  phone: string;
  move_in_date: string;
  message: string;
  status: string;
  created_at: string;
};

export async function fetchMyBookings(): Promise<TenantBooking[]> {
  return apiJson<TenantBooking[]>("/bookings/mine/", { auth: true });
}

// ─── Grievances (tenant ↔ landlord/manager) ──────────────────────────────
export type Grievance = {
  id: number;
  category: string;
  subject: string;
  message: string;
  status: string;
  response: string;
  created_at: string;
};

export const GRIEVANCE_CATEGORIES = [
  "maintenance",
  "water",
  "electricity",
  "security",
  "noise",
  "other",
] as const;

export async function fetchMyGrievances(): Promise<Grievance[]> {
  return apiJson<Grievance[]>("/grievances/", { auth: true });
}

export async function submitGrievance(input: {
  subject: string;
  message: string;
  category: string;
}): Promise<Grievance> {
  return apiJson<Grievance>("/grievances/new/", {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

// ─── Property search ─────────────────────────────────────────────────────────
export async function fetchProperties(
  filters: PropertySearchFilters,
  signal: AbortSignal,
): Promise<PropertyListing[] | null> {
  const params = new URLSearchParams();
  if (filters.county !== "All Counties") params.set("county", filters.county);
  if (filters.town !== "All Towns") params.set("town", filters.town);
  if (filters.locality.trim()) params.set("locality", filters.locality.trim());
  if (filters.type !== "All Types") params.set("type", filters.type);
  if (filters.room !== "Any Rooms") params.set("roomType", filters.room);
  if (filters.query.trim()) params.set("q", filters.query.trim());
  const budgetMatch = filters.budget.match(/[\d,]+/);
  if (budgetMatch) params.set("maxRent", budgetMatch[0].replace(/,/g, ""));

  const response = await apiFetch(`/properties/?${params.toString()}`, {
    signal,
  });
  if (!response.ok) throw new Error(`Property API returned ${response.status}`);

  const records = (await response.json()) as DjangoProperty[];

  return records.map(mapDjangoProperty);
}

export async function fetchMyProperties(): Promise<ManagedProperty[]> {
  const properties = await apiJson<DjangoManagedProperty[]>(
    "/properties/mine/",
    { auth: true },
  );
  return properties.map(mapManagedProperty);
}

export async function submitPropertyListing(
  input: PropertySubmission,
): Promise<ManagedProperty> {
  const property = await apiJson<DjangoManagedProperty>("/properties/mine/", {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return mapManagedProperty(property);
}

export async function updatePropertyListing(
  propertyId: string | number,
  input: Partial<PropertySubmission>,
): Promise<ManagedProperty> {
  const property = await apiJson<DjangoManagedProperty>(
    `/properties/mine/${propertyId}/`,
    {
      method: "PATCH",
      auth: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return mapManagedProperty(property);
}

export async function fetchPropertiesForReview(
  reviewStatus = "pending_review",
): Promise<ManagedProperty[]> {
  const query = new URLSearchParams({ status: reviewStatus });
  const properties = await apiJson<DjangoManagedProperty[]>(
    `/admin/properties/?${query.toString()}`,
    { auth: true },
  );
  return properties.map(mapManagedProperty);
}

export async function updatePropertyReview(
  propertyId: string | number,
  verificationStatus: Exclude<PropertyVerificationStatus, "pending_review">,
  reviewNotes: string,
): Promise<ManagedProperty> {
  const property = await apiJson<DjangoManagedProperty>(
    `/admin/properties/${propertyId}/`,
    {
      method: "PATCH",
      auth: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        verification_status: verificationStatus,
        review_notes: reviewNotes,
      }),
    },
  );
  return mapManagedProperty(property);
}

export async function submitBookingRequest(
  request: BookingRequest,
): Promise<void> {
  await apiJson("/bookings/", {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      propertyId: request.propertyId,
      phone: request.phone,
      moveInDate: request.moveInDate,
      message: request.message,
    }),
  });
}

// ─── Landlord: incoming booking requests ─────────────────────────────────────
export type LandlordBooking = {
  id: number;
  name: string;
  property: string;
  phone: string;
  move_in_date: string;
  message: string;
  status: "pending" | "viewing" | "approved" | "rejected";
  created_at: string;
};

/** Fetch booking requests addressed to the signed-in landlord. */
export async function fetchLandlordBookings(): Promise<LandlordBooking[]> {
  return apiJson<LandlordBooking[]>("/bookings/landlord/", { auth: true });
}
// ─── Verified tenant reviews ────────────────────────────────────────────────
export type PropertyReview = {
  id: number;
  tenant_name: string;
  rating: number;
  comment: string;
  created_at: string;
};

/** GET /api/properties/<id>/reviews/ — reviews from verified tenants only. */
export async function fetchPropertyReviews(
  propertyId: number,
): Promise<PropertyReview[]> {
  return apiJson<PropertyReview[]>(`/properties/${propertyId}/reviews/`);
}

/** POST /api/properties/<id>/reviews/ — leave a review (approved booking required). */
export async function submitPropertyReview(
  propertyId: number,
  input: { rating: number; comment?: string },
): Promise<PropertyReview> {
  return apiJson<PropertyReview>(`/properties/${propertyId}/reviews/create/`, {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

/** PATCH /api/properties/mine/<id>/ — multipart form with an optional photo. */
export async function uploadPropertyImage(
  propertyId: number,
  file: File,
): Promise<void> {
  const form = new FormData();
  form.append("image", file);
  await apiJson(`/properties/mine/${propertyId}/`, {
    method: "PATCH",
    auth: true,
    body: form,
  });
}
