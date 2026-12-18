import { useEffect, useState } from "react"

import {
  fetchPropertiesForReview,
  updatePropertyReview,
  type ManagedProperty,
  type PropertyVerificationStatus,
} from "./api/propertyApi"

const DARK = "#111827"

const MID = "#4B5563"

const LIGHT = "#9CA3AF"

const LINE = "#E5E7EB"

const GREEN = "#059669"

const RED = "#B91C1C"

const AMBER = "#B7791F"

const FILTERS: { value: string; label: string }[] = [
  { value: "pending_review", label: "Pending review" },

  { value: "changes_requested", label: "Changes requested" },

  { value: "approved", label: "Approved" },

  { value: "rejected", label: "Rejected" },

  { value: "all", label: "All listings" },
]

export default function AdminPropertyReview() {
  const [filter, setFilter] = useState("pending_review")

  const [listings, setListings] = useState<ManagedProperty[]>([])

  const [notes, setNotes] = useState<Record<string | number, string>>({})

  const [loading, setLoading] = useState(true)

  const [busyId, setBusyId] = useState<string | number | null>(null)

  const [error, setError] = useState("")

  const [notice, setNotice] = useState("")

  useEffect(() => {
    let cancelled = false

    setLoading(true)

    setError("")

    fetchPropertiesForReview(filter)

      .then((rows) => {
        if (!cancelled) setListings(rows)
      })

      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load property submissions.",
          )
        }
      })

      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [filter])

  const review = async (
    listing: ManagedProperty,

    decision: Exclude<PropertyVerificationStatus, "pending_review">,
  ) => {
    const reviewNotes = (notes[listing.id] ?? "").trim()

    if (
      (decision === "changes_requested" || decision === "rejected") &&
      !reviewNotes
    ) {
      setError("Add a reason before requesting changes or rejecting a listing.")

      return
    }

    setBusyId(listing.id)

    setError("")

    setNotice("")

    try {
      const updated = await updatePropertyReview(
        listing.id,

        decision,

        reviewNotes,
      )

      if (filter === "pending_review") {
        setListings((current) =>
          current.filter((item) => item.id !== updated.id),
        )
      } else {
        setListings((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        )
      }

      setNotice(
        decision === "approved"
          ? `${updated.name} is verified and visible to tenants.`
          : `${updated.name} review decision saved.`,
      )
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Could not save the review decision.",
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <style>{`
        .admin-property-review-card {
          display: grid;
          grid-template-columns: minmax(160px, 240px) minmax(0, 1fr);
        }
        .admin-property-review-image {
          width: 100%;
          height: 100%;
          min-height: 220px;
          object-fit: cover;
        }
        @media (max-width: 680px) {
          .admin-property-review-card { grid-template-columns: minmax(0, 1fr); }
          .admin-property-review-image { height: 180px; min-height: 0; }
        }
      `}</style>
      <div
        style={{
          display: "flex",

          alignItems: "flex-end",

          justifyContent: "space-between",

          gap: 14,

          flexWrap: "wrap",
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: DARK, fontSize: 20 }}>
            Property verification
          </h2>
          <p style={{ margin: "6px 0 0", color: MID, fontSize: 13 }}>
            Review owner-submitted details before they are shown to tenants.
          </p>
        </div>
        <label
          style={{
            display: "flex",

            alignItems: "center",

            gap: 8,

            color: MID,

            fontSize: 12,

            fontWeight: 700,
          }}
        >
          Status
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            style={{
              border: `1px solid ${LINE}`,

              borderRadius: 8,

              background: "#fff",

              padding: "9px 10px",

              color: DARK,

              font: "inherit",
            }}
          >
            {FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {notice ? (
        <p role="status" style={{ margin: 0, color: GREEN, fontSize: 13 }}>
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" style={{ margin: 0, color: RED, fontSize: 13 }}>
          {error}
        </p>
      ) : null}

      {loading ? (
        <p style={{ color: LIGHT, fontSize: 13 }}>Loading submissions…</p>
      ) : listings.length === 0 ? (
        <div
          style={{
            padding: 28,

            border: `1px dashed ${LINE}`,

            borderRadius: 14,

            background: "#fff",

            color: MID,

            textAlign: "center",

            fontSize: 13,
          }}
        >
          No listings in this review queue.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {listings.map((listing) => (
            <article
              key={listing.id}
              className="admin-property-review-card"
              style={{
                gridTemplateColumns: listing.img ? undefined : "minmax(0, 1fr)",

                overflow: "hidden",

                border: `1px solid ${LINE}`,

                borderRadius: 14,

                background: "#fff",

                boxShadow: "0 6px 20px rgba(27,40,87,0.045)",
              }}
            >
              {listing.img ? (
                <img
                  className="admin-property-review-image"
                  src={listing.img}
                  alt={listing.name}
                />
              ) : null}
              <div style={{ display: "grid", gap: 12, padding: 18 }}>
                <div
                  style={{
                    display: "flex",

                    justifyContent: "space-between",

                    alignItems: "flex-start",

                    gap: 12,

                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <h3 style={{ margin: 0, color: DARK, fontSize: 17 }}>
                      {listing.name}
                    </h3>
                    <p style={{ margin: "5px 0 0", color: MID, fontSize: 12 }}>
                      {listing.location} · {listing.locality}, {listing.town},{" "}
                      {listing.county}
                    </p>
                  </div>
                  <span
                    style={{
                      padding: "4px 9px",

                      borderRadius: 20,

                      background:
                        listing.verificationStatus === "approved"
                          ? "#ECFDF5"
                          : listing.verificationStatus === "rejected"
                            ? "#FEF2F2"
                            : "#FFF7ED",

                      color:
                        listing.verificationStatus === "approved"
                          ? GREEN
                          : listing.verificationStatus === "rejected"
                            ? RED
                            : AMBER,

                      fontSize: 10,

                      fontWeight: 800,
                    }}
                  >
                    {listing.verificationStatus.replace(/_/g, " ")}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",

                    flexWrap: "wrap",

                    gap: "6px 16px",

                    color: MID,

                    fontSize: 12,
                  }}
                >
                  <span>
                    <b style={{ color: DARK }}>Owner:</b>{" "}
                    {listing.ownerName || "Unknown"}{" "}
                    {listing.ownerEmail ? `(${listing.ownerEmail})` : ""}
                  </span>
                  <span>
                    <b style={{ color: DARK }}>Rent:</b> KSh{" "}
                    {listing.price.toLocaleString()} / month
                  </span>
                  <span>
                    <b style={{ color: DARK }}>Type:</b> {listing.type} ·{" "}
                    {listing.roomType || "Room type not specified"}
                  </span>
                  <span>
                    <b style={{ color: DARK }}>Rooms:</b> {listing.beds} bed ·{" "}
                    {listing.baths} bath · {listing.area} sq ft
                  </span>
                </div>

                <p
                  style={{
                    margin: 0,
                    color: MID,
                    fontSize: 12,
                    lineHeight: 1.6,
                  }}
                >
                  {listing.description || "No description provided."}
                </p>
                {listing.amenities?.length ? (
                  <p style={{ margin: 0, color: MID, fontSize: 12 }}>
                    <b style={{ color: DARK }}>Amenities:</b>{" "}
                    {listing.amenities.join(", ")}
                  </p>
                ) : null}
                {listing.reviewNotes ? (
                  <p style={{ margin: 0, color: AMBER, fontSize: 12 }}>
                    Previous review: {listing.reviewNotes}
                  </p>
                ) : null}

                <label
                  style={{
                    display: "grid",
                    gap: 5,
                    color: MID,
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  Review note
                  <textarea
                    rows={2}
                    value={notes[listing.id] ?? ""}
                    onChange={(event) =>
                      setNotes((current) => ({
                        ...current,

                        [listing.id]: event.target.value,
                      }))
                    }
                    placeholder="Required when requesting changes or rejecting"
                    style={{
                      width: "100%",

                      resize: "vertical",

                      border: `1px solid ${LINE}`,

                      borderRadius: 8,

                      padding: 9,

                      color: DARK,

                      font: "inherit",
                    }}
                  />
                </label>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <button
                    type="button"
                    disabled={busyId === listing.id}
                    onClick={() => void review(listing, "approved")}
                    style={{
                      border: 0,

                      borderRadius: 8,

                      background: busyId === listing.id ? LIGHT : GREEN,

                      color: "#fff",

                      padding: "9px 12px",

                      fontWeight: 700,

                      cursor: busyId === listing.id ? "wait" : "pointer",
                    }}
                  >
                    Approve & publish
                  </button>
                  <button
                    type="button"
                    disabled={busyId === listing.id}
                    onClick={() => void review(listing, "changes_requested")}
                    style={{
                      border: `1px solid ${LINE}`,

                      borderRadius: 8,

                      background: "#fff",

                      color: AMBER,

                      padding: "9px 12px",

                      fontWeight: 700,

                      cursor: busyId === listing.id ? "wait" : "pointer",
                    }}
                  >
                    Request changes
                  </button>
                  <button
                    type="button"
                    disabled={busyId === listing.id}
                    onClick={() => void review(listing, "rejected")}
                    style={{
                      border: `1px solid #FECACA`,

                      borderRadius: 8,

                      background: "#FEF2F2",

                      color: RED,

                      padding: "9px 12px",

                      fontWeight: 700,

                      cursor: busyId === listing.id ? "wait" : "pointer",
                    }}
                  >
                    Reject
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
