// ─── Yudo OT — Secure access gate for the Landlord Dashboard ────────────────
// Blocks the dashboard behind: verified session + confirmed email +
// landlord/caretaker/property-manager authorization.
import { createContext, useEffect, useState } from "react";
import {
  checkLandlordAccess,
  resendVerificationEmail,
  signOut,
  type LandlordRole,
} from "./api/landlordAuth";

const NAVY = "#1B2857";
const ORANGE = "#F5A323";

type Phase = "checking" | "denied" | "granted";

const roleLabel: Record<LandlordRole, string> = {
  landlord: "Landlord",
  caretaker: "Caretaker",
  property_manager: "Property Manager",
};

export default function LandlordAccessGate({
  children,
  onExit,
}: {
  children: React.ReactNode;
  onExit?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("checking");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<LandlordRole | null>(null);
  const [name, setName] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    checkLandlordAccess().then((result) => {
      if (cancelled) return;
      if (result.status === "granted") {
        setRole(result.role);
        setName(result.name);
        setPhase("granted");
      } else {
        if (result.status === "unverified_email") {
          setEmail(result.email);
          setMessage(
            "Your email address isn't verified yet. Check your inbox for the confirmation link, or resend it below.",
          );
        } else if (result.status === "not_authorized") {
          setEmail(result.email);
          setMessage(
            `The account ${result.email} isn't authorized to manage property. Only verified landlords, caretakers, and property managers approved by the Yudo OT team can access this dashboard.`,
          );
        } else {
          setMessage(
            "Sign in with your landlord account to access the dashboard.",
          );
        }
        setPhase("denied");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSignOut = async () => {
    setSending(true);
    try {
      await signOut();
    } finally {
      setSending(false);
    }
    // Re-run the access check: the session is gone, so the gate should now
    // show the "Sign in with your landlord account" state (and pick up a new
    // identity once the user signs in as someone else).
    setPhase("checking");
    setMessage("");
    checkLandlordAccess().then((result) => {
      if (result.status === "granted") {
        setRole(result.role);
        setName(result.name);
        setPhase("granted");
      } else {
        if (result.status === "unverified_email") {
          setEmail(result.email);
          setMessage(
            "Your email address isn't verified yet. Check your inbox for the confirmation link, or resend it below.",
          );
        } else if (result.status === "not_authorized") {
          setEmail(result.email);
          setMessage(
            `The account ${result.email} isn't authorized to manage property. Only verified landlords, caretakers, and property managers approved by the Yudo OT team can access this dashboard.`,
          );
        } else {
          setMessage(
            "Sign in with your landlord account to access the dashboard.",
          );
        }
        setPhase("denied");
      }
    });
  };

  const handleResend = async () => {
    setSending(true);
    try {
      await resendVerificationEmail(email);
      setMessage(
        `Confirmation email resent to ${email}. Open the link in the message to verify your address, then sign in again.`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not resend the email.",
      );
    } finally {
      setSending(false);
    }
  };

  if (phase === "checking") {
    return (
      <div
        style={{
          display: "flex",
          minHeight: "60vh",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Inter', sans-serif",
          color: NAVY,
          fontWeight: 600,
        }}
      >
        Verifying your access…
      </div>
    );
  }

  if (phase === "denied") {
    const isUnverified = message.startsWith("Your email address isn't");
    return (
      <div
        style={{
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          background: "#F4F6FB",
          fontFamily: "'Inter', sans-serif",
          padding: 24,
        }}
      >
        <div
          style={{
            background: "#fff",
            maxWidth: 460,
            width: "100%",
            borderRadius: 18,
            padding: "36px 32px",
            boxShadow: "0 18px 50px rgba(27,40,87,0.14)",
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: NAVY,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 18,
            }}
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke={ORANGE}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <h2 style={{ color: NAVY, fontSize: 22, fontWeight: 800 }}>
            Restricted access
          </h2>
          <p
            style={{
              color: "#4B5563",
              fontSize: 14,
              lineHeight: 1.6,
              marginTop: 10,
            }}
          >
            {message}
          </p>

          {isUnverified && email ? (
            <button
              onClick={() => void handleResend()}
              disabled={sending}
              style={{
                marginTop: 18,
                background: ORANGE,
                border: 0,
                borderRadius: 10,
                color: "#fff",
                padding: "11px 18px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {sending ? "Resending…" : "Resend verification email"}
            </button>
          ) : null}

          <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
            <button
              onClick={() => void handleSignOut()}
              style={{
                flex: 1,
                background: "none",
                border: "1.5px solid rgba(27,40,87,0.25)",
                borderRadius: 10,
                color: NAVY,
                padding: "10px 16px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Switch account
            </button>
            {onExit ? (
              <button
                onClick={onExit}
                style={{
                  flex: 1,
                  background: NAVY,
                  border: 0,
                  borderRadius: 10,
                  color: "#fff",
                  padding: "10px 16px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Back to site
              </button>
            ) : null}
          </div>

          <p
            style={{
              color: "#9CA3AF",
              fontSize: 12,
              marginTop: 20,
              lineHeight: 1.5,
            }}
          >
            Need access? Contact the Yudo OT team to verify your property
            ownership or management appointment. Every account is checked before
            dashboard access is granted.
          </p>
        </div>
      </div>
    );
  }

  // Granted — render the dashboard, tagging the session role for the header.
  return (
    <SessionContext.Provider
      value={{
        role,
        name: name || email,
        email,
        roleLabel: role ? roleLabel[role] : null,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export const RoleContext = createContext<LandlordRole | null>(null);

export type LandlordSession = {
  role: LandlordRole | null;
  name: string;
  email: string;
  roleLabel: string | null;
};

export const SessionContext = createContext<LandlordSession | null>(null);
