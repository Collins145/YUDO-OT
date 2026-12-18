import { apiJson } from "./restClient";

export type LeasePayment = {
  id: number;
  lease: number;
  kind: "rent" | "deposit";
  amount: number;
  period: string;
  status: string;
  reference: string;
  paid_at: string | null;
  created_at: string;
};

export type Lease = {
  id: number;
  property_ref: number;
  property_name: string;
  tenant: number;
  tenant_name: string;
  tenant_email: string;
  booking: number | null;
  start_date: string;
  end_date: string | null;
  monthly_rent: number;
  deposit_paid: number;
  status: "draft" | "active" | "ended" | "terminated";
  notes: string;
  created_at: string;
  updated_at: string;
  // Tenant list view extras
  total_paid?: number;
  balance?: number;
  // Detail view extras
  payments?: LeasePayment[];
};

/** GET /api/leases/mine/ — the signed-in tenant's leases. */
export async function fetchMyLeases(): Promise<Lease[]> {
  return apiJson<Lease[]>("/leases/mine/", { auth: true });
}

/** GET /api/leases/landlord/ — leases managed by the signed-in landlord. */
export async function fetchLandlordLeases(): Promise<Lease[]> {
  return apiJson<Lease[]>("/leases/landlord/", { auth: true });
}

/** POST /api/leases/landlord/ — create a lease for a tenant. */
export async function createLease(input: {
  property_ref: number;
  tenant: number;
  start_date: string;
  monthly_rent: number;
  deposit_paid?: number;
  end_date?: string | null;
  notes?: string;
}): Promise<Lease> {
  return apiJson<Lease>("/leases/landlord/", {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

/** GET /api/leases/<id>/ — full detail incl. payments. */
export async function fetchLeaseDetail(id: number): Promise<Lease> {
  return apiJson<Lease>(`/leases/${id}/`, { auth: true });
}

/** PATCH /api/leases/<id>/ — landlord updates a lease (e.g. activate it). */
export async function updateLease(
  id: number,
  changes: Partial<
    Pick<
      Lease,
      "status" | "end_date" | "monthly_rent" | "notes" | "deposit_paid"
    >
  >,
): Promise<Lease> {
  return apiJson<Lease>(`/leases/${id}/`, {
    method: "PATCH",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
}

/** POST /api/leases/<id>/payments/ — record a paid rent/deposit payment. */
export async function recordLeasePayment(
  leaseId: number,
  input: { kind: "rent" | "deposit"; amount: number; period?: string },
): Promise<LeasePayment> {
  return apiJson<LeasePayment>(`/leases/${leaseId}/payments/`, {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

/** POST /api/bookings/<id>/create-lease/ — turn an approved booking into a draft lease. */
export async function createLeaseFromBooking(
  bookingId: number,
): Promise<Lease> {
  return apiJson<Lease>(`/bookings/${bookingId}/create-lease/`, {
    method: "POST",
    auth: true,
  });
}

/** PATCH /api/bookings/landlord/<id>/ — landlord approves/rejects a booking. */
export async function updateBookingStatus(
  bookingId: number,
  status: "approved" | "rejected" | "viewing" | "pending",
): Promise<{ id: number; status: string }> {
  return apiJson(`/bookings/landlord/${bookingId}/`, {
    method: "PATCH",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

/** POST /api/leases/<id>/mpesa/pay/ — initiate an STK push to the tenant's phone. */
export async function payRentViaMpesa(
  leaseId: number,
  phone: string,
): Promise<{
  payment_id: number;
  checkout_request_id: string;
  message: string;
}> {
  return apiJson(`/leases/${leaseId}/mpesa/pay/`, {
    method: "POST",
    auth: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone }),
  });
}

/** GET /api/leases/payments/<id>/status/ — poll an STK push result. */
export async function fetchMpesaPaymentStatus(
  paymentId: number,
): Promise<{ status: string; receipt: string; result_desc: string }> {
  return apiJson(`/leases/payments/${paymentId}/status/`, { auth: true });
}
