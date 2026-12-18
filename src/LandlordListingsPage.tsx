import { useEffect, useState } from "react"

import {
  fetchMyProperties,
  submitPropertyListing,
  updatePropertyListing,
  type ManagedProperty,
  type PropertySubmission,
} from "./api/propertyApi"

const NAVY = "#1B2857"

const ORANGE = "#F5A323"

const DARK = "#111827"

const MID = "#4B5563"

const LIGHT = "#9CA3AF"

const LINE = "#E5E7EB"

const GREEN = "#059669"

const RED = "#B91C1C"

const AMBER = "#B7791F"

type ListingForm = Omit<PropertySubmission, "beds" | "baths" | "area" | "price" | "deposit" | "available"> & {
  beds: string

  baths: string

  area: string

  price: string

  deposit: string
}

const emptyForm: ListingForm = {
  name: "",

  location: "",

  county: "",

  town: "",

  locality: "",

  type: "Apartment",

  room_type: "",

  beds: "1",

  baths: "1",

  area: "",

  price: "",

  deposit: "",

  img: "",

  description: "",

  amenities: [],
}

const fieldStyle: React.CSSProperties = {
  width: "100%",

  border: `1px solid ${LINE}`,

  borderRadius: 9,

  padding: "10px 12px",

  color: DARK,

  font: "inherit",

  background: "#fff",
}

const labelStyle: React.CSSProperties = {
  display: "grid",

  gap: 6,

  color: MID,

  fontSize: 12,

  fontWeight: 600,
}

function verificationLabel(status: ManagedProperty["verificationStatus"]) {
  switch (status) {
    case "approved":
      return "Verified"

    case "changes_requested":
      return "Changes requested"

    case "rejected":
      return "Rejected"

    default:
      return "Pending review"
  }
}

function verificationColor(status: ManagedProperty["verificationStatus"]) {
  if (status === "approved") return GREEN

  if (status === "rejected") return RED

  return AMBER
}

