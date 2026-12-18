// ─── Yudo OT — Tenant Dashboard ───────────────────────────────────────────────
// The tenant's home base. NOT a management console — focused on exactly what
// a tenant needs:
//   1. Booking requests + their confirmation status (from the database).
//   2. Vacant rooms currently available to book.
//   3. WhatsApp community + grievance submission (landlord/manager sees them
//      as live notifications in their dashboard).
import { useEffect, useState } from "react";
import {
  fetchMyBookings,
  fetchMyGrievances,
  fetchProperties,
  submitGrievance,
  submitBookingRequest,
  submitPropertyReview,
  GRIEVANCE_CATEGORIES,
  type AuthUser,
  type Grievance,
  type PropertyListing,
  type TenantBooking,
} from "./api/propertyApi";
import {
  fetchMyLeases,
  payRentViaMpesa,
  fetchMpesaPaymentStatus,
  type Lease,
} from "./api/leasesApi";

const NAVY = "#1B2857";
const ORANGE = "#F5A323";
const DARK = "#111827";
const MID = "#4B5563";
const LIGHT = "#9CA3AF";
const LINE = "#E5E7EB";
const GREEN = "#10B981";
const AMBER = "#F59E0B";
const BLUE = "#3B82F6";
const RED = "#EF4444";
const WA_GREEN = "#25D366";

const WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/yudo-ot-tenants-community";

const STATUS_COLORS: Record<string, string> = {
  pending: AMBER,
  viewing: BLUE,
  approved: GREEN,
  rejected: RED,
};

const CATEGORY_EMOJI: Record<string, string> = {
  maintenance: "🔧",
  water: "💧",
  electricity: "⚡",
  security: "🛡️",
  noise: "🔊",
  other: "📝",
};

function StatusBadge({ s }: { s: string }) {
  const color = STATUS_COLORS[s] ?? MID;
  return (
    <span
      style={{
        display: "inline-block",
        background: color + "1A",
        color,
        border: `1px solid ${color}44`,
        borderRadius: 20,
        padding: "2px 10px",
        fontSize: 11,
        fontWeight: 600,
        textTransform: "capitalize",
      }}
    >
      {s}
    </span>
  );
}

const card: React.CSSProperties = {
  background: "#fff",
  border: "1px solid #E8ECF4",
  borderRadius: 18,
  padding: 20,
  boxShadow: "0 8px 24px rgba(27,40,87,0.04)",
};

export type TenantDashboardTab = "vacant" | "bookings" | "leases" | "community";

export const TENANT_DASHBOARD_PATHS: Record<TenantDashboardTab, string> = {
  vacant: "/tenant/dashboard",
  bookings: "/tenant/bookings",
  leases: "/tenant/leases",
  community: "/tenant/community",
};

export function tenantDashboardTabFromPath(
  pathname: string,
): TenantDashboardTab | null {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  if (normalizedPath === TENANT_DASHBOARD_PATHS.vacant) return "vacant";
  if (normalizedPath === TENANT_DASHBOARD_PATHS.bookings) return "bookings";
  if (normalizedPath === TENANT_DASHBOARD_PATHS.leases) return "leases";
  if (normalizedPath === TENANT_DASHBOARD_PATHS.community) return "community";
  return null;
}

export function isTenantDashboardPath(pathname: string): boolean {
  return tenantDashboardTabFromPath(pathname) !== null;
}

