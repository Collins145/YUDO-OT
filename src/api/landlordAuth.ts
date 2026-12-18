// ─── Yudo OT — Landlord / Caretaker / Property Manager access control ────────
//
// Access to the Landlord Dashboard is granted only when ALL of these hold:
//   1. The visitor has an active session (JWT tokens stored locally).
//   2. The account's role is one of the allowed property-management roles.
// The decision is always re-validated server-side by
// GET /api/auth/landlord-access/ (see backend/accounts/views.py).

import { apiJson, clearTokens, getTokens } from "./restClient";

export type LandlordRole = "landlord" | "caretaker" | "property_manager";

export type AccessCheckResult =
  | {
      status: "granted";
      role: LandlordRole | null;
      name: string;
      email: string;
    }
  | { status: "signed_out" }
  | { status: "unverified_email"; email: string }
  | { status: "not_authorized"; email: string };

type DjangoAccessPayload = {
  status: "granted" | "signed_out" | "unverified_email" | "not_authorized";
  role?: LandlordRole | null;
  name?: string;
  email?: string;
};

/**
 * Full gate check. Returns the access decision for the current visitor.
 * Never throws for "no access" — the outcome is the returned status.
 */
export async function checkLandlordAccess(): Promise<AccessCheckResult> {
  if (!getTokens()) return { status: "signed_out" };

  try {
    const payload = await apiJson<DjangoAccessPayload>(
      "/auth/landlord-access/",
      {
        auth: true,
      },
    );
    if (payload.status === "granted") {
      return {
        status: "granted",
        role: payload.role ?? null,
        name: payload.name ?? payload.email ?? "",
        email: payload.email ?? "",
      };
    }
    if (payload.status === "unverified_email") {
      return { status: "unverified_email", email: payload.email ?? "" };
    }
    if (payload.status === "not_authorized") {
      return { status: "not_authorized", email: payload.email ?? "" };
    }
    return { status: "signed_out" };
  } catch (error) {
    if (error instanceof Error && /401|expired|invalid/i.test(error.message)) {
      clearTokens();
    }
    return { status: "signed_out" };
  }
}

/** Convenience wrapper: is the current visitor allowed in at all? */
export async function isLandlordAuthorized(): Promise<boolean> {
  const result = await checkLandlordAccess();
  return result.status === "granted";
}

/** Ask the server to resend the verification email. */
export async function resendVerificationEmail(email: string): Promise<void> {
  await apiJson("/auth/resend-verification/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

/** Sign the current user out (invalidates the refresh token server-side). */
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
      // ignore — local tokens are cleared regardless
    }
  }
  clearTokens();
}
