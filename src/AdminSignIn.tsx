// ─── Yudo OT — Admin Sign-in ──────────────────────────────────────────────────
// A hidden, unlinked sign-in page for platform superusers. It lives at
// /admin/signin (not shown anywhere in the public UI) and authenticates
// against the superuser-only endpoint, then opens the admin console.
import { useState } from "react";
import { authenticateAdmin, type AuthUser } from "./api/propertyApi";

const NAVY = "#1B2857";
const ORANGE = "#F5A323";
const DARK = "#111827";
const MID = "#4B5563";
const LINE = "#E5E7EB";
const RED = "#B91C1C";

// Same hero photo used on the public home page.
const HERO_BG =
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1600&h=700&fit=crop&auto=format";

export const ADMIN_SIGNIN_PATH = "/admin/signin";

export function isAdminSignInPath(pathname: string): boolean {
  return (pathname.replace(/\/+$/, "") || "/") === ADMIN_SIGNIN_PATH;
}

export default function AdminSignIn({
  onAuthenticated,
}: {
  onAuthenticated: (user: AuthUser) => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setError("");
    try {
      const user = await authenticateAdmin({
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
      });
      onAuthenticated(user);
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : "Could not sign in.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "relative",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        background: NAVY,
        overflow: "hidden",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Same background photo as the home page hero */}
      <img
        src={HERO_BG}
        alt=""
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "center",
        }}
      />
      {/* Navy gradient overlay so the card stays readable */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(135deg, ${NAVY}F0 0%, ${NAVY}B3 55%, ${NAVY}66 100%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(to bottom, transparent 55%, rgba(0,0,0,0.45) 100%)",
        }}
      />
      <section
        aria-label="Administrator sign in"
        style={{
          width: "min(420px, 100%)",
          background: "#fff",
          borderRadius: 14,
          padding: 32,
          boxShadow: "0 24px 60px rgba(9,14,32,0.45)",
          position: "relative",
          zIndex: 1,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 22,
          }}
        >
          <div
            style={{
              width: 42,
              height: 42,
              display: "grid",
              placeItems: "center",
              borderRadius: 12,
              background: `linear-gradient(145deg, ${ORANGE}, #E28B0D)`,
              color: NAVY,
              fontWeight: 900,
              fontSize: 20,
            }}
          >
            Y
          </div>
          <div>
            <div style={{ color: NAVY, fontWeight: 800, fontSize: 15 }}>
              YUDO OT
            </div>
            <div
              style={{
                marginTop: 2,
                color: MID,
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: 1.15,
              }}
            >
              PLATFORM CONTROL
            </div>
          </div>
        </div>
        <h1 style={{ margin: 0, color: DARK, fontSize: 22, fontWeight: 800 }}>
          Administrator sign in
        </h1>
        <p style={{ margin: "7px 0 22px", color: MID, fontSize: 13 }}>
          Restricted area. Use the platform superuser credentials issued to your
          administrator account.
        </p>
        <form
          onSubmit={(event) => void handleSubmit(event)}
          style={{ display: "grid", gap: 14 }}
        >
          <label style={{ display: "grid", gap: 6, color: MID, fontSize: 13 }}>
            Email or username
            <input
              name="email"
              autoComplete="username"
              required
              style={{
                width: "100%",
                border: `1px solid #D1D5DB`,
                borderRadius: 6,
                padding: "10px 12px",
                font: "inherit",
                color: DARK,
              }}
            />
          </label>
          <label style={{ display: "grid", gap: 6, color: MID, fontSize: 13 }}>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              style={{
                width: "100%",
                border: `1px solid #D1D5DB`,
                borderRadius: 6,
                padding: "10px 12px",
                font: "inherit",
                color: DARK,
              }}
            />
          </label>
          {error ? (
            <p
              role="alert"
              style={{
                margin: 0,
                border: "1px solid #FECACA",
                borderRadius: 8,
                background: "#FEF2F2",
                color: RED,
                padding: "10px 12px",
                fontSize: 13,
              }}
            >
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              border: "none",
              borderRadius: 8,
              background: isSubmitting ? "#D9A24A" : ORANGE,
              color: "#fff",
              padding: "12px 20px",
              fontWeight: 700,
              cursor: isSubmitting ? "wait" : "pointer",
              font: "inherit",
              fontSize: 14,
            }}
          >
            {isSubmitting ? "Verifying credentials…" : "Open admin console"}
          </button>
        </form>
        <p
          style={{
            margin: "18px 0 0",
            color: MID,
            fontSize: 11,
            lineHeight: 1.6,
            textAlign: "center",
          }}
        >
          This page is not linked anywhere on the public site. Sessions opened
          here can manage every registered account and marketplace listing.
        </p>
      </section>
    </div>
  );
}