export default function LandlordListingsPage() {
  const [listings, setListings] = useState<ManagedProperty[] | null>(null)

  const [form, setForm] = useState<ListingForm>(emptyForm)

  const [amenitiesText, setAmenitiesText] = useState("")

  const [editingId, setEditingId] = useState<string | number | null>(null)

  const [formOpen, setFormOpen] = useState(false)

  const [submitting, setSubmitting] = useState(false)

  const [busyId, setBusyId] = useState<string | number | null>(null)

  const [error, setError] = useState("")

  const [notice, setNotice] = useState("")

  const loadListings = () => {
    setError("")

    fetchMyProperties()

      .then(setListings)

      .catch((loadError: unknown) =>
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load your marketplace listings.",
        ),
      )
  }

  useEffect(() => {
    loadListings()
  }, [])

  const startEditing = (listing: ManagedProperty) => {
    setEditingId(listing.id)

    setForm({
      name: listing.name,

      location: listing.location,

      county: listing.county,

      town: listing.town,

      locality: listing.locality,

      type: listing.type,

      room_type: listing.roomType,

      beds: String(listing.beds),

      baths: String(listing.baths),

      area: String(listing.area),

      price: String(listing.price),

      deposit: String(listing.deposit ?? 0),

      img: listing.img,

      description: listing.description ?? "",

      amenities: listing.amenities ?? [],
    })

    setAmenitiesText((listing.amenities ?? []).join(", "))

    setError("")

    setNotice("")

    setFormOpen(true)

    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const resetForm = () => {
    setForm(emptyForm)

    setAmenitiesText("")

    setEditingId(null)

    setFormOpen(false)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setSubmitting(true)

    setError("")

    setNotice("")

    const payload: PropertySubmission = {
      ...form,

      beds: Number(form.beds),

      baths: Number(form.baths),

      area: Number(form.area || 0),

      price: Number(form.price),

      deposit: Number(form.deposit || 0),

      amenities: amenitiesText

        .split(",")

        .map((item) => item.trim())

        .filter(Boolean),

      available:
        listings?.find((listing) => listing.id === editingId)?.available ??
        true,
    }

    try {
      const saved = editingId
        ? await updatePropertyListing(editingId, payload)
        : await submitPropertyListing(payload)

      setListings((current) => [
        saved,
        ...(current ?? []).filter((listing) => listing.id !== saved.id),
      ])

      setNotice(
        editingId
          ? "Your listing was updated and sent for verification."
          : "Your listing was submitted. It will appear to tenants after verification.",
      )

      resetForm()
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit the listing.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  const toggleAvailability = async (listing: ManagedProperty) => {
    setBusyId(listing.id)

    setError("")

    setNotice("")

    try {
      const updated = await updatePropertyListing(listing.id, {
        available: !listing.available,
      })

      setListings((current) =>
        (current ?? []).map((item) =>
          item.id === updated.id ? updated : item,
        ),
      )

      setNotice(
        updated.available
          ? "Your verified listing is available to tenants again."
          : "Your listing is now marked unavailable.",
      )
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Could not update listing availability.",
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section
        style={{
          padding: 22,

          borderRadius: 16,

          background: "linear-gradient(110deg, #1B2857, #2C407F)",

          color: "#fff",
        }}
      >
        <h2 style={{ margin: 0, fontSize: 20 }}>Marketplace listings</h2>
        <p
          style={{
            margin: "8px 0 0",
            color: "rgba(255,255,255,0.75)",
            fontSize: 13,
          }}
        >
          Submit accurate property details for review. Only verified listings
          are shown to tenants.
        </p>
      </section>

      {notice ? (
        <p role="status" style={{ color: GREEN, fontSize: 13, margin: 0 }}>
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" style={{ color: RED, fontSize: 13, margin: 0 }}>
          {error}
        </p>
      ) : null}

      {!formOpen ? (
        <button
          type="button"
          onClick={() => {
            setEditingId(null)

            setForm(emptyForm)

            setAmenitiesText("")

            setFormOpen(true)

            setError("")

            setNotice("")
          }}
          style={{
            justifySelf: "start",

            border: 0,

            borderRadius: 9,

            background: ORANGE,

            color: NAVY,

            padding: "11px 16px",

            fontWeight: 800,

            cursor: "pointer",
          }}
        >
          + Submit a property
        </button>
      ) : null}

      {formOpen ? (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          style={{
            display: "grid",

            gap: 14,

            padding: 20,

            border: `1px solid ${LINE}`,

            borderRadius: 14,

            background: "#fff",
          }}
        >
          <div
            style={{
              display: "flex",

              alignItems: "center",

              justifyContent: "space-between",

              gap: 12,
            }}
          >
            <div>
              <h3 style={{ margin: 0, color: DARK, fontSize: 17 }}>
                {editingId ? "Update listing" : "Property details"}
              </h3>
              <p style={{ margin: "5px 0 0", color: MID, fontSize: 12 }}>
                {editingId
                  ? "Saving changes sends the listing back for verification."
                  : "Complete the required details to submit for verification."}
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              style={{ ...fieldStyle, width: "auto", cursor: "pointer" }}
            >
              Cancel
            </button>
          </div>

          <div
            style={{
              display: "grid",

              gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",

              gap: 12,
            }}
          >
            <label style={labelStyle}>
              Listing name *
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Property type *
              <select
                required
                value={form.type}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    type: event.target.value,
                  }))
                }
                style={fieldStyle}
              >
                {[
                  "Apartment",
                  "House",
                  "Studio",
                  "Penthouse",
                  "Loft",
                  "Single Room",
                  "Bedsitter",
                ].map(
                  (type) => (
                    <option key={type}>{type}</option>
                  ),
                )}
              </select>
            </label>
            <label style={labelStyle}>
              Room type
              <input
                value={form.room_type}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,

                    room_type: event.target.value,
                  }))
                }
                placeholder="e.g. 2 bedrooms"
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              County *
              <input
                required
                value={form.county}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    county: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Town *
              <input
                required
                value={form.town}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    town: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Area / locality *
              <input
                required
                value={form.locality}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,

                    locality: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Address / location *
              <input
                required
                value={form.location}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,

                    location: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Monthly rent (KSh) *
              <input
                required
                min="1"
                type="number"
                value={form.price}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    price: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Deposit (KSh)
              <input
                min="0"
                type="number"
                value={form.deposit}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,

                    deposit: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Bedrooms
              <input
                min="0"
                type="number"
                value={form.beds}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    beds: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Bathrooms
              <input
                min="0"
                type="number"
                value={form.baths}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    baths: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              Area (sq ft)
              <input
                min="0"
                type="number"
                value={form.area}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    area: event.target.value,
                  }))
                }
                style={fieldStyle}
              />
            </label>
            <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
              Main photo URL
              <input
                type="url"
                value={form.img}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    img: event.target.value,
                  }))
                }
                placeholder="https://..."
                style={fieldStyle}
              />
            </label>
            <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
              Description *
              <textarea
                required
                rows={4}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,

                    description: event.target.value,
                  }))
                }
                style={{ ...fieldStyle, resize: "vertical" }}
              />
            </label>
            <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
              Amenities
              <input
                value={amenitiesText}
                onChange={(event) => setAmenitiesText(event.target.value)}
                placeholder="Parking, water supply, security"
                style={fieldStyle}
              />
            </label>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="submit"
              disabled={submitting}
              style={{
                border: 0,

                borderRadius: 9,

                background: submitting ? LIGHT : NAVY,

                color: "#fff",

                padding: "11px 16px",

                fontWeight: 800,

                cursor: submitting ? "wait" : "pointer",
              }}
            >
              {submitting
                ? "Submitting..."
                : editingId
                  ? "Save and resubmit"
                  : "Submit for verification"}
            </button>
          </div>
        </form>
      ) : null}

      {listings === null ? (
        <p style={{ color: LIGHT, fontSize: 13 }}>Loading your listings…</p>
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
          You have not submitted any marketplace listings yet.
        </div>
      ) : (
        <div
          style={{
            display: "grid",

            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",

            gap: 16,
          }}
        >
          {listings.map((listing) => (
            <article
              key={listing.id}
              style={{
                overflow: "hidden",

                border: `1px solid ${LINE}`,

                borderRadius: 14,

                background: "#fff",

                boxShadow: "0 6px 20px rgba(27,40,87,0.05)",
              }}
            >
              {listing.img ? (
                <img
                  src={listing.img}
                  alt={listing.name}
                  style={{
                    display: "block",

                    width: "100%",

                    height: 150,

                    objectFit: "cover",
                  }}
                />
              ) : null}
              <div style={{ display: "grid", gap: 10, padding: 16 }}>
                <div
                  style={{
                    display: "flex",

                    alignItems: "flex-start",

                    justifyContent: "space-between",

                    gap: 10,
                  }}
                >
                  <div>
                    <h3 style={{ margin: 0, color: DARK, fontSize: 16 }}>
                      {listing.name}
                    </h3>
                    <p style={{ margin: "4px 0 0", color: MID, fontSize: 12 }}>
                      {listing.location} · {listing.type}
                    </p>
                  </div>
                  <span
                    style={{
                      flex: "0 0 auto",

                      borderRadius: 20,

                      padding: "4px 8px",

                      background: `${verificationColor(listing.verificationStatus)}18`,

                      color: verificationColor(listing.verificationStatus),

                      fontSize: 10,

                      fontWeight: 800,
                    }}
                  >
                    {verificationLabel(listing.verificationStatus)}
                  </span>
                </div>
                <div style={{ color: NAVY, fontWeight: 800, fontSize: 14 }}>
                  KSh {listing.price.toLocaleString()} / month
                </div>
                <p style={{ margin: 0, color: MID, fontSize: 12 }}>
                  {listing.beds} bed · {listing.baths} bath · {listing.town},{" "}
                  {listing.county}
                </p>
                {listing.reviewNotes ? (
                  <p
                    style={{
                      margin: 0,

                      padding: 10,

                      borderRadius: 8,

                      background: "#FFF7ED",

                      color: "#9A3412",

                      fontSize: 12,

                      lineHeight: 1.5,
                    }}
                  >
                    Reviewer note: {listing.reviewNotes}
                  </p>
                ) : null}
                {listing.verificationStatus === "approved" ? (
                  <button
                    type="button"
                    disabled={busyId === listing.id}
                    onClick={() => void toggleAvailability(listing)}
                    style={{
                      border: `1px solid ${LINE}`,

                      borderRadius: 8,

                      background: "#fff",

                      color: listing.available ? RED : GREEN,

                      padding: "9px 12px",

                      fontWeight: 700,

                      cursor: busyId === listing.id ? "wait" : "pointer",
                    }}
                  >
                    {busyId === listing.id
                      ? "Saving..."
                      : listing.available
                        ? "Mark unavailable"
                        : "Mark available"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startEditing(listing)}
                    style={{
                      border: `1px solid ${LINE}`,

                      borderRadius: 8,

                      background: "#fff",

                      color: NAVY,

                      padding: "9px 12px",

                      fontWeight: 700,

                      cursor: "pointer",
                    }}
                  >
                    {listing.verificationStatus === "pending_review"
                      ? "Edit listing"
                      : "Edit and resubmit"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