export default function TenantDashboard({
  user,
  onSignOut,
}: {
  user: AuthUser;
  onSignOut: () => void;
}) {
  const [tab, setTab] = useState<TenantDashboardTab>(
    () => tenantDashboardTabFromPath(window.location.pathname) ?? "vacant",
  );
  const [bookings, setBookings] = useState<TenantBooking[] | null>(null);
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [vacant, setVacant] = useState<PropertyListing[]>([]);
  const [error, setError] = useState("");
  const [bookingProperty, setBookingProperty] =
    useState<PropertyListing | null>(null);
  const [bookingError, setBookingError] = useState("");
  const [bookingNotice, setBookingNotice] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  // Leases (rent ledger)
  const [leases, setLeases] = useState<Lease[] | null>(null);

  // M-Pesa STK push flow
  const [mpesaLease, setMpesaLease] = useState<Lease | null>(null);
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [mpesaBusy, setMpesaBusy] = useState(false);
  const [mpesaMsg, setMpesaMsg] = useState("");
  const [mpesaErr, setMpesaErr] = useState("");

  // Grievance form
  const [gCategory, setGCategory] = useState<string>("maintenance");
  const [gSubject, setGSubject] = useState("");
  const [gMessage, setGMessage] = useState("");
  const [gSending, setGSending] = useState(false);
  const [gFlash, setGFlash] = useState("");

  const navigateToTab = (nextTab: TenantDashboardTab) => {
    setTab(nextTab);
    const nextPath = TENANT_DASHBOARD_PATHS[nextTab];
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
    }
  };

  useEffect(() => {
    const syncTabWithLocation = () => {
      const nextTab = tenantDashboardTabFromPath(window.location.pathname);
      if (nextTab) setTab(nextTab);
    };
    window.addEventListener("popstate", syncTabWithLocation);
    return () => window.removeEventListener("popstate", syncTabWithLocation);
  }, []);

  useEffect(() => {
    fetchMyBookings()
      .then(setBookings)
      .catch((e: unknown) =>
        setError(
          e instanceof Error ? e.message : "Could not load your bookings.",
        ),
      )
    fetchMyLeases()
      .then(setLeases)
      .catch(() => setLeases([]));
    fetchMyGrievances()
      .then(setGrievances)
      .catch(() => undefined);
    fetchProperties(
      {
        county: "All Counties",
        town: "All Towns",
        locality: "",
        type: "All Types",
        room: "Any Rooms",
        budget: "Any Budget",
        query: "",
      },
      new AbortController().signal,
    )
      .then((all) => setVacant((all ?? []).filter((p) => p.available)))
      .catch(() => undefined);
  }, []);

  const approved = (bookings ?? []).filter(
    (b) => b.status === "approved",
  ).length;
  const pending = (bookings ?? []).filter((b) => b.status === "pending").length;

  const handleGrievance = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!gSubject.trim() || !gMessage.trim()) return;
    setGSending(true);
    setGFlash("");
    setError("");
    try {
      const created = await submitGrievance({
        subject: gSubject.trim(),
        message: gMessage.trim(),
        category: gCategory,
      });
      setGrievances((prev) => [created, ...prev]);
      setGFlash(
        "Grievance submitted — the landlord/manager has been notified and will attend to it promptly.",
      );
      setGSubject("");
      setGMessage("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit grievance.");
    } finally {
      setGSending(false);
    }
  };

  const startMpesaPoll = (paymentId: number, leaseId: number) => {
    const started = Date.now();
    const timer = window.setInterval(async () => {
      try {
        const st = await fetchMpesaPaymentStatus(paymentId);
        if (st.status === "paid") {
          window.clearInterval(timer);
          setMpesaMsg(`Payment confirmed! Receipt: ${st.receipt || "—"}.`);
          setMpesaLease(null);
          fetchMyLeases().then(setLeases).catch(() => undefined);
        } else if (st.status === "failed") {
          window.clearInterval(timer);
          setMpesaErr(st.result_desc || "The M-Pesa payment failed or was cancelled.");
          setMpesaBusy(false);
        } else if (Date.now() - started > 90_000) {
          window.clearInterval(timer);
          setMpesaErr("The payment request timed out. If you entered your PIN, check My lease & rent later.");
          setMpesaBusy(false);
        }
      } catch {
        // keep polling through transient errors
      }
    }, 4000);
    void leaseId;
  };

  const handleMpesaPay = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!mpesaLease || !mpesaPhone.trim()) return;
    setMpesaBusy(true);
    setMpesaMsg("");
    setMpesaErr("");
    try {
      const res = await payRentViaMpesa(mpesaLease.id, mpesaPhone.trim());
      setMpesaMsg(res.message);
      startMpesaPoll(res.payment_id, mpesaLease.id);
    } catch (e) {
      setMpesaErr(e instanceof Error ? e.message : "Could not start the M-Pesa payment.");
      setMpesaBusy(false);
    }
  };

  const handleBookingRequest = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!bookingProperty) return;
    const formData = new FormData(event.currentTarget);
    setBookingSubmitting(true);
    setBookingError("");
    setBookingNotice("");
    try {
      await submitBookingRequest({
        propertyId: bookingProperty.id,
        phone: String(formData.get("phone") ?? ""),
        moveInDate: String(formData.get("moveInDate") ?? ""),
        message: String(formData.get("message") ?? ""),
      });
      setBookingProperty(null);
      setBookingNotice("Your booking request has been sent to the landlord.");
      try {
        setBookings(await fetchMyBookings());
      } catch {
        setError(
          "Your booking request was sent, but the booking list could not be refreshed. Reload the dashboard to see it.",
        );
      }
    } catch (requestError) {
      setBookingError(
        requestError instanceof Error
          ? requestError.message
          : "Could not send your request. Please try again.",
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const tabs = [
    {
      id: "vacant",
      label: "Find a home",
      description: "Browse available places",
      icon: "⌂",
      badge: vacant.length,
    },
    {
      id: "bookings",
      label: "My bookings",
      description: "Track your requests",
      icon: "▤",
      badge: pending,
    },
    {
      id: "leases",
      label: "My lease & rent",
      description: "Your tenancy and payments",
      icon: "₽",
      badge: 0,
    },
    {
      id: "community",
      label: "Community & support",
      description: "Get help and updates",
      icon: "♡",
      badge: 0,
    },
  ] as const;

  return (
    <div
      className="tenant-dashboard"
      style={{
        minHeight: "100vh",
        background: "#F5F7FB",
        fontFamily: "'Inter', sans-serif",
        color: DARK,
      }}
    >
      <style>{`
        .tenant-topbar {
          position: sticky;
          top: 0;
          z-index: 30;
          height: 76px;
          padding: 0 30px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #fff;
          border-bottom: 1px solid #E9EDF4;
        }
        .tenant-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          color: ${NAVY};
          font-size: 15px;
          font-weight: 800;
          letter-spacing: -0.3px;
        }
        .tenant-brand-mark {
          width: 40px;
          height: 40px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: ${ORANGE};
          color: ${NAVY};
          font-size: 20px;
          font-weight: 900;
          box-shadow: 0 6px 14px rgba(245,163,35,0.24);
        }
        .tenant-topbar-actions {
          display: flex;
          align-items: center;
          gap: 9px;
        }
        .tenant-signout-button {
          border: 1px solid #F3D0D0;
          background: #FFF7F7;
          color: #B42318;
          border-radius: 10px;
          padding: 10px 15px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          transition: background 0.18s, transform 0.18s;
        }
        .tenant-signout-button:hover {
          background: #FEECEC;
          transform: translateY(-1px);
        }
        .tenant-shell {
          display: grid;
          grid-template-columns: 264px minmax(0, 1fr);
          min-height: calc(100vh - 76px);
        }
        .tenant-sidebar {
          position: sticky;
          top: 76px;
          align-self: start;
          height: calc(100vh - 76px);
          display: flex;
          flex-direction: column;
          gap: 28px;
          padding: 26px 16px 18px;
          color: #fff;
          background:
            radial-gradient(circle at 0% 5%, rgba(245,163,35,0.15), transparent 30%),
            linear-gradient(180deg, #1B2857 0%, #17234C 100%);
        }
        .tenant-side-heading {
          padding: 0 12px;
          color: rgba(255,255,255,0.46);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
          text-transform: uppercase;
        }
        .tenant-nav-list {
          display: grid;
          gap: 7px;
        }
        .tenant-nav-item {
          width: 100%;
          min-height: 54px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 9px 12px;
          border: 1px solid transparent;
          border-radius: 12px;
          background: transparent;
          color: rgba(255,255,255,0.74);
          text-align: left;
          cursor: pointer;
          transition: background 0.18s, color 0.18s, border-color 0.18s;
        }
        .tenant-nav-item:hover {
          background: rgba(255,255,255,0.08);
          color: #fff;
        }
        .tenant-nav-item.is-active {
          border-color: rgba(255,255,255,0.12);
          background: rgba(255,255,255,0.13);
          color: #fff;
          box-shadow: inset 3px 0 ${ORANGE};
        }
        .tenant-nav-icon {
          width: 34px;
          height: 34px;
          flex: 0 0 34px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          background: rgba(255,255,255,0.08);
          color: ${ORANGE};
          font-size: 20px;
          line-height: 1;
        }
        .tenant-nav-item.is-active .tenant-nav-icon {
          background: ${ORANGE};
          color: ${NAVY};
        }
        .tenant-nav-label {
          display: block;
          font-size: 13px;
          font-weight: 700;
        }
        .tenant-nav-description {
          display: block;
          margin-top: 3px;
          color: rgba(255,255,255,0.5);
          font-size: 10px;
        }
        .tenant-nav-badge {
          margin-left: auto;
          min-width: 22px;
          padding: 3px 6px;
          border-radius: 20px;
          background: rgba(255,255,255,0.13);
          color: #fff;
          text-align: center;
          font-size: 10px;
          font-weight: 800;
        }
        .tenant-sidebar-spacer { flex: 1; }
        .tenant-side-help {
          padding: 15px;
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 14px;
          background: rgba(255,255,255,0.07);
        }
        .tenant-side-help-title {
          margin-bottom: 6px;
          font-size: 12px;
          font-weight: 800;
        }
        .tenant-side-help-copy {
          margin-bottom: 12px;
          color: rgba(255,255,255,0.62);
          font-size: 11px;
          line-height: 1.55;
        }
        .tenant-side-help a {
          color: #FFD58A;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }
        .tenant-profile {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px 8px 0;
          border-top: 1px solid rgba(255,255,255,0.12);
        }
        .tenant-avatar {
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: ${ORANGE};
          color: ${NAVY};
          font-size: 13px;
          font-weight: 900;
        }
        .tenant-profile-name {
          overflow: hidden;
          color: #fff;
          font-size: 12px;
          font-weight: 700;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .tenant-profile-email {
          overflow: hidden;
          margin-top: 3px;
          color: rgba(255,255,255,0.55);
          font-size: 10px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .tenant-main {
          width: 100%;
          max-width: 1500px;
          min-width: 0;
          margin: 0 auto;
          padding: 34px clamp(22px, 4vw, 58px) 56px;
        }
        .tenant-welcome {
          position: relative;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 28px 32px;
          border: 1px solid #F3E8D4;
          border-radius: 22px;
          background: linear-gradient(112deg, #FFF 0%, #FFF9EF 64%, #FFF3D9 100%);
          box-shadow: 0 12px 30px rgba(27,40,87,0.045);
        }
        .tenant-welcome::after {
          content: "⌂";
          position: absolute;
          right: 42px;
          bottom: -56px;
          color: rgba(245,163,35,0.13);
          font-size: 190px;
          line-height: 1;
          pointer-events: none;
        }
        .tenant-welcome-copy { position: relative; z-index: 1; }
        .tenant-eyebrow {
          margin-bottom: 8px;
          color: #B7791F;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.3px;
          text-transform: uppercase;
        }
        .tenant-welcome h1 {
          color: ${NAVY};
          font-size: clamp(23px, 3vw, 31px);
          font-weight: 850;
          letter-spacing: -0.8px;
        }
        .tenant-welcome p {
          margin-top: 8px;
          color: ${MID};
          font-size: 13px;
          line-height: 1.6;
        }
        .tenant-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin: 20px 0 30px;
        }
        .tenant-stat-card {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          padding: 17px;
          border: 1px solid #E8ECF4;
          border-radius: 15px;
          background: #fff;
          box-shadow: 0 6px 18px rgba(27,40,87,0.035);
        }
        .tenant-stat-icon {
          width: 40px;
          height: 40px;
          flex: 0 0 40px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          font-size: 18px;
        }
        .tenant-stat-label {
          color: ${MID};
          font-size: 10px;
          line-height: 1.35;
        }
        .tenant-stat-value {
          margin-top: 4px;
          font-size: 20px;
          font-weight: 850;
          letter-spacing: -0.4px;
        }
        .tenant-section-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 16px;
        }
        .tenant-section-heading h2 {
          color: ${DARK};
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.4px;
        }
        .tenant-section-heading p {
          margin-top: 5px;
          color: ${MID};
          font-size: 12px;
        }
        .tenant-property-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 18px;
        }
        .tenant-property-card {
          overflow: hidden;
          border: 1px solid #E8ECF4;
          border-radius: 17px;
          background: #fff;
          box-shadow: 0 8px 24px rgba(27,40,87,0.055);
          transition: transform 0.18s, box-shadow 0.18s;
        }
        .tenant-property-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 15px 32px rgba(27,40,87,0.11);
        }
        .tenant-property-image {
          width: 100%;
          height: 170px;
          display: block;
          object-fit: cover;
        }
        .tenant-table-scroll {
          width: 100%;
          overflow-x: auto;
        }
        .tenant-bookings-table { min-width: 600px; }
        .tenant-bookings-table th {
          background: #F8FAFD;
          color: #78839A;
          font-size: 10px;
          letter-spacing: 0.6px;
          text-transform: uppercase;
        }
        .tenant-bookings-table tbody tr:hover { background: #FAFBFE; }
        @media (max-width: 1050px) {
          .tenant-shell { grid-template-columns: 224px minmax(0, 1fr); }
          .tenant-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 760px) {
          .tenant-shell { grid-template-columns: minmax(0, 1fr); }
          .tenant-sidebar {
            top: 76px;
            height: auto;
            z-index: 22;
            gap: 10px;
            padding: 12px 14px;
            box-shadow: 0 8px 20px rgba(27,40,87,0.12);
          }
          .tenant-sidebar-brand, .tenant-side-heading, .tenant-side-help,
          .tenant-profile, .tenant-sidebar-spacer { display: none; }
          .tenant-nav-list {
            display: flex;
            gap: 8px;
            overflow-x: auto;
            scrollbar-width: none;
          }
          .tenant-nav-list::-webkit-scrollbar { display: none; }
          .tenant-nav-item {
            width: auto;
            min-height: 44px;
            flex: 0 0 auto;
            padding: 6px 10px;
          }
          .tenant-nav-icon { width: 30px; height: 30px; flex-basis: 30px; }
          .tenant-nav-description { display: none; }
          .tenant-nav-badge { margin-left: 2px; }
          .tenant-main { padding-top: 24px; }
        }
        @media (max-width: 540px) {
          .tenant-topbar { height: 66px; padding: 0 16px; }
          .tenant-sidebar { top: 66px; }
          .tenant-brand-mark { width: 36px; height: 36px; }
          .tenant-signout-button { padding: 9px 11px; font-size: 12px; }
          .tenant-topbar-actions { gap: 6px; }
          .tenant-welcome { align-items: flex-start; padding: 23px 20px; }
          .tenant-welcome::after { right: 10px; font-size: 145px; }
          .tenant-welcome p { max-width: 260px; }
          .tenant-stats-grid { gap: 9px; margin: 14px 0 24px; }
          .tenant-stat-card { gap: 9px; padding: 12px 10px; }
          .tenant-stat-icon { width: 34px; height: 34px; flex-basis: 34px; font-size: 16px; }
          .tenant-stat-label { font-size: 9px; }
          .tenant-stat-value { font-size: 18px; }
          .tenant-main { padding: 20px 14px 40px; }
          .tenant-property-grid { grid-template-columns: minmax(0, 1fr); }
        }
        @media (max-width: 380px) {
          .tenant-brand-subtitle { display: none; }
        }
      `}</style>

      {/* Header */}
      <header className="tenant-topbar">
        <div className="tenant-brand">
          <div className="tenant-brand-mark">Y</div>
          <div>
            <div>Yudo OT</div>
            <div
              className="tenant-brand-subtitle"
              style={{ color: MID, fontSize: 10, fontWeight: 600 }}
            >
              TENANT PORTAL
            </div>
          </div>
        </div>
        <div className="tenant-topbar-actions">
          <button
            type="button"
            className="tenant-signout-button"
            onClick={onSignOut}
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="tenant-shell">
        <aside className="tenant-sidebar">
          <div className="tenant-sidebar-brand">
            <div className="tenant-side-heading">Your space</div>
          </div>
          <nav aria-label="Tenant dashboard">
            <div className="tenant-nav-list">
              {tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`tenant-nav-item${
                    tab === item.id ? " is-active" : ""
                  }`}
                  onClick={() => navigateToTab(item.id)}
                  aria-current={tab === item.id ? "page" : undefined}
                >
                  <span className="tenant-nav-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>
                    <span className="tenant-nav-label">{item.label}</span>
                    <span className="tenant-nav-description">
                      {item.description}
                    </span>
                  </span>
                  {item.badge > 0 ? (
                    <span className="tenant-nav-badge">{item.badge}</span>
                  ) : null}
                </button>
              ))}
            </div>
          </nav>
          <div className="tenant-sidebar-spacer" />
          <div className="tenant-side-help">
            <div className="tenant-side-help-title">Need a hand?</div>
            <p className="tenant-side-help-copy">
              Connect with the tenant community for updates and support.
            </p>
            <a href={WHATSAPP_GROUP_URL} target="_blank" rel="noreferrer">
              Join the community →
            </a>
          </div>
          <div className="tenant-profile">
            <div className="tenant-avatar">
              {user.name.slice(0, 1).toUpperCase() || "T"}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="tenant-profile-name">{user.name}</div>
              <div className="tenant-profile-email">{user.email}</div>
            </div>
          </div>
        </aside>

        <main className="tenant-main">
          <section className="tenant-welcome">
            <div className="tenant-welcome-copy">
              <div className="tenant-eyebrow">
                Your rental journey, made simple
              </div>
              <h1>Karibu, {user.name} 👋</h1>
              <p>
                Find a place to call home, keep track of your requests, and get
                support whenever you need it.
              </p>
            </div>
          </section>

          <div className="tenant-stats-grid">
            {[
              {
                icon: "▤",
                iconBg: "#EEF2FF",
                label: "Booking requests",
                value: bookings?.length ?? "—",
                color: DARK,
              },
              {
                icon: "◷",
                iconBg: "#FFF7E8",
                label: "Awaiting confirmation",
                value: pending,
                color: AMBER,
              },
              {
                icon: "✓",
                iconBg: "#ECFDF5",
                label: "Confirmed",
                value: approved,
                color: GREEN,
              },
              {
                icon: "⌂",
                iconBg: "#EFF6FF",
                label: "Available homes",
                value: vacant.length,
                color: BLUE,
              },
            ].map((c) => (
              <div key={c.label} className="tenant-stat-card">
                <div
                  className="tenant-stat-icon"
                  style={{ background: c.iconBg, color: c.color }}
                >
                  {c.icon}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="tenant-stat-label">{c.label}</div>
                  <div className="tenant-stat-value" style={{ color: c.color }}>
                    {c.value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="tenant-section-heading">
            <div>
              <div className="tenant-eyebrow">
                {tab === "vacant"
                  ? "Discover"
                  : tab === "bookings"
                    ? "Your activity"
                    : tab === "leases"
                      ? "Your tenancy"
                      : "Stay connected"}
              </div>
              <h2>
                {tab === "vacant"
                  ? "Find a home"
                  : tab === "bookings"
                    ? "My bookings"
                    : tab === "leases"
                      ? "My lease & rent"
                      : "Community & support"}
              </h2>
              <p>
                {tab === "vacant"
                  ? "Explore available homes and send a booking request."
                  : tab === "bookings"
                    ? "Follow the status of your booking requests."
                    : tab === "leases"
                      ? "Your tenancy details and what you've paid so far."
                      : "Raise an issue or connect with the tenant community."}
              </p>
            </div>
            {tab === "vacant" ? (
              <span
                style={{
                  flex: "0 0 auto",
                  borderRadius: 20,
                  background: "#EEF2FF",
                  color: NAVY,
                  padding: "7px 12px",
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                {vacant.length} available
              </span>
            ) : null}
          </div>

          {error ? (
            <p style={{ color: RED, fontSize: 13, marginBottom: 12 }}>
              {error}
            </p>
          ) : null}
          {bookingNotice ? (
            <p
              role="status"
              style={{ color: GREEN, fontSize: 13, marginBottom: 12 }}
            >
              {bookingNotice}
            </p>
          ) : null}

          {/* ── Tab: My lease & rent ── */}
          {tab === "leases" ? (
            leases === null ? (
              <div style={card}>
                <p style={{ color: LIGHT, fontSize: 14 }}>Loading your lease…</p>
              </div>
            ) : leases.length === 0 ? (
              <div style={{ ...card, textAlign: "center", padding: "26px 0", color: MID }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>📜</div>
                <p style={{ fontSize: 14, fontWeight: 600, color: DARK }}>
                  No lease yet
                </p>
                <p style={{ fontSize: 13, marginTop: 6 }}>
                  Once a landlord approves your booking and issues a lease,
                  your tenancy and rent record will appear here.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {leases.map((lease) => (
                  <div key={lease.id} style={card}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 10,
                        marginBottom: 12,
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            color: DARK,
                            fontSize: 16,
                            fontWeight: 700,
                          }}
                        >
                          {lease.property_name}
                        </h3>
                        <p style={{ color: MID, fontSize: 12, marginTop: 3 }}>
                          {lease.start_date}
                          {lease.end_date ? ` → ${lease.end_date}` : " → ongoing"} ·{" "}
                          KSh {lease.monthly_rent.toLocaleString()}/mo
                        </p>
                      </div>
                      <StatusBadge s={lease.status} />
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(150px, 1fr))",
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          background: "#ECFDF5",
                          borderRadius: 12,
                          padding: "12px 14px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 11,
                            color: MID,
                            fontWeight: 600,
                          }}
                        >
                          Total paid
                        </div>
                        <div
                          style={{
                            fontSize: 18,
                            fontWeight: 800,
                            color: GREEN,
                            marginTop: 2,
                          }}
                        >
                          KSh {(lease.total_paid ?? 0).toLocaleString()}
                        </div>
                      </div>
                      <div
                        style={{
                          background: "#FFF7E8",
                          borderRadius: 12,
                          padding: "12px 14px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 11,
                            color: MID,
                            fontWeight: 600,
                          }}
                        >
                          Outstanding (this month's rent)
                        </div>
                        <div
                          style={{
                            fontSize: 18,
                            fontWeight: 800,
                            color: AMBER,
                            marginTop: 2,
                          }}
                        >
                          KSh {(lease.balance ?? 0).toLocaleString()}
                        </div>
                      </div>
                      <div
                        style={{
                          background: "#EFF6FF",
                          borderRadius: 12,
                          padding: "12px 14px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 11,
                            color: MID,
                            fontWeight: 600,
                          }}
                        >
                          Deposit held
                        </div>
                        <div
                          style={{
                            fontSize: 18,
                            fontWeight: 800,
                            color: BLUE,
                            marginTop: 2,
                          }}
                        >
                          KSh {lease.deposit_paid.toLocaleString()}
                        </div>
                      </div>
                    </div>
                    {lease.status === "active" && (lease.balance ?? 0) > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMpesaLease(lease);
                          setMpesaMsg("");
                          setMpesaErr("");
                          setMpesaPhone("");
                        }}
                        style={{
                          marginTop: 14,
                          width: "100%",
                          border: 0,
                          borderRadius: 8,
                          background: "#25D366",
                          color: "#fff",
                          padding: "11px 14px",
                          fontWeight: 700,
                          fontSize: 13,
                          cursor: "pointer",
                        }}
                      >
                        Pay KSh {(lease.balance ?? 0).toLocaleString()} via M-Pesa
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            )
          ) : null}

          {/* ── Tab: My bookings ── */}
          {tab === "bookings" ? (
            <div style={card}>
              <h2
                style={{
                  color: DARK,
                  fontSize: 17,
                  fontWeight: 700,
                  marginBottom: 14,
                }}
              >
                My booking requests
              </h2>
              {bookings === null ? (
                <p style={{ color: LIGHT, fontSize: 14 }}>
                  Loading your requests…
                </p>
              ) : bookings.length === 0 ? (
                <div
                  style={{ textAlign: "center", padding: "26px 0", color: MID }}
                >
                  <div style={{ fontSize: 32, marginBottom: 10 }}>🏠</div>
                  <p style={{ fontSize: 14, fontWeight: 600, color: DARK }}>
                    No booking requests yet
                  </p>
                  <p style={{ fontSize: 13, marginTop: 6 }}>
                    Open the <b>Vacant Rooms</b> tab and request a booking —
                    you'll see its confirmation status here.
                  </p>
                  <button
                    onClick={() => navigateToTab("vacant")}
                    style={{
                      marginTop: 14,
                      background: ORANGE,
                      border: 0,
                      borderRadius: 8,
                      color: "#fff",
                      padding: "10px 20px",
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    View vacant rooms
                  </button>
                </div>
              ) : (
                <div className="tenant-table-scroll">
                  <table
                    className="tenant-bookings-table"
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: 13,
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          color: LIGHT,
                          textAlign: "left",
                          fontSize: 12,
                        }}
                      >
                        <th
                          style={{
                            padding: "8px 10px",
                            borderBottom: `1px solid ${LINE}`,
                          }}
                        >
                          Property
                        </th>
                        <th
                          style={{
                            padding: "8px 10px",
                            borderBottom: `1px solid ${LINE}`,
                          }}
                        >
                          Requested
                        </th>
                        <th
                          style={{
                            padding: "8px 10px",
                            borderBottom: `1px solid ${LINE}`,
                          }}
                        >
                          Move-in
                        </th>
                        <th
                          style={{
                            padding: "8px 10px",
                            borderBottom: `1px solid ${LINE}`,
                          }}
                        >
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map((b) => (
                        <tr key={b.id}>
                          <td
                            style={{
                              padding: "10px",
                              borderBottom: `1px solid ${LINE}`,
                              fontWeight: 600,
                              color: DARK,
                            }}
                          >
                            {b.property_name || "—"}
                          </td>
                          <td
                            style={{
                              padding: "10px",
                              borderBottom: `1px solid ${LINE}`,
                              color: MID,
                            }}
                          >
                            {new Date(b.created_at).toLocaleDateString()}
                          </td>
                          <td
                            style={{
                              padding: "10px",
                              borderBottom: `1px solid ${LINE}`,
                              color: MID,
                            }}
                          >
                            {b.move_in_date || "—"}
                          </td>
                          <td
                            style={{
                              padding: "10px",
                              borderBottom: `1px solid ${LINE}`,
                            }}
                          >
                            <StatusBadge s={b.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {/* ── Tab: Vacant rooms ── */}
          {tab === "vacant" ? (
            <div>
              {vacant.length === 0 ? (
                <div
                  style={{
                    ...card,
                    textAlign: "center",
                    color: MID,
                    fontSize: 14,
                  }}
                >
                  No vacant rooms listed right now — check back soon.
                </div>
              ) : (
                <div className="tenant-property-grid">
                  {vacant.map((p) => (
                    <div key={p.id} className="tenant-property-card">
                      <img
                        className="tenant-property-image"
                        src={p.img}
                        alt={p.name}
                      />
                      <div style={{ padding: 14 }}>
                        <div
                          style={{ fontWeight: 700, color: DARK, fontSize: 14 }}
                        >
                          {p.name}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: MID,
                            margin: "4px 0 8px",
                          }}
                        >
                          📍 {p.location} · {p.beds} bed · {p.baths} bath
                        </div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 800,
                              color: NAVY,
                              fontSize: 14,
                            }}
                          >
                            KSh {p.price.toLocaleString()}
                            <span
                              style={{
                                fontSize: 11,
                                color: LIGHT,
                                fontWeight: 500,
                              }}
                            >
                              {" "}
                              /mo
                            </span>
                          </span>
                          <span
                            style={{
                              fontSize: 11,
                              color: GREEN,
                              fontWeight: 700,
                            }}
                          >
                            ● Vacant
                          </span>
                        </div>
                        {p.is_verified_tenant ? (
                          <button
                            type="button"
                            onClick={() => {
                              const rating = window.prompt(
                                `Rate ${p.name} from 1 to 5 stars:`,
                              );
                              if (!rating) return;
                              const comment = window.prompt(
                                "Leave a short comment (optional):",
                                "",
                              );
                              submitPropertyReview(Number(p.id), {
                                rating: Number(rating),
                                comment: comment ?? "",
                              })
                                .then(() =>
                                  setBookingNotice(
                                    "Thanks! Your verified review has been posted.",
                                  ),
                                )
                                .catch((e: unknown) =>
                                  setError(
                                    e instanceof Error
                                      ? e.message
                                      : "Could not post review.",
                                  ),
                                );
                            }}
                            style={{
                              width: "100%",
                              marginTop: 8,
                              border: `1px solid ${NAVY}`,
                              borderRadius: 8,
                              background: "#fff",
                              color: NAVY,
                              padding: "9px 14px",
                              fontWeight: 700,
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            ★ Leave a verified review
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            setBookingError("");
                            setBookingNotice("");
                            setBookingProperty(p);
                          }}
                          style={{
                            width: "100%",
                            marginTop: p.is_verified_tenant ? 8 : 14,
                            border: 0,
                            borderRadius: 8,
                            background: ORANGE,
                            color: "#fff",
                            padding: "10px 14px",
                            fontWeight: 700,
                            fontSize: 13,
                            cursor: "pointer",
                          }}
                        >
                          Request booking
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p style={{ color: LIGHT, fontSize: 12, marginTop: 12 }}>
                Choose a vacant property to send a booking request. You can
                track its status under My Bookings.
              </p>
            </div>
          ) : null}

          {/* ── Tab: Community & grievances ── */}
          {tab === "community" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* WhatsApp community */}
              <div style={{ ...card, border: `2px solid ${WA_GREEN}55` }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: 10,
                  }}
                >
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: WA_GREEN,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 20,
                    }}
                  >
                    💬
                  </div>
                  <div>
                    <h2 style={{ color: DARK, fontSize: 16, fontWeight: 700 }}>
                      Yudo OT Tenants WhatsApp Community
                    </h2>
                    <p style={{ color: MID, fontSize: 13 }}>
                      Share grievances, updates and neighbourhood news — the
                      landlord and property managers are in the group and
                      respond promptly.
                    </p>
                  </div>
                </div>
                <a
                  href={WHATSAPP_GROUP_URL}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-block",
                    background: WA_GREEN,
                    color: "#fff",
                    borderRadius: 10,
                    padding: "10px 20px",
                    fontWeight: 700,
                    fontSize: 13,
                    textDecoration: "none",
                  }}
                >
                  Join the WhatsApp group →
                </a>
              </div>

              {/* Grievance form */}
              <div style={card}>
                <h2
                  style={{
                    color: DARK,
                    fontSize: 17,
                    fontWeight: 700,
                    marginBottom: 6,
                  }}
                >
                  Raise a grievance
                </h2>
                <p style={{ color: MID, fontSize: 13, marginBottom: 14 }}>
                  Submitting here sends an instant notification to the
                  landlord/property manager's dashboard.
                </p>
                {gFlash ? (
                  <p style={{ color: GREEN, fontSize: 13, marginBottom: 12 }}>
                    {gFlash}
                  </p>
                ) : null}
                <form
                  onSubmit={(e) => void handleGrievance(e)}
                  style={{ display: "grid", gap: 12 }}
                >
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {GRIEVANCE_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setGCategory(cat)}
                        style={{
                          background: gCategory === cat ? NAVY : "#fff",
                          color: gCategory === cat ? "#fff" : MID,
                          border: `1px solid ${LINE}`,
                          borderRadius: 20,
                          padding: "6px 14px",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {CATEGORY_EMOJI[cat]} {cat}
                      </button>
                    ))}
                  </div>
                  <input
                    value={gSubject}
                    onChange={(e) => setGSubject(e.target.value)}
                    placeholder="Subject — e.g. 'No water since Tuesday'"
                    required
                    style={{
                      border: `1px solid ${LINE}`,
                      borderRadius: 8,
                      padding: "10px 14px",
                      fontSize: 14,
                      fontFamily: "'Inter', sans-serif",
                      outline: "none",
                    }}
                  />
                  <textarea
                    value={gMessage}
                    onChange={(e) => setGMessage(e.target.value)}
                    placeholder="Describe the issue…"
                    required
                    rows={4}
                    style={{
                      border: `1px solid ${LINE}`,
                      borderRadius: 8,
                      padding: "10px 14px",
                      fontSize: 14,
                      fontFamily: "'Inter', sans-serif",
                      outline: "none",
                      resize: "vertical",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={gSending}
                    style={{
                      background: ORANGE,
                      border: 0,
                      borderRadius: 8,
                      color: "#fff",
                      padding: "11px 18px",
                      fontWeight: 700,
                      fontSize: 14,
                      cursor: gSending ? "wait" : "pointer",
                      justifySelf: "start",
                    }}
                  >
                    {gSending ? "Sending…" : "Send grievance"}
                  </button>
                </form>
              </div>

              {/* Previous grievances */}
              <div style={card}>
                <h2
                  style={{
                    color: DARK,
                    fontSize: 17,
                    fontWeight: 700,
                    marginBottom: 14,
                  }}
                >
                  My grievances
                </h2>
                {grievances.length === 0 ? (
                  <p style={{ color: LIGHT, fontSize: 14 }}>
                    Nothing raised yet — that's a good sign 🙂
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {grievances.map((g) => (
                      <div
                        key={g.id}
                        style={{
                          border: `1px solid ${LINE}`,
                          borderRadius: 10,
                          padding: 14,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 6,
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 700,
                              color: DARK,
                              fontSize: 13,
                            }}
                          >
                            {CATEGORY_EMOJI[g.category] ?? "📝"} {g.subject}
                          </span>
                          <StatusBadge
                            s={g.status === "in_review" ? "viewing" : g.status}
                          />
                        </div>
                        <p style={{ color: MID, fontSize: 13, margin: 0 }}>
                          {g.message}
                        </p>
                        <div
                          style={{ fontSize: 11, color: LIGHT, marginTop: 6 }}
                        >
                          {new Date(g.created_at).toLocaleString()}
                        </div>
                        {g.response ? (
                          <div
                            style={{
                              marginTop: 8,
                              background: "#F0FDF4",
                              border: `1px solid ${GREEN}33`,
                              borderRadius: 8,
                              padding: 10,
                              fontSize: 13,
                              color: "#065F46",
                            }}
                          >
                            <b>Landlord response:</b> {g.response}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </main>
      </div>
      {bookingProperty ? (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setBookingProperty(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 510,
            background: "rgba(17,24,39,0.68)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Booking request"
            style={{
              width: "min(520px, 100%)",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: 12,
              padding: 28,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16,
                marginBottom: 20,
              }}
            >
              <div>
                <h2 style={{ color: NAVY, fontSize: 22 }}>Request to book</h2>
                <p style={{ color: MID, fontSize: 14, marginTop: 6 }}>
                  {bookingProperty.name} · KSh{" "}
                  {bookingProperty.price.toLocaleString()} / month
                </p>
                <p style={{ color: LIGHT, fontSize: 12, marginTop: 4 }}>
                  Signed in as {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingProperty(null)}
                aria-label="Close booking request"
                style={{
                  border: `1px solid ${LINE}`,
                  background: "#fff",
                  borderRadius: 8,
                  padding: "7px 10px",
                  cursor: "pointer",
                  color: MID,
                }}
              >
                Close
              </button>
            </div>
            <form
              onSubmit={(event) => void handleBookingRequest(event)}
              style={{ display: "grid", gap: 14 }}
            >
              <label
                style={{ display: "grid", gap: 6, color: MID, fontSize: 13 }}
              >
                Phone number
                <input
                  name="phone"
                  type="tel"
                  required
                  style={{
                    width: "100%",
                    border: `1px solid ${LINE}`,
                    borderRadius: 6,
                    padding: "10px 12px",
                    font: "inherit",
                    color: DARK,
                  }}
                />
              </label>
              <label
                style={{ display: "grid", gap: 6, color: MID, fontSize: 13 }}
              >
                Preferred move-in date
                <input
                  name="moveInDate"
                  type="date"
                  required
                  style={{
                    width: "100%",
                    border: `1px solid ${LINE}`,
                    borderRadius: 6,
                    padding: "10px 12px",
                    font: "inherit",
                    color: DARK,
                  }}
                />
              </label>
              <label
                style={{ display: "grid", gap: 6, color: MID, fontSize: 13 }}
              >
                Message to landlord (optional)
                <textarea
                  name="message"
                  rows={3}
                  style={{
                    width: "100%",
                    border: `1px solid ${LINE}`,
                    borderRadius: 6,
                    padding: "10px 12px",
                    font: "inherit",
                    color: DARK,
                    resize: "vertical",
                  }}
                />
              </label>
              {bookingError ? (
                <p role="alert" style={{ color: RED, fontSize: 13 }}>
                  {bookingError}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={bookingSubmitting}
                style={{
                  border: 0,
                  borderRadius: 8,
                  background: bookingSubmitting ? LIGHT : ORANGE,
                  color: "#fff",
                  padding: "12px 20px",
                  fontWeight: 700,
                  cursor: bookingSubmitting ? "wait" : "pointer",
                }}
              >
                {bookingSubmitting
                  ? "Sending request..."
                  : "Send booking request"}
              </button>
            </form>
          </section>
        </div>
      ) : null}

      {mpesaLease ? (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !mpesaBusy)
              setMpesaLease(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 510,
            background: "rgba(17,24,39,0.68)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Pay rent via M-Pesa"
            style={{
              width: "min(460px, 100%)",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: 12,
              padding: 28,
            }}
          >
            <h2 style={{ color: NAVY, fontSize: 20, marginBottom: 6 }}>
              Pay rent via M-Pesa
            </h2>
            <p style={{ color: MID, fontSize: 13, marginBottom: 18 }}>
              {mpesaLease.property_name} · KSh{" "}
              {(mpesaLease.balance ?? 0).toLocaleString()} — an STK push prompt
              will pop up on your phone.
            </p>
            {mpesaMsg ? (
              <p role="status" style={{ color: GREEN, fontSize: 13, marginBottom: 12 }}>
                {mpesaMsg}
              </p>
            ) : null}
            {mpesaErr ? (
              <p role="alert" style={{ color: RED, fontSize: 13, marginBottom: 12 }}>
                {mpesaErr}
              </p>
            ) : null}
            {!mpesaMsg ? (
              <form
                onSubmit={(event) => void handleMpesaPay(event)}
                style={{ display: "grid", gap: 14 }}
              >
                <label style={{ display: "grid", gap: 6, color: MID, fontSize: 13 }}>
                  M-Pesa phone number
                  <input
                    value={mpesaPhone}
                    onChange={(e) => setMpesaPhone(e.target.value)}
                    type="tel"
                    placeholder="0712 345 678"
                    required
                    style={{
                      width: "100%",
                      border: `1px solid ${LINE}`,
                      borderRadius: 6,
                      padding: "10px 12px",
                      font: "inherit",
                      color: DARK,
                    }}
                  />
                </label>
                <button
                  type="submit"
                  disabled={mpesaBusy}
                  style={{
                    border: 0,
                    borderRadius: 8,
                    background: mpesaBusy ? LIGHT : WA_GREEN,
                    color: "#fff",
                    padding: "12px 20px",
                    fontWeight: 700,
                    cursor: mpesaBusy ? "wait" : "pointer",
                  }}
                >
                  {mpesaBusy ? "Waiting for confirmation…" : "Send STK push"}
                </button>
              </form>
            ) : null}
            <button
              type="button"
              onClick={() => setMpesaLease(null)}
              style={{
                marginTop: 12,
                border: `1px solid ${LINE}`,
                background: "#fff",
                borderRadius: 8,
                padding: "9px 16px",
                cursor: "pointer",
                color: MID,
                fontWeight: 600,
              }}
            >
              {mpesaBusy ? "Close (payment continues)" : "Cancel"}
            </button>
          </section>
        </div>
      ) : null}
    </div>
  );
}
