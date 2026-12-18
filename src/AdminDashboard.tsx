// ─── Yudo OT — Admin Dashboard ────────────────────────────────────────────────
// Shown only to Django superusers. Lists every registered account and lets
// the admin change roles, activate/deactivate, and delete users.
import { useEffect, useState } from "react";
import {
  deleteUserAccount,
  listAllUsers,
  signOut,
  updateUserRole,
  type AdminUser,
  type AuthUser,
  type UserRole,
} from "./api/propertyApi";
import AdminPropertyReview from "./AdminPropertyReview";

const NAVY = "#1B2857";
const ORANGE = "#F5A323";
const DARK = "#111827";
const MID = "#4B5563";
const LIGHT = "#9CA3AF";
const LINE = "#E5E7EB";
const GREEN = "#10B981";
const BLUE = "#3B82F6";
const RED = "#EF4444";
const AMBER = "#F59E0B";

const ROLES: UserRole[] = [
  "tenant",
  "landlord",
  "caretaker",
  "property_manager",
];

const ADMIN_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "User management" },
  { id: "properties", label: "Listing verification" },
] as const;

export const ADMIN_DASHBOARD_PATHS = {
  overview: "/admin/dashboard",
  users: "/admin/users",
  properties: "/admin/properties",
} as const;

export type AdminDashboardSection = keyof typeof ADMIN_DASHBOARD_PATHS;

export function adminDashboardSectionFromPath(
  pathname: string,
): AdminDashboardSection | null {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  switch (normalizedPath) {
    case ADMIN_DASHBOARD_PATHS.overview:
      return "overview";
    case ADMIN_DASHBOARD_PATHS.users:
      return "users";
    case ADMIN_DASHBOARD_PATHS.properties:
      return "properties";
    default:
      return null;
  }
}

export function isAdminDashboardPath(pathname: string): boolean {
  return adminDashboardSectionFromPath(pathname) !== null;
}

function AdminSectionIcon({ section }: { section: AdminDashboardSection }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {section === "overview" ? (
        <>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </>
      ) : section === "users" ? (
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      ) : (
        <>
          <path d="M4 5h16v15H4z" />
          <path d="m8 12 2.5 2.5L16 9" />
          <path d="M8 3v4M16 3v4" />
        </>
      )}
    </svg>
  );
}

const ROLE_COLORS: Record<string, string> = {
  tenant: BLUE,
  landlord: GREEN,
  caretaker: AMBER,
  property_manager: NAVY,
};

function RoleBadge({ role }: { role: string }) {
  const color = ROLE_COLORS[role] ?? MID;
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
        whiteSpace: "nowrap",
      }}
    >
      {role.replace("_", " ")}
    </span>
  );
}

export default function AdminDashboard({
  user,
  onSignOut,
}: {
  user: AuthUser;
  onSignOut: () => void;
}) {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [flash, setFlash] = useState("");
  const [section, setSection] = useState<AdminDashboardSection>(
    () => adminDashboardSectionFromPath(window.location.pathname) ?? "overview",
  );

  const navigateToSection = (nextSection: AdminDashboardSection) => {
    setSection(nextSection);
    const nextPath = ADMIN_DASHBOARD_PATHS[nextSection];
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
    }
  };

  useEffect(() => {
    const syncSectionWithLocation = () => {
      const nextSection = adminDashboardSectionFromPath(
        window.location.pathname,
      );
      if (nextSection) setSection(nextSection);
    };
    window.addEventListener("popstate", syncSectionWithLocation);
    return () =>
      window.removeEventListener("popstate", syncSectionWithLocation);
  }, []);

  const load = (q = "") => {
    listAllUsers(q)
      .then(setUsers)
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Could not load users."),
      );
  };

  useEffect(() => {
    load();
  }, []);

  const patch = async (
    u: AdminUser,
    changes: { role?: string; is_active?: boolean },
  ) => {
    setBusyId(u.id);
    setError("");
    setFlash("");
    try {
      const updated = await updateUserRole(u.id, changes);
      setUsers((prev) =>
        (prev ?? []).map((row) => (row.id === updated.id ? updated : row)),
      );
      setFlash(`Updated ${updated.email}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (u: AdminUser) => {
    if (
      !window.confirm(
        `Delete the account for ${u.email}? This cannot be undone.`,
      )
    )
      return;
    setBusyId(u.id);
    setError("");
    setFlash("");
    try {
      await deleteUserAccount(u.id);
      setUsers((prev) => (prev ?? []).filter((row) => row.id !== u.id));
      setFlash(`Deleted ${u.email}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  const landlords = (users ?? []).filter(
    (u) =>
      u.role === "landlord" ||
      u.role === "caretaker" ||
      u.role === "property_manager",
  ).length;

  const pageTitles: Record<AdminDashboardSection, string> = {
    overview: "Platform overview",
    users: "User management",
    properties: "Listing verification",
  };
  const pageDescriptions: Record<AdminDashboardSection, string> = {
    overview: "A clear view of accounts, access, and marketplace review work.",
    users: "Manage account roles and access across tenants and property teams.",
    properties: "Review owner-submitted listings before they reach tenants.",
  };

  return (
    <div className="admin-console">
      <style>{`
        .admin-console {
          min-height: 100vh;
          display: flex;
          background: #F3F6FB;
          color: ${DARK};
          font-family: 'Inter', sans-serif;
        }
        .admin-sidebar {
          position: sticky;
          top: 0;
          flex: 0 0 258px;
          width: 258px;
          height: 100vh;
          display: flex;
          flex-direction: column;
          padding: 22px 15px 16px;
          background: ${NAVY};
          color: #E5E7EB;
        }
        .admin-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 4px 8px 23px;
          border-bottom: 1px solid rgba(255,255,255,0.1);
        }
        .admin-brand-mark {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          background: linear-gradient(145deg, #F5A323, #E28B0D);
          color: ${NAVY};
          font-weight: 900;
          font-size: 19px;
          box-shadow: 0 7px 18px rgba(37,99,235,0.32);
        }
        .admin-nav-label {
          padding: 23px 10px 9px;
          color: #9CA3AF;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.2px;
          text-transform: uppercase;
        }
        .admin-sidebar nav {
          display: grid;
          align-content: start;
          gap: 6px;
        }
        .admin-nav-link {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 12px;
          border: 1px solid transparent;
          border-radius: 10px;
          background: transparent;
          color: #C7D0E0;
          text-align: left;
          font: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: background 150ms ease, color 150ms ease, border-color 150ms ease;
        }
        .admin-nav-link:hover {
          background: rgba(255,255,255,0.07);
          color: white;
        }
        .admin-nav-link[aria-current="page"] {
          border-color: rgba(245,163,35,0.28);
          background: linear-gradient(100deg, rgba(245,163,35,0.2), rgba(245,163,35,0.08));
          color: white;
          box-shadow: inset 3px 0 #F5A323;
        }
        .admin-sidebar-footer {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: auto;
          padding: 14px 8px 4px;
          border-top: 1px solid rgba(255,255,255,0.1);
        }
        .admin-signout-btn:hover {
          background: rgba(239,68,68,0.18) !important;
          border-color: rgba(239,68,68,0.45) !important;
          color: #FCA5A5 !important;
        }
        .admin-avatar {
          width: 34px;
          height: 34px;
          flex: 0 0 34px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #263650;
          color: #BFDBFE;
          font-size: 13px;
          font-weight: 800;
        }
        .admin-workspace {
          min-width: 0;
          flex: 1;
        }
        .admin-topbar {
          min-height: 68px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 0 34px;
          border-bottom: 1px solid #E8EDF5;
          background: rgba(255,255,255,0.9);
        }
        .admin-main {
          width: min(100%, 1440px);
          margin: 0 auto;
          padding: 32px 34px 56px;
        }
        .admin-overview-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.6fr) minmax(250px, 0.9fr);
          gap: 18px;
          align-items: start;
        }
        .admin-stat-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .admin-stat-card, .admin-overview-card {
          border: 1px solid #E5EAF2;
          border-radius: 16px;
          background: white;
          box-shadow: 0 8px 24px rgba(17,24,39,0.035);
        }
        .admin-stat-card {
          min-height: 126px;
          padding: 19px;
        }
        .admin-overview-card { padding: 22px; }
        .admin-quick-link {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: 10px;
          padding: 12px 13px;
          border: 1px solid #E7ECF4;
          border-radius: 10px;
          background: #FAFBFE;
          color: ${DARK};
          text-align: left;
          font: inherit;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        .admin-quick-link:hover {
          border-color: #F5A323;
          background: #FFF8EB;
        }
        @media (max-width: 900px) {
          .admin-sidebar { flex-basis: 224px; width: 224px; }
          .admin-main { padding: 26px 22px 44px; }
          .admin-topbar { padding: 0 22px; }
        }
        @media (max-width: 720px) {
          .admin-console { display: block; }
          .admin-sidebar {
            position: sticky;
            z-index: 20;
            width: 100%;
            height: auto;
            padding: 12px 14px 10px;
          }
          .admin-brand {
            padding: 2px 5px 11px;
            border-bottom: 0;
          }
          .admin-brand-mark { width: 34px; height: 34px; }
          .admin-nav-label, .admin-sidebar-footer { display: none; }
          .admin-sidebar nav {
            display: flex;
            gap: 6px;
            overflow-x: auto;
            padding: 2px 0;
          }
          .admin-nav-link {
            width: auto;
            flex: 0 0 auto;
            padding: 9px 11px;
            white-space: nowrap;
          }
          .admin-nav-link[aria-current="page"] {
            box-shadow: inset 0 -2px #F5A323;
          }
          .admin-topbar { min-height: 58px; padding: 0 17px; }
          .admin-main { padding: 24px 17px 40px; }
        }
        @media (max-width: 560px) {
          .admin-overview-grid { grid-template-columns: minmax(0, 1fr); }
          .admin-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .admin-stat-card { min-height: 110px; padding: 14px; }
          .admin-topbar { padding: 0 14px; }
          .admin-main { padding: 22px 14px 34px; }
        }
      `}</style>
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-mark">Y</div>
          <div>
            <div style={{ color: "#fff", fontWeight: 800, fontSize: 14 }}>
              YUDO OT
            </div>
            <div
              style={{
                marginTop: 3,
                color: "#9CA3AF",
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: 1.15,
              }}
            >
              PLATFORM CONTROL
            </div>
          </div>
        </div>
        <div className="admin-nav-label">Administration</div>
        <nav aria-label="Admin dashboard">
          {ADMIN_SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="admin-nav-link"
              aria-current={section === item.id ? "page" : undefined}
              onClick={() => navigateToSection(item.id)}
            >
              <AdminSectionIcon section={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <div className="admin-avatar">
            {(user.name.trim().charAt(0) || "A").toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                overflow: "hidden",
                color: "#F9FAFB",
                fontSize: 12,
                fontWeight: 700,
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {user.name}
            </div>
            <div style={{ marginTop: 3, color: "#9CA3AF", fontSize: 10 }}>
              Platform administrator
            </div>
          </div>
          <button
            type="button"
            className="admin-signout-btn"
            onClick={onSignOut}
            aria-label="Sign out of the admin console"
            title="Sign out"
            style={{
              marginLeft: "auto",
              display: "grid",
              placeItems: "center",
              flex: "0 0 32px",
              width: 32,
              height: 32,
              border: "1px solid rgba(255,255,255,0.18)",
              borderRadius: 8,
              background: "rgba(255,255,255,0.06)",
              color: "#E5E7EB",
              cursor: "pointer",
              transition:
                "background 150ms ease, color 150ms ease, border-color 150ms ease",
            }}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
          </button>
        </div>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <div style={{ color: MID, fontSize: 12 }}>
            Yudo OT <span style={{ color: "#9CA3AF" }}> / </span>
            <strong style={{ color: DARK }}>{pageTitles[section]}</strong>
          </div>
        </header>
        <main className="admin-main">
          <div style={{ marginBottom: 24 }}>
            <div
              style={{
                marginBottom: 8,
                color: NAVY,
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: 1.25,
                textTransform: "uppercase",
              }}
            >
              Platform administration
            </div>
            <h1
              style={{
                margin: 0,
                color: DARK,
                fontSize: 28,
                fontWeight: 800,
                letterSpacing: "-0.7px",
              }}
            >
              {pageTitles[section]}
            </h1>
            <p style={{ margin: "7px 0 0", color: MID, fontSize: 13 }}>
              {pageDescriptions[section]}
            </p>
          </div>

          {section !== "users" && error ? (
            <p
              role="alert"
              style={{
                margin: "0 0 16px",
                border: "1px solid #FECACA",
                borderRadius: 10,
                background: "#FEF2F2",
                color: RED,
                padding: "11px 14px",
                fontSize: 13,
              }}
            >
              {error}
            </p>
          ) : null}

          {section === "overview" ? (
            <div className="admin-overview-grid">
              <div className="admin-stat-grid">
                {[
                  {
                    label: "Total accounts",
                    value: users?.length ?? "—",
                    color: NAVY,
                    caption: "Registered on the platform",
                  },
                  {
                    label: "Property teams",
                    value: landlords,
                    color: ORANGE,
                    caption: "Landlords, caretakers & managers",
                  },
                  {
                    label: "Active accounts",
                    value: users
                      ? users.filter((u) => u.is_active).length
                      : "—",
                    color: "#15803D",
                    caption: "Currently able to sign in",
                  },
                  {
                    label: "Disabled accounts",
                    value: users
                      ? users.filter((u) => !u.is_active).length
                      : "—",
                    color: "#B91C1C",
                    caption: "Access currently suspended",
                  },
                ].map((card) => (
                  <div className="admin-stat-card" key={card.label}>
                    <div
                      style={{
                        color: "#667085",
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {card.label}
                    </div>
                    <div
                      style={{
                        marginTop: 15,
                        color: card.color,
                        fontSize: 30,
                        fontWeight: 800,
                        letterSpacing: "-1px",
                      }}
                    >
                      {card.value}
                    </div>
                    <div style={{ marginTop: 5, color: LIGHT, fontSize: 10 }}>
                      {card.caption}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display: "grid", gap: 16 }}>
                <section className="admin-overview-card">
                  <div
                    style={{
                      color: DARK,
                      fontSize: 16,
                      fontWeight: 800,
                    }}
                  >
                    Admin workspace
                  </div>
                  <p
                    style={{
                      margin: "8px 0 16px",
                      color: MID,
                      fontSize: 12,
                      lineHeight: 1.6,
                    }}
                  >
                    Manage platform-wide access and review listings submitted by
                    property owners.
                  </p>
                  <button
                    className="admin-quick-link"
                    type="button"
                    onClick={() => navigateToSection("users")}
                  >
                    <span>Manage user accounts</span>
                    <span aria-hidden="true" style={{ color: ORANGE }}>
                      →
                    </span>
                  </button>
                  <button
                    className="admin-quick-link"
                    type="button"
                    onClick={() => navigateToSection("properties")}
                  >
                    <span>Review submitted listings</span>
                    <span aria-hidden="true" style={{ color: ORANGE }}>
                      →
                    </span>
                  </button>
                </section>
                <section
                  className="admin-overview-card"
                  style={{
                    borderColor: "#F6D7A5",
                    background:
                      "linear-gradient(135deg, #FFF8EB 0%, #FFFFFF 100%)",
                  }}
                >
                  <div style={{ color: NAVY, fontSize: 12, fontWeight: 800 }}>
                    PLATFORM RESPONSIBILITY
                  </div>
                  <p
                    style={{
                      margin: "9px 0 0",
                      color: "#475467",
                      fontSize: 12,
                      lineHeight: 1.65,
                    }}
                  >
                    Admins manage accounts and approve marketplace listings.
                    Property operations such as units, tenants, bookings, and
                    maintenance stay in the landlord dashboard.
                  </p>
                </section>
              </div>
            </div>
          ) : section === "properties" ? (
            <AdminPropertyReview />
          ) : (
            <>
              {/* Summary */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                  gap: 14,
                  marginBottom: 24,
                }}
              >
                {[
                  {
                    label: "Total accounts",
                    value: users?.length ?? "—",
                    color: DARK,
                  },
                  {
                    label: "Property managers",
                    value: landlords,
                    color: GREEN,
                  },
                  {
                    label: "Active accounts",
                    value: users
                      ? users.filter((u) => u.is_active).length
                      : "—",
                    color: BLUE,
                  },
                  {
                    label: "Deactivated",
                    value: users
                      ? users.filter((u) => !u.is_active).length
                      : "—",
                    color: RED,
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    style={{
                      background: "#fff",
                      border: `1px solid ${LINE}`,
                      borderRadius: 14,
                      padding: 18,
                    }}
                  >
                    <div style={{ fontSize: 13, color: MID, marginBottom: 8 }}>
                      {card.label}
                    </div>
                    <div
                      style={{
                        fontSize: 24,
                        fontWeight: 800,
                        color: card.color,
                      }}
                    >
                      {card.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Search */}
              <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") load(query);
                  }}
                  placeholder="Search users by email, name or username…"
                  style={{
                    flex: 1,
                    border: `1px solid ${LINE}`,
                    borderRadius: 8,
                    padding: "10px 14px",
                    fontSize: 14,
                    fontFamily: "'Inter', sans-serif",
                    outline: "none",
                    background: "#fff",
                  }}
                />
                <button
                  onClick={() => load(query)}
                  style={{
                    background: NAVY,
                    border: 0,
                    borderRadius: 8,
                    color: "#fff",
                    padding: "10px 20px",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Search
                </button>
              </div>

              {flash ? (
                <p style={{ color: GREEN, fontSize: 13, marginBottom: 10 }}>
                  {flash}
                </p>
              ) : null}
              {error ? (
                <p style={{ color: RED, fontSize: 13, marginBottom: 10 }}>
                  {error}
                </p>
              ) : null}

              {/* Users table */}
              <div
                style={{
                  background: "#fff",
                  border: `1px solid ${LINE}`,
                  borderRadius: 14,
                  padding: 20,
                }}
              >
                <h2
                  style={{
                    color: DARK,
                    fontSize: 17,
                    fontWeight: 700,
                    marginBottom: 14,
                  }}
                >
                  Registered users
                </h2>
                {users === null ? (
                  <p style={{ color: LIGHT, fontSize: 14 }}>
                    Loading accounts…
                  </p>
                ) : users.length === 0 ? (
                  <p style={{ color: MID, fontSize: 14 }}>
                    No accounts match this search.
                  </p>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        fontSize: 13,
                        minWidth: 820,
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
                            User
                          </th>
                          <th
                            style={{
                              padding: "8px 10px",
                              borderBottom: `1px solid ${LINE}`,
                            }}
                          >
                            Role
                          </th>
                          <th
                            style={{
                              padding: "8px 10px",
                              borderBottom: `1px solid ${LINE}`,
                            }}
                          >
                            Bookings
                          </th>
                          <th
                            style={{
                              padding: "8px 10px",
                              borderBottom: `1px solid ${LINE}`,
                            }}
                          >
                            Joined
                          </th>
                          <th
                            style={{
                              padding: "8px 10px",
                              borderBottom: `1px solid ${LINE}`,
                            }}
                          >
                            Active
                          </th>
                          <th
                            style={{
                              padding: "8px 10px",
                              borderBottom: `1px solid ${LINE}`,
                            }}
                          >
                            Manage
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u) => (
                          <tr
                            key={u.id}
                            style={{ opacity: u.is_active ? 1 : 0.55 }}
                          >
                            <td
                              style={{
                                padding: "10px",
                                borderBottom: `1px solid ${LINE}`,
                              }}
                            >
                              <div style={{ fontWeight: 700, color: DARK }}>
                                {u.name}
                              </div>
                              <div style={{ fontSize: 12, color: MID }}>
                                {u.email}
                              </div>
                              {u.is_staff ? (
                                <div
                                  style={{
                                    fontSize: 10,
                                    color: RED,
                                    fontWeight: 700,
                                    marginTop: 2,
                                  }}
                                >
                                  ADMIN / STAFF
                                </div>
                              ) : null}
                            </td>
                            <td
                              style={{
                                padding: "10px",
                                borderBottom: `1px solid ${LINE}`,
                              }}
                            >
                              <RoleBadge role={u.role} />
                            </td>
                            <td
                              style={{
                                padding: "10px",
                                borderBottom: `1px solid ${LINE}`,
                                color: MID,
                              }}
                            >
                              {u.bookings_count}
                            </td>
                            <td
                              style={{
                                padding: "10px",
                                borderBottom: `1px solid ${LINE}`,
                                color: MID,
                              }}
                            >
                              {new Date(u.date_joined).toLocaleDateString()}
                            </td>
                            <td
                              style={{
                                padding: "10px",
                                borderBottom: `1px solid ${LINE}`,
                              }}
                            >
                              <span
                                style={{
                                  color: u.is_active ? GREEN : RED,
                                  fontWeight: 700,
                                  fontSize: 12,
                                }}
                              >
                                {u.is_active ? "● Active" : "● Disabled"}
                              </span>
                            </td>
                            <td
                              style={{
                                padding: "10px",
                                borderBottom: `1px solid ${LINE}`,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  gap: 6,
                                  alignItems: "center",
                                  flexWrap: "wrap",
                                }}
                              >
                                <select
                                  value={u.role}
                                  disabled={busyId === u.id || u.is_staff}
                                  onChange={(e) =>
                                    void patch(u, { role: e.target.value })
                                  }
                                  style={{
                                    border: `1px solid ${LINE}`,
                                    borderRadius: 6,
                                    padding: "5px 8px",
                                    fontSize: 12,
                                    cursor: u.is_staff
                                      ? "not-allowed"
                                      : "pointer",
                                    fontFamily: "'Inter', sans-serif",
                                  }}
                                >
                                  {ROLES.map((role) => (
                                    <option key={role} value={role}>
                                      {role.replace("_", " ")}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  disabled={busyId === u.id || u.is_staff}
                                  onClick={() =>
                                    void patch(u, { is_active: !u.is_active })
                                  }
                                  style={{
                                    border: `1px solid ${LINE}`,
                                    background: "#fff",
                                    borderRadius: 6,
                                    padding: "5px 10px",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: u.is_staff
                                      ? "not-allowed"
                                      : "pointer",
                                    color: u.is_active ? RED : GREEN,
                                  }}
                                >
                                  {u.is_active ? "Disable" : "Enable"}
                                </button>
                                <button
                                  disabled={busyId === u.id || u.is_staff}
                                  onClick={() => void remove(u)}
                                  style={{
                                    border: `1px solid ${RED}33`,
                                    background: `${RED}11`,
                                    borderRadius: 6,
                                    padding: "5px 10px",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: u.is_staff
                                      ? "not-allowed"
                                      : "pointer",
                                    color: RED,
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <p style={{ color: LIGHT, fontSize: 11, marginTop: 12 }}>
                  Admin accounts (staff) are protected — their role cannot be
                  changed and they cannot be disabled or deleted from this
                  console.
                </p>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
