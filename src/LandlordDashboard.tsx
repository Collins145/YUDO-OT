// ─── Yudo OT — Landlord Property & Rental Management Dashboard ───────────────
import { useEffect, useContext, useMemo, useState } from "react";
import { SessionContext } from "./LandlordAccessGate";
import LandlordListingsPage from "./LandlordListingsPage";
import { fetchLandlordBookings } from "./api/propertyApi";
import {
  createLeaseFromBooking,
  fetchLandlordLeases,
  recordLeasePayment,
  updateBookingStatus,
  updateLease,
  type Lease,
} from "./api/leasesApi";
import {
  fetchLandlordNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type LandlordNotification,
} from "./api/notificationsApi";

const NAVY = "#1B2857";
const ORANGE = "#F5A323";
const BG = "#F4F6FB";
const CARD = "#FFFFFF";
const DARK = "#111827";
const MID = "#4B5563";
const LIGHT = "#9CA3AF";
const LINE = "#E5E7EB";
const GREEN = "#10B981";
const RED = "#EF4444";
const AMBER = "#F59E0B";
const BLUE = "#3B82F6";

const fK = (n: number) => "KSh " + n.toLocaleString();

function formatNotifTime(iso: string): string {
  const then = new Date(iso).valueOf();
  if (Number.isNaN(then)) return "";
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString();
}
const fM = (n: number) =>
  n >= 1_000_000
    ? "KSh " + (n / 1e6).toFixed(2) + "M"
    : n >= 1000
      ? "KSh " + (n / 1000).toFixed(0) + "K"
      : "KSh " + n;

// ─── Icons ────────────────────────────────────────────────────────────────────
type IP = { s?: number; c?: string };
const Ic = (d: string | string[], extra?: React.ReactNode) => {
  const paths = Array.isArray(d) ? d : [d];
  return ({ s = 18, c = "currentColor" }: IP) => (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke={c}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((p, i) => (
        <path key={i} d={p} />
      ))}
      {extra}
    </svg>
  );
};
export const IcoGrid = Ic([
  "M3 3h7v7H3z",
  "M14 3h7v7h-7z",
  "M3 14h7v7H3z",
  "M14 14h7v7h-7z",
]);
export const IcoHome = Ic("M3 9.5 12 3l9 6.5V21H3z|M9 21V12h6v9".split("|"));
export const IcoBuild = Ic([
  "M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16",
  "M16 9h4v12",
  "M7 7h6M7 11h6M7 15h6",
  "M2 21h20",
]);
export const IcoUsers = Ic([
  "M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2",
  "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  "M23 21v-2a4 4 0 0 0-3-3.87",
  "M16 3.13a4 4 0 0 1 0 7.75",
]);
export const IcoCal = Ic(["M3 4h18v18H3z", "M16 2v4M8 2v4M3 10h18"]);
export const IcoWallet = Ic([
  "M21 12V7H5a2 2 0 0 1 0-4h14v4",
  "M3 5v14a2 2 0 0 0 2 2h16v-5",
  "M18 12a2 2 0 0 0 0 4h4v-4z",
]);
export const IcoWrench = Ic(
  "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
);
export const IcoTag = Ic([
  "M20.59 13.41 11 3H5v6l9.59 9.59a2 2 0 0 0 2.82 0l3.18-3.18a2 2 0 0 0 0-2.82z",
  "M7 7h.01",
]);
export const IcoChat = Ic([
  "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
]);
export const IcoMail = Ic(["M4 4h16v16H4z", "M4 6l8 6 8-6"]);
export const IcoChart = Ic(["M3 3v18h18", "M7 15l4-5 4 3 5-7"]);
export const IcoBell = Ic([
  "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9",
  "M13.7 21a2 2 0 0 1-3.4 0",
]);
export const IcoGear = Ic([
  "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
]);
export const IcoSearch = Ic([
  "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z",
  "m21 21-4.35-4.35",
]);
export const IcoPlus = Ic(["M12 5v14", "M5 12h14"]);
export const IcoX = Ic(["M18 6 6 18", "M6 6l12 12"]);
export const IcoCheck = Ic(["M20 6 9 17l-5-5"]);
export const IcoMenu = Ic(["M3 6h18", "M3 12h18", "M3 18h18"]);
export const IcoDoc = Ic([
  "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z",
  "M14 2v6h6",
  "M8 13h8M8 17h5",
]);
export const IcoPin = Ic([
  "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z",
  "M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
]);
export const IcoUp = Ic(["M23 18 13.5 8.5 8.5 13.5 1 6", "M17 6h6v6"]);
export const IcoWa = Ic([
  "M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5z",
  "M8.5 9.5c0 3 3 6 6 6l1.5-1.5-2-1-1 .5c-1-.5-2-1.5-2.5-2.5l.5-1-1-2z",
]);
export const IcoSend = Ic(["M22 2 11 13", "M22 2 15 22l-4-9-9-4z"]);
export const IcoSpeaker = Ic([
  "M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z",
  "M16 8a5 5 0 0 1 0 8",
]);
export const IcoStar = Ic(
  "M12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2",
);
export const IcoEye = Ic([
  "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z",
  "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
]);
export const IcoDown = Ic(["M23 18 13.5 8.5 8.5 13.5 1 6", "M17 6h6v6"]);

// ─── Mock data ───────────────────────────────────────────────────────────────
export type Unit = {
  id: string;
  property: string;
  label: string;
  floor: number;
  beds: number;
  rent: number;
  deposit: number;
  status: "available" | "reserved" | "occupied" | "maintenance";
  published: boolean;
  img: string;
  amenities: string[];
  tenantId?: string;
  availableFrom?: string;
};
export type Property = {
  id: string;
  name: string;
  location: string;
  type: string;
  img: string;
  units: number;
  occupied: number;
  notes?: string;
  archived?: boolean;
};
export type Tenant = {
  id: string;
  name: string;
  unit: string;
  property: string;
  phone: string;
  status: "active" | "moving-in" | "moving-out" | "past";
  moveIn: string;
  moveOut?: string;
  leaseEnd: string;
  balance: number;
  rating: number;
  img: string;
};
export type Booking = {
  id: string;
  name: string;
  unit: string;
  property: string;
  date: string;
  viewing?: string;
  status: "pending" | "viewing" | "approved" | "rejected";
  phone: string;
  note: string;
  dbId?: number; // real BookingRequest id, when loaded from the backend
};
export type Payment = {
  id: string;
  tenant: string;
  unit: string;
  month: string;
  amount: number;
  paid: number;
  status: "paid" | "pending" | "overdue" | "partial";
  date: string;
  method: string;
};
export type Ticket = {
  id: string;
  title: string;
  tenant: string;
  unit: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "assigned" | "in-progress" | "resolved" | "confirmed";
  assignee?: string;
  cost?: number;
  date: string;
  photo: string;
};

const img = (id: number) =>
  `https://images.unsplash.com/photo-${id}?w=600&h=400&fit=crop&auto=format`;

export const properties: Property[] = [
  {
    id: "p1",
    name: "Sunset Heights",
    location: "Westlands, Nairobi",
    type: "Apartment Block",
    img: img("1612637968894-660373e23b03"),
    units: 24,
    occupied: 21,
  },
  {
    id: "p2",
    name: "Garden View Courts",
    location: "Karen, Nairobi",
    type: "Bungalows",
    img: img("1574362848149-11496d93a7c7"),
    units: 8,
    occupied: 7,
  },
  {
    id: "p3",
    name: "Skyline Towers",
    location: "Kilimani, Nairobi",
    type: "High-Rise",
    img: img("1545324418-cc1a3fa10c00"),
    units: 36,
    occupied: 30,
  },
  {
    id: "p4",
    name: "Palm Court",
    location: "Lavington, Nairobi",
    type: "Serviced Apartments",
    img: img("1565953522043-baea26b83b7e"),
    units: 12,
    occupied: 10,
  },
  {
    id: "p5",
    name: "Riverside Villas",
    location: "Nakuru",
    type: "Townhouses",
    img: img("1595330449916-e7c3e1962bd3"),
    units: 10,
    occupied: 6,
  },
];

const AM = [
  "Water included",
  "Parking",
  "Balcony",
  "Borehole",
  "CCTV",
  "Lift",
  "Backup Generator",
  "Fibre Internet",
];

export const units: Unit[] = [
  {
    id: "u1",
    property: "Sunset Heights",
    label: "A-101",
    floor: 1,
    beds: 2,
    rent: 52000,
    deposit: 104000,
    status: "occupied",
    published: false,
    img: img("1612637968894-660373e23b03"),
    amenities: AM.slice(0, 4),
    tenantId: "t1",
  },
  {
    id: "u2",
    property: "Sunset Heights",
    label: "A-102",
    floor: 1,
    beds: 1,
    rent: 35000,
    deposit: 70000,
    status: "available",
    published: true,
    img: img("1560448204-e02f11c3d0e2"),
    amenities: AM.slice(0, 3),
    availableFrom: "Oct 1, 2026",
  },
  {
    id: "u3",
    property: "Sunset Heights",
    label: "B-203",
    floor: 2,
    beds: 3,
    rent: 78000,
    deposit: 156000,
    status: "occupied",
    published: false,
    img: img("1564078516393-cf04bd966897"),
    amenities: AM.slice(0, 5),
    tenantId: "t2",
  },
  {
    id: "u4",
    property: "Sunset Heights",
    label: "B-205",
    floor: 2,
    beds: 2,
    rent: 55000,
    deposit: 110000,
    status: "reserved",
    published: false,
    img: img("1460317442991-0ec209397118"),
    amenities: AM.slice(1, 5),
  },
  {
    id: "u5",
    property: "Garden View Courts",
    label: "GV-1",
    floor: 0,
    beds: 4,
    rent: 135000,
    deposit: 270000,
    status: "occupied",
    published: false,
    img: img("1574362848149-11496d93a7c7"),
    amenities: AM.slice(0, 4),
    tenantId: "t3",
  },
  {
    id: "u6",
    property: "Garden View Courts",
    label: "GV-2",
    floor: 0,
    beds: 3,
    rent: 98000,
    deposit: 196000,
    status: "maintenance",
    published: false,
    img: img("1574362848149-11496d93a7c7"),
    amenities: AM.slice(2, 6),
  },
  {
    id: "u7",
    property: "Garden View Courts",
    label: "GV-3",
    floor: 0,
    beds: 4,
    rent: 140000,
    deposit: 280000,
    status: "available",
    published: true,
    img: img("1574362848149-11496d93a7c7"),
    amenities: AM,
    availableFrom: "Sep 30, 2026",
  },
  {
    id: "u8",
    property: "Skyline Towers",
    label: "ST-1402",
    floor: 14,
    beds: 1,
    rent: 42000,
    deposit: 84000,
    status: "occupied",
    published: false,
    img: img("1545324418-cc1a3fa10c00"),
    amenities: AM.slice(3, 8),
    tenantId: "t4",
  },
  {
    id: "u9",
    property: "Skyline Towers",
    label: "ST-1205",
    floor: 12,
    beds: 2,
    rent: 68000,
    deposit: 136000,
    status: "available",
    published: true,
    img: img("1545324418-cc1a3fa10c00"),
    amenities: AM.slice(2, 8),
    availableFrom: "Now",
  },
  {
    id: "u10",
    property: "Skyline Towers",
    label: "ST-901",
    floor: 9,
    beds: 3,
    rent: 92000,
    deposit: 184000,
    status: "occupied",
    published: false,
    img: img("1545324418-cc1a3fa10c00"),
    amenities: AM.slice(1, 6),
    tenantId: "t5",
  },
  {
    id: "u11",
    property: "Palm Court",
    label: "PC-305",
    floor: 3,
    beds: 2,
    rent: 75000,
    deposit: 150000,
    status: "occupied",
    published: false,
    img: img("1565953522043-baea26b83b7e"),
    amenities: AM.slice(0, 6),
    tenantId: "t6",
  },
  {
    id: "u12",
    property: "Palm Court",
    label: "PC-201",
    floor: 2,
    beds: 2,
    rent: 72000,
    deposit: 144000,
    status: "available",
    published: true,
    img: img("1565953522043-baea26b83b7e"),
    amenities: AM.slice(0, 5),
    availableFrom: "Oct 5, 2026",
  },
  {
    id: "u13",
    property: "Riverside Villas",
    label: "RV-2",
    floor: 0,
    beds: 3,
    rent: 65000,
    deposit: 130000,
    status: "available",
    published: false,
    img: img("1595330449916-e7c3e1962bd3"),
    amenities: AM.slice(0, 4),
    availableFrom: "Now",
  },
  {
    id: "u14",
    property: "Riverside Villas",
    label: "RV-4",
    floor: 0,
    beds: 3,
    rent: 68000,
    deposit: 136000,
    status: "occupied",
    published: false,
    img: img("1595330449916-e7c3e1962bd3"),
    amenities: AM.slice(0, 5),
    tenantId: "t7",
  },
];

export const tenants: Tenant[] = [
  {
    id: "t1",
    name: "Amina Yusuf",
    unit: "A-101",
    property: "Sunset Heights",
    phone: "+254 712 345 678",
    status: "active",
    moveIn: "Mar 12, 2025",
    leaseEnd: "Mar 11, 2027",
    balance: 0,
    rating: 4.6,
    img: img("1494790108377-be9c29b29330"),
  },
  {
    id: "t2",
    name: "Daniel Mwangi",
    unit: "B-203",
    property: "Sunset Heights",
    phone: "+254 720 111 222",
    status: "active",
    moveIn: "Jan 5, 2026",
    leaseEnd: "Nov 4, 2026",
    balance: 55000,
    rating: 4.2,
    img: img("1500648767791-00dcc994a43e"),
  },
  {
    id: "t3",
    name: "Sarah Njeri",
    unit: "GV-1",
    property: "Garden View Courts",
    phone: "+254 733 555 444",
    status: "active",
    moveIn: "Aug 20, 2024",
    leaseEnd: "Oct 19, 2026",
    balance: 0,
    rating: 4.9,
    img: img("1438761681033-6461ffad8d80"),
  },
  {
    id: "t4",
    name: "Brian Otieno",
    unit: "ST-1402",
    property: "Skyline Towers",
    phone: "+254 701 987 654",
    status: "moving-out",
    moveIn: "Oct 10, 2025",
    moveOut: "Oct 15, 2026",
    leaseEnd: "Oct 15, 2026",
    balance: 0,
    rating: 4.4,
    img: img("1507003211169-0a1dd7228f2d"),
  },
  {
    id: "t5",
    name: "Faith Wanjiru",
    unit: "ST-901",
    property: "Skyline Towers",
    phone: "+254 745 222 888",
    status: "active",
    moveIn: "Feb 1, 2026",
    leaseEnd: "Jan 31, 2027",
    balance: 92000,
    rating: 4.1,
    img: img("1544005313-94ddf0286df2"),
  },
  {
    id: "t6",
    name: "John Kamau",
    unit: "PC-305",
    property: "Palm Court",
    phone: "+254 799 333 777",
    status: "moving-in",
    moveIn: "Oct 5, 2026",
    leaseEnd: "Oct 4, 2027",
    balance: 0,
    rating: 5,
    img: img("1552058544-f2b08422138a"),
  },
  {
    id: "t7",
    name: "Grace Achieng",
    unit: "RV-4",
    property: "Riverside Villas",
    phone: "+254 710 444 999",
    status: "active",
    moveIn: "Jun 15, 2025",
    leaseEnd: "Jun 14, 2027",
    balance: 0,
    rating: 4.8,
    img: img("1494790108377-be9c29b29330"),
  },
  {
    id: "t8",
    name: "Peter Mwaura",
    unit: "A-104",
    property: "Sunset Heights",
    phone: "+254 726 876 543",
    status: "past",
    moveIn: "Jan 2024",
    moveOut: "Dec 2025",
    leaseEnd: "—",
    balance: 0,
    rating: 4.5,
    img: img("1560250097-0b93528c311a"),
  },
];

export const bookings: Booking[] = [
  {
    id: "b1",
    name: "Kevin Mutiso",
    unit: "A-102",
    property: "Sunset Heights",
    date: "Sep 26, 2026",
    status: "pending",
    phone: "+254 715 222 333",
    note: "Wants to move in by mid-October. Salaried, NGO.",
  },
  {
    id: "b2",
    name: "Lucy Wairimu",
    unit: "ST-1205",
    property: "Skyline Towers",
    date: "Sep 24, 2026",
    viewing: "Sep 30, 2026 · 2:00 PM",
    status: "viewing",
    phone: "+254 733 909 090",
    note: "Requested an afternoon viewing.",
  },
  {
    id: "b3",
    name: "Collins Kiptoo",
    unit: "GV-3",
    property: "Garden View Courts",
    date: "Sep 20, 2026",
    status: "approved",
    phone: "+254 711 654 321",
    note: "Approved. Deposit paid, lease being drafted.",
  },
  {
    id: "b4",
    name: "Mercy Chebet",
    unit: "PC-201",
    property: "Palm Court",
    date: "Sep 18, 2026",
    status: "pending",
    phone: "+254 720 456 111",
    note: "Family of three, prefers furnished.",
  },
  {
    id: "b5",
    name: "Alex Omondi",
    unit: "GV-3",
    property: "Garden View Courts",
    date: "Sep 12, 2026",
    status: "rejected",
    phone: "+254 799 100 200",
    note: "Move-in date did not align.",
  },
  {
    id: "b6",
    name: "Naomi Wangari",
    unit: "RV-2",
    property: "Riverside Villas",
    date: "Sep 22, 2026",
    viewing: "Oct 1, 2026 · 11:00 AM",
    status: "viewing",
    phone: "+254 714 020 304",
    note: "Relocating from Mombasa.",
  },
];

export const payments: Payment[] = [
  {
    id: "pay1",
    tenant: "Amina Yusuf",
    unit: "A-101",
    month: "Sep 2026",
    amount: 52000,
    paid: 52000,
    status: "paid",
    date: "Sep 5, 2026",
    method: "M-Pesa",
  },
  {
    id: "pay2",
    tenant: "Daniel Mwangi",
    unit: "B-203",
    month: "Sep 2026",
    amount: 78000,
    paid: 0,
    status: "overdue",
    date: "Sep 5, 2026",
    method: "—",
  },
  {
    id: "pay3",
    tenant: "Sarah Njeri",
    unit: "GV-1",
    month: "Sep 2026",
    amount: 135000,
    paid: 135000,
    status: "paid",
    date: "Sep 3, 2026",
    method: "Bank Transfer",
  },
  {
    id: "pay4",
    tenant: "Faith Wanjiru",
    unit: "ST-901",
    month: "Sep 2026",
    amount: 92000,
    paid: 40000,
    status: "partial",
    date: "Sep 9, 2026",
    method: "M-Pesa",
  },
  {
    id: "pay5",
    tenant: "Brian Otieno",
    unit: "ST-1402",
    month: "Sep 2026",
    amount: 42000,
    paid: 42000,
    status: "paid",
    date: "Sep 2, 2026",
    method: "M-Pesa",
  },
  {
    id: "pay6",
    tenant: "Grace Achieng",
    unit: "RV-4",
    month: "Sep 2026",
    amount: 68000,
    paid: 68000,
    status: "paid",
    date: "Sep 6, 2026",
    method: "M-Pesa",
  },
  {
    id: "pay7",
    tenant: "John Kamau",
    unit: "PC-305",
    month: "Oct 2026",
    amount: 75000,
    paid: 75000,
    status: "paid",
    date: "Sep 20, 2026",
    method: "M-Pesa",
  },
  {
    id: "pay8",
    tenant: "Amina Yusuf",
    unit: "A-101",
    month: "Oct 2026",
    amount: 52000,
    paid: 0,
    status: "pending",
    date: "Oct 5, 2026",
    method: "—",
  },
  {
    id: "pay9",
    tenant: "Sarah Njeri",
    unit: "GV-1",
    month: "Oct 2026",
    amount: 135000,
    paid: 0,
    status: "pending",
    date: "Oct 3, 2026",
    method: "—",
  },
  {
    id: "pay10",
    tenant: "Faith Wanjiru",
    unit: "ST-901",
    month: "Aug 2026",
    amount: 92000,
    paid: 92000,
    status: "paid",
    date: "Aug 5, 2026",
    method: "M-Pesa",
  },
];

export const tickets: Ticket[] = [
  {
    id: "tk1",
    title: "Leaking kitchen tap",
    tenant: "Amina Yusuf",
    unit: "A-101",
    priority: "medium",
    status: "assigned",
    assignee: "Joseph (Plumber)",
    date: "Sep 24, 2026",
    photo: img("1585357575250-8816b1d1b0b6"),
  },
  {
    id: "tk2",
    title: "No hot water in shower",
    tenant: "Faith Wanjiru",
    unit: "ST-901",
    priority: "high",
    status: "in-progress",
    assignee: "Bob Heat Co.",
    cost: 8500,
    date: "Sep 22, 2026",
    photo: img("1581092160562-40aa08e78837"),
  },
  {
    id: "tk3",
    title: "Broken window latch",
    tenant: "Grace Achieng",
    unit: "RV-4",
    priority: "low",
    status: "open",
    date: "Sep 25, 2026",
    photo: img("1504307651251-52d26864bd49"),
  },
  {
    id: "tk4",
    title: "Power outage — block B",
    tenant: "Daniel Mwangi",
    unit: "B-203",
    priority: "urgent",
    status: "in-progress",
    assignee: "KPLC / Electrician",
    cost: 12000,
    date: "Sep 26, 2026",
    photo: img("1517420704952-d2f4e1e86c74"),
  },
  {
    id: "tk5",
    title: "Repainted living room",
    tenant: "Sarah Njeri",
    unit: "GV-1",
    priority: "low",
    status: "confirmed",
    assignee: "SmartPaint Ltd",
    cost: 22000,
    date: "Sep 10, 2026",
    photo: img("1560448075-bb485b067938"),
  },
  {
    id: "tk6",
    title: "Gate intercom fault",
    tenant: "John Kamau",
    unit: "PC-305",
    priority: "medium",
    status: "resolved",
    assignee: "TechFix",
    cost: 6500,
    date: "Sep 18, 2026",
    photo: img("1558002038-105590718785"),
  },
];

export const activity = [
  {
    icon: "pay",
    text: "Amina Yusuf paid KSh 52,000 rent for A-101 via M-Pesa",
    time: "12 min ago",
    color: GREEN,
  },
  {
    icon: "book",
    text: "New booking request from Kevin Mutiso for A-102",
    time: "1 hr ago",
    color: BLUE,
  },
  {
    icon: "fix",
    text: "Daniel Mwangi reported urgent power outage in B-203",
    time: "2 hrs ago",
    color: RED,
  },
  {
    icon: "user",
    text: "John Kamau completed move-in to PC-305",
    time: "5 hrs ago",
    color: ORANGE,
  },
  {
    icon: "book",
    text: "Lucy Wairimu scheduled a viewing for ST-1205",
    time: "Yesterday",
    color: BLUE,
  },
  {
    icon: "fix",
    text: "Sarah Njeri confirmed resolution of repaint ticket",
    time: "Yesterday",
    color: GREEN,
  },
];

// ─── Small UI helpers ─────────
const Badge = ({ text, color }: { text: string; color: string }) => (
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
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </span>
);

const STATUS_COLORS: Record<string, string> = {
  available: GREEN,
  occupied: BLUE,
  reserved: AMBER,
  maintenance: RED,
  published: GREEN,
  draft: LIGHT,
  active: GREEN,
  "moving-in": BLUE,
  "moving-out": AMBER,
  past: LIGHT,
  pending: AMBER,
  viewing: BLUE,
  approved: GREEN,
  rejected: RED,
  paid: GREEN,
  overdue: RED,
  partial: AMBER,
  open: RED,
  assigned: BLUE,
  "in-progress": AMBER,
  resolved: GREEN,
  confirmed: GREEN,
  low: LIGHT,
  medium: AMBER,
  high: RED,
  urgent: RED,
};

const StatusBadge = ({ s }: { s: string }) => (
  <Badge text={s} color={STATUS_COLORS[s] ?? MID} />
);

const Card = ({
  children,
  style,
  onClick,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
  onClick?: () => void;
}) => (
  <div
    onClick={onClick}
    style={{
      background: CARD,
      borderRadius: 14,
      border: `1px solid ${LINE}`,
      padding: 20,
      ...style,
    }}
  >
    {children}
  </div>
);

const Btn = ({
  children,
  onClick,
  variant = "primary",
  small,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  small?: boolean;
  disabled?: boolean;
}) => (
  <button
    onClick={onClick}
    style={{
      cursor: "pointer",
      borderRadius: 8,
      border: variant === "ghost" ? `1px solid ${LINE}` : "none",
      background:
        variant === "primary"
          ? ORANGE
          : variant === "danger"
            ? `${RED}15`
            : "none",
      color: variant === "primary" ? "#fff" : variant === "danger" ? RED : MID,
      padding: small ? "5px 12px" : "9px 16px",
      fontWeight: 600,
      fontSize: small ? 12 : 13,
      fontFamily: "'Inter', sans-serif",
      whiteSpace: "nowrap",
    }}
    disabled={disabled}
  >
    {children}
  </button>
);

// ─── App state store (lifted so pages share mutations) ────────────────
type Store = {
  units: Unit[];
  bookings: Booking[];
  payments: Payment[];
  tickets: Ticket[];
};

// ─── Page: Overview ───────────
function Overview({ store }: { store: Store }) {
  const totalUnits = properties.reduce(
    (total, property) => total + property.units,
    0,
  );
  const occupiedUnits = properties.reduce(
    (total, property) => total + property.occupied,
    0,
  );
  const occ = Math.round((occupiedUnits / totalUnits) * 100);
  const monthPayments = store.payments.filter(
    (payment) => payment.month === "Sep 2026",
  );
  const collected = monthPayments.reduce((a, p) => a + p.paid, 0);
  const expected = monthPayments.reduce((a, p) => a + p.amount, 0);
  const outstanding = monthPayments.reduce(
    (total, payment) => total + payment.amount - payment.paid,
    0,
  );
  const upcomingPayments = store.payments.filter(
    (payment) => payment.month === "Oct 2026" && payment.status !== "paid",
  );
  const upcomingTotal = upcomingPayments.reduce(
    (total, payment) => total + payment.amount - payment.paid,
    0,
  );
  const openTickets = store.tickets.filter(
    (t) => t.status !== "resolved" && t.status !== "confirmed",
  );
  const pendingBookings = store.bookings.filter((b) => b.status === "pending");

  const kpis = [
    {
      label: "Properties",
      value: String(properties.filter((property) => !property.archived).length),
      sub: "across your portfolio",
      icon: <IcoBuild s={20} c={NAVY} />,
      trend: "",
      up: true,
    },
    {
      label: "Rental units",
      value: String(totalUnits),
      sub: "managed across properties",
      icon: <IcoHome s={20} c={BLUE} />,
      trend: "",
      up: true,
    },
    {
      label: "Occupied units",
      value: String(occupiedUnits),
      sub: `${occ}% portfolio occupancy`,
      icon: <IcoUsers s={20} c={GREEN} />,
      trend: "",
      up: true,
    },
    {
      label: "Vacant units",
      value: String(totalUnits - occupiedUnits),
      sub: "ready to let",
      icon: <IcoTag s={20} c={AMBER} />,
      trend: "",
      up: true,
    },
    {
      label: "Active tenants",
      value: String(
        tenants.filter((tenant) => tenant.status === "active").length,
      ),
      sub: "current tenancies",
      icon: <IcoUsers s={20} c={BLUE} />,
      trend: "",
      up: true,
    },
    {
      label: "Pending bookings",
      value: String(pendingBookings.length),
      sub: "awaiting review",
      icon: <IcoCal s={20} c={AMBER} />,
      trend: "+2",
      up: true,
    },
    {
      label: "Monthly Revenue",
      value: fK(collected),
      sub: `of ${fK(expected)} expected`,
      icon: <IcoWallet s={20} c={ORANGE} />,
      trend: "+8.2%",
      up: true,
    },
    {
      label: "Outstanding rent",
      value: fK(outstanding),
      sub: "remaining for September",
      icon: <IcoWallet s={20} c={RED} />,
      trend: "",
      up: true,
    },
    {
      label: "Upcoming payments",
      value: String(upcomingPayments.length),
      sub: `${fK(upcomingTotal)} due in October`,
      icon: <IcoCal s={20} c={BLUE} />,
      trend: "",
      up: true,
    },
    {
      label: "Open maintenance",
      value: String(openTickets.length),
      sub: `${openTickets.filter((t) => t.priority === "urgent").length} urgent requests`,
      icon: <IcoWrench s={20} c={RED} />,
      trend: "",
      up: true,
    },
  ];

  // Revenue bar chart (last 6 months, mock)
  const bars = [
    { m: "Apr", v: 386000 },
    { m: "May", v: 402000 },
    { m: "Jun", v: 371000 },
    { m: "Jul", v: 428000 },
    { m: "Aug", v: 455000 },
    { m: "Sep", v: collected },
  ];
  const maxBar = Math.max(...bars.map((b) => b.v));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 12,
        }}
      >
        {kpis.map((k) => (
          <Card
            key={k.label}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 7,
              padding: 16,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 500, color: MID }}>
                {k.label}
              </span>
              {k.icon}
            </div>
            <div style={{ fontSize: 23, fontWeight: 800, color: DARK }}>
              {k.value}
            </div>
            <div
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                fontSize: 12,
                color: LIGHT,
              }}
            >
              {k.trend && (
                <span style={{ color: k.up ? GREEN : RED, fontWeight: 600 }}>
                  {k.trend}
                </span>
              )}
              {k.sub}
            </div>
          </Card>
        ))}
      </div>

      <div
        style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}
        className="dash-two-col"
      >
        <Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 16,
            }}
          >
            <h3 style={{ fontSize: 15, fontWeight: 700, color: DARK }}>
              Revenue — last 6 months
            </h3>
            <span style={{ fontSize: 12, color: LIGHT }}>
              Sep 2026 in progress
            </span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              gap: 14,
              height: 180,
            }}
          >
            {bars.map((b, i) => (
              <div
                key={b.m}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span style={{ fontSize: 11, color: MID, fontWeight: 600 }}>
                  {fM(b.v)}
                </span>
                <div
                  style={{
                    width: "100%",
                    height: `${(b.v / maxBar) * 130}px`,
                    background: i === bars.length - 1 ? ORANGE : NAVY + "22",
                    borderRadius: 8,
                    transition: "height 0.4s",
                  }}
                />
                <span style={{ fontSize: 11, color: LIGHT }}>{b.m}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 14,
            }}
          >
            Recent activity
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {activity.slice(0, 5).map((a, i) => (
              <div
                key={i}
                style={{ display: "flex", gap: 10, alignItems: "flex-start" }}
              >
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: a.color,
                    marginTop: 5,
                    flexShrink: 0,
                  }}
                />
                <div>
                  <div style={{ fontSize: 13, color: DARK, lineHeight: 1.4 }}>
                    {a.text}
                  </div>
                  <div style={{ fontSize: 11, color: LIGHT }}>{a.time}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}
        className="dash-two-col"
      >
        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 14,
            }}
          >
            Occupancy by property
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {properties.map((p) => {
              const pct = Math.round((p.occupied / p.units) * 100);
              return (
                <div key={p.id}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      marginBottom: 4,
                    }}
                  >
                    <span style={{ fontWeight: 600, color: DARK }}>
                      {p.name}
                    </span>
                    <span style={{ color: MID }}>
                      {p.occupied}/{p.units} · {pct}%
                    </span>
                  </div>
                  <div style={{ height: 8, background: BG, borderRadius: 4 }}>
                    <div
                      style={{
                        height: "100%",
                        width: pct + "%",
                        background: pct > 85 ? GREEN : pct > 60 ? ORANGE : RED,
                        borderRadius: 4,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 14,
            }}
          >
            <h3 style={{ fontSize: 15, fontWeight: 700, color: DARK }}>
              Payments needing attention
            </h3>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {store.payments
              .filter((p) => p.status !== "paid")
              .slice(0, 5)
              .map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    background: BG,
                    borderRadius: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: DARK }}>
                      {p.tenant}
                    </div>
                    <div style={{ fontSize: 11, color: LIGHT }}>
                      {p.unit} · {p.month}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: p.status === "overdue" ? RED : DARK,
                      }}
                    >
                      {fK(p.amount - p.paid)}
                    </div>
                    <StatusBadge s={p.status} />
                  </div>
                </div>
              ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Page: Properties ─────────
function PropertiesPage({
  onOpenUnits,
}: {
  onOpenUnits?: (propName: string) => void;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
        gap: 16,
      }}
    >
      {properties.map((p) => {
        const pct = Math.round((p.occupied / p.units) * 100);
        return (
          <Card
            key={p.id}
            style={{
              padding: 0,
              overflow: "hidden",
              cursor: onOpenUnits ? "pointer" : "default",
              transition: "box-shadow 0.2s, transform 0.2s",
            }}
            onClick={() => onOpenUnits?.(p.name)}
          >
            <div style={{ height: 140, overflow: "hidden" }}>
              <img
                src={p.img}
                alt={p.name}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
            <div style={{ padding: 16 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: DARK }}>
                    {p.name}
                  </h3>
                  <div
                    style={{
                      fontSize: 12,
                      color: LIGHT,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <IcoPin s={12} /> {p.location}
                  </div>
                </div>
                <Badge text={p.type} color={NAVY} />
              </div>
              <div
                style={{
                  margin: "14px 0 6px",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                }}
              >
                <span style={{ color: MID }}>
                  {p.occupied}/{p.units} occupied
                </span>
                <span
                  style={{
                    fontWeight: 700,
                    color: pct > 85 ? GREEN : pct > 60 ? ORANGE : RED,
                  }}
                >
                  {pct}%
                </span>
              </div>
              <div style={{ height: 8, background: BG, borderRadius: 4 }}>
                <div
                  style={{
                    height: "100%",
                    width: pct + "%",
                    background: pct > 85 ? GREEN : pct > 60 ? ORANGE : RED,
                    borderRadius: 4,
                  }}
                />
              </div>
              <div
                style={{
                  marginTop: 12,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: 11, color: LIGHT }}>
                  Click to view units
                </span>
                <span style={{ fontSize: 12, fontWeight: 600, color: NAVY }}>
                  View units →
                </span>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ─── Page: Units ──────────────
function UnitsPage({
  store,
  setStore,
  propFilter: propFilterProp = "all",
  setPropFilter,
  openAdd = false,
  onCloseAdd,
}: {
  store: Store;
  setStore: React.Dispatch<React.SetStateAction<Store>>;
  propFilter?: string;
  setPropFilter?: (v: string) => void;
  openAdd?: boolean;
  onCloseAdd?: () => void;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const propFilter = setPropFilter ? propFilterProp : "all";

  const shown = store.units.filter(
    (u) =>
      (filter === "all" || u.status === filter) &&
      (propFilter === "all" || u.property === propFilter) &&
      (u.label.toLowerCase().includes(q.toLowerCase()) ||
        u.property.toLowerCase().includes(q.toLowerCase())),
  );

  const togglePublish = (id: string) =>
    setStore((s) => ({
      ...s,
      units: s.units.map((u) =>
        u.id === id ? { ...u, published: !u.published } : u,
      ),
    }));

  const addUnit = (u: {
    property: string;
    label: string;
    floor: number;
    beds: number;
    rent: number;
    deposit: number;
  }) => {
    const n = store.units.length + 1;
    setStore((s) => ({
      ...s,
      units: [
        {
          id: "u-new-" + n,
          property: u.property,
          label: u.label,
          floor: u.floor,
          beds: u.beds,
          rent: u.rent,
          deposit: u.deposit,
          status: "available",
          published: true,
          img: img(1560448204 - (n % 4) * 2),
          amenities: ["Wi-Fi", "Water"],
        },
        ...s.units,
      ],
    }));
    onCloseAdd?.();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: CARD,
            border: `1px solid ${LINE}`,
            borderRadius: 10,
            padding: "8px 12px",
            flex: 1,
            minWidth: 220,
          }}
        >
          <IcoSearch s={15} c={LIGHT} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search units or properties..."
            style={{
              border: "none",
              outline: "none",
              background: "none",
              fontSize: 13,
              width: "100%",
              fontFamily: "'Inter', sans-serif",
            }}
          />
        </div>
        {["all", "available", "reserved", "occupied", "maintenance"].map(
          (f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                cursor: "pointer",
                border: "none",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 600,
                textTransform: "capitalize",
                background: filter === f ? NAVY : CARD,
                color: filter === f ? "#fff" : MID,
                outline: filter === f ? "none" : `1px solid ${LINE}`,
              }}
            >
              {f}
            </button>
          ),
        )}
      </div>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 13,
              minWidth: 760,
            }}
          >
            <thead>
              <tr
                style={{
                  textAlign: "left",
                  color: LIGHT,
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: 0.6,
                }}
              >
                {[
                  "Unit",
                  "Property",
                  "Beds",
                  "Rent / mo",
                  "Status",
                  "Listing",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "12px 16px",
                      borderBottom: `1px solid ${LINE}`,
                      fontWeight: 600,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => {
                const t = tenants.find((x) => x.id === u.tenantId);
                return (
                  <tr key={u.id} style={{ borderBottom: `1px solid ${LINE}` }}>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontWeight: 700,
                        color: DARK,
                      }}
                    >
                      {u.label}
                    </td>
                    <td style={{ padding: "12px 16px", color: MID }}>
                      {u.property}
                    </td>
                    <td style={{ padding: "12px 16px", color: MID }}>
                      {u.beds}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontWeight: 600,
                        color: DARK,
                      }}
                    >
                      {fK(u.rent)}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <StatusBadge s={u.status} />
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <StatusBadge s={u.published ? "published" : "draft"} />
                      {t && u.status === "occupied" && (
                        <div
                          style={{ fontSize: 11, color: LIGHT, marginTop: 3 }}
                        >
                          {t.name}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <Btn
                        small
                        variant="ghost"
                        onClick={() => togglePublish(u.id)}
                      >
                        {u.published ? "Unpublish" : "Publish"}
                      </Btn>
                    </td>
                  </tr>
                );
              })}
              {shown.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{ padding: 32, textAlign: "center", color: LIGHT }}
                  >
                    No units match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Page: Tenants ────────────
function TenantsPage({ store }: { store: Store }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [detail, setDetail] = useState<Tenant | null>(null);

  const shown = tenants.filter(
    (t) =>
      (filter === "all" || t.status === filter) &&
      (t.name.toLowerCase().includes(q.toLowerCase()) ||
        t.unit.toLowerCase().includes(q.toLowerCase()) ||
        t.property.toLowerCase().includes(q.toLowerCase())),
  );
  const tPayments = (t: Tenant) =>
    store.payments.filter((p) => p.tenant === t.name);
  const tTickets = (t: Tenant) =>
    store.tickets.filter((k) => k.tenant === t.name);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: CARD,
            border: `1px solid ${LINE}`,
            borderRadius: 10,
            padding: "8px 12px",
            flex: 1,
            minWidth: 220,
          }}
        >
          <IcoSearch s={15} c={LIGHT} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tenants..."
            style={{
              border: "none",
              outline: "none",
              background: "none",
              fontSize: 13,
              width: "100%",
              fontFamily: "'Inter', sans-serif",
            }}
          />
        </div>
        {["all", "active", "moving-in", "moving-out", "past"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              cursor: "pointer",
              border: "none",
              borderRadius: 8,
              padding: "8px 14px",
              fontSize: 12,
              fontWeight: 600,
              textTransform: "capitalize",
              background: filter === f ? NAVY : CARD,
              color: filter === f ? "#fff" : MID,
              outline: filter === f ? "none" : `1px solid ${LINE}`,
            }}
          >
            {f === "all" ? "All tenants" : f}
          </button>
        ))}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: 16,
        }}
      >
        {shown.map((t) => (
          <Card
            key={t.id}
            onClick={() => setDetail(t)}
            style={{ cursor: "pointer", transition: "box-shadow 0.2s" }}
          >
            <div
              style={{
                display: "flex",
                gap: 12,
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <img
                src={t.img}
                alt={t.name}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  objectFit: "cover",
                }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: DARK }}>
                  {t.name}
                </div>
                <div style={{ fontSize: 12, color: LIGHT }}>
                  {t.unit} · {t.property}
                </div>
              </div>
              <StatusBadge s={t.status} />
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                fontSize: 12,
                color: MID,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Phone</span>
                <span style={{ color: DARK, fontWeight: 500 }}>{t.phone}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Lease ends</span>
                <span style={{ color: DARK, fontWeight: 500 }}>
                  {t.leaseEnd}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Balance</span>
                <span
                  style={{
                    fontWeight: 700,
                    color: t.balance > 0 ? RED : GREEN,
                  }}
                >
                  {t.balance > 0 ? fK(t.balance) : "Clear"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Rating</span>
                <span style={{ color: ORANGE, fontWeight: 700 }}>
                  ★ {t.rating}
                </span>
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
                paddingTop: 12,
                borderTop: `1px solid ${LINE}`,
                fontSize: 11,
                color: NAVY,
                fontWeight: 600,
              }}
            >
              View profile →
            </div>
          </Card>
        ))}
        {shown.length === 0 && (
          <Card
            style={{ gridColumn: "1 / -1", textAlign: "center", color: LIGHT }}
          >
            No tenants match your filters.
          </Card>
        )}
      </div>

      {/* Tenant detail drawer */}
      {detail && (
        <div
          onClick={() => setDetail(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            zIndex: 300,
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(460px, 100vw)",
              height: "100vh",
              background: CARD,
              overflowY: "auto",
              padding: 24,
              boxShadow: "-16px 0 48px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 16,
              }}
            >
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <img
                  src={detail.img}
                  alt={detail.name}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 18, color: DARK }}>
                    {detail.name}
                  </div>
                  <div style={{ fontSize: 12, color: LIGHT }}>
                    {detail.unit} · {detail.property}
                  </div>
                  <div style={{ marginTop: 4 }}>
                    <StatusBadge s={detail.status} />
                  </div>
                </div>
              </div>
              <button
                onClick={() => setDetail(null)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: MID,
                }}
              >
                <IcoX s={20} />
              </button>
            </div>
            <div
              style={{
                display: "flex",
                gap: 8,
                marginBottom: 18,
                flexWrap: "wrap",
              }}
            >
              <Btn small>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <IcoMail s={13} c="#fff" /> Message
                </span>
              </Btn>
              <Btn small variant="ghost">
                Renew lease
              </Btn>
              <Btn small variant="ghost">
                Documents ({tPayments(detail).length + 2})
              </Btn>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                marginBottom: 18,
              }}
            >
              {[
                ["Phone", detail.phone],
                ["Move-in", detail.moveIn],
                ["Lease ends", detail.leaseEnd],
                ["Balance", detail.balance > 0 ? fK(detail.balance) : "Clear"],
              ].map(([k, v]) => (
                <div
                  key={k}
                  style={{
                    background: BG,
                    borderRadius: 10,
                    padding: "10px 12px",
                  }}
                >
                  <div style={{ fontSize: 10, color: LIGHT, fontWeight: 600 }}>
                    {String(k).toUpperCase()}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: DARK }}>
                    {v}
                  </div>
                </div>
              ))}
            </div>
            <h4
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: DARK,
                marginBottom: 8,
              }}
            >
              Payment history
            </h4>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                marginBottom: 18,
              }}
            >
              {tPayments(detail).map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: BG,
                    borderRadius: 10,
                    padding: "10px 12px",
                    fontSize: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: DARK }}>
                      {p.month}
                    </div>
                    <div style={{ color: LIGHT }}>{p.method}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, color: DARK }}>
                      {fK(p.paid)}
                    </div>
                    <StatusBadge s={p.status} />
                  </div>
                </div>
              ))}
              {tPayments(detail).length === 0 && (
                <div style={{ fontSize: 12, color: LIGHT }}>
                  No payment records yet.
                </div>
              )}
            </div>
            <h4
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: DARK,
                marginBottom: 8,
              }}
            >
              Maintenance requests
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {tTickets(detail).map((k) => (
                <div
                  key={k.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: BG,
                    borderRadius: 10,
                    padding: "10px 12px",
                    fontSize: 12,
                  }}
                >
                  <span style={{ fontWeight: 600, color: DARK }}>
                    {k.title}
                  </span>
                  <StatusBadge s={k.status} />
                </div>
              ))}
              {tTickets(detail).length === 0 && (
                <div style={{ fontSize: 12, color: LIGHT }}>
                  No requests on record.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Page: Bookings ───────────
function BookingsPage({
  store,
  setStore,
}: {
  store: Store;
  setStore: React.Dispatch<React.SetStateAction<Store>>;
}) {
  const [leaseBusyId, setLeaseBusyId] = useState<string | null>(null);
  const [leaseFlash, setLeaseFlash] = useState("");

  const handleCreateLease = async (b: Booking) => {
    if (!b.dbId) return;
    setLeaseBusyId(b.id);
    setLeaseFlash("");
    try {
      await createLeaseFromBooking(b.dbId);
      setLeaseFlash(
        `Draft lease created for ${b.name} — find it under Leases. The tenant has been notified.`,
      );
    } catch (e) {
      setLeaseFlash(
        e instanceof Error ? `Could not create lease: ${e.message}` : "Could not create lease.",
      );
    } finally {
      setLeaseBusyId(null);
    }
  };

  const decide = (id: string, status: "approved" | "rejected") => {
    const booking = store.bookings.find((b) => b.id === id);
    // Persist to the backend when this is a real DB booking; mock/demo rows
    // (no dbId) stay local-only as before.
    if (booking?.dbId) {
      void updateBookingStatus(booking.dbId, status).catch((e: unknown) => {
        setLeaseFlash(
          e instanceof Error ? `Could not ${status} booking: ${e.message}` : "Update failed.",
        );
      });
    }
    return setStore((s) => ({
      ...s,
      bookings: s.bookings.map((b) => (b.id === id ? { ...b, status } : b)),
    }));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {leaseFlash ? (
        <div
          role="status"
          style={{
            background: NAVY + "0D",
            border: `1px solid ${NAVY}22`,
            borderRadius: 10,
            padding: "10px 14px",
            fontSize: 13,
            fontWeight: 600,
            color: NAVY,
          }}
        >
          {leaseFlash}
        </div>
      ) : null}
      {store.bookings.map((b) => (
        <Card
          key={b.id}
          style={{
            display: "flex",
            gap: 16,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 12,
              background: NAVY + "12",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <IcoUsers s={24} c={NAVY} />
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontWeight: 700, fontSize: 14, color: DARK }}>
                {b.name}
              </span>
              <StatusBadge s={b.status} />
            </div>
            <div style={{ fontSize: 12, color: LIGHT, marginTop: 3 }}>
              {b.unit} · {b.property} · applied {b.date}
              {b.viewing && ` · viewing ${b.viewing}`}
            </div>
            <div
              style={{
                fontSize: 12,
                color: MID,
                marginTop: 4,
                fontStyle: "italic",
              }}
            >
              {b.note}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {b.status === "pending" && (
              <>
                <Btn small onClick={() => decide(b.id, "approved")}>
                  Approve
                </Btn>
                <Btn
                  small
                  variant="danger"
                  onClick={() => decide(b.id, "rejected")}
                >
                  Reject
                </Btn>
              </>
            )}
            {b.status === "approved" && (
              <>
                <Badge text="Deposit paid" color={GREEN} />
                {b.dbId ? (
                  <Btn
                    small
                    onClick={() => void handleCreateLease(b)}
                    disabled={leaseBusyId === b.id}
                  >
                    {leaseBusyId === b.id ? "Creating…" : "Create lease"}
                  </Btn>
                ) : null}
              </>
            )}
            {b.status === "viewing" && <Badge text="Scheduled" color={BLUE} />}
          </div>
        </Card>
      ))}
    </div>
  );
}

// ─── Page: Leases ───────────
function LeasesPage() {
  const [leases, setLeases] = useState<Lease[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    fetchLandlordLeases()
      .then(setLeases)
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Could not load leases."),
      );
  }, []);

  const activate = async (lease: Lease) => {
    setBusyId(lease.id);
    setError("");
    try {
      const updated = await updateLease(lease.id, { status: "active" });
      setLeases((prev) =>
        (prev ?? []).map((l) => (l.id === updated.id ? updated : l)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update lease.");
    } finally {
      setBusyId(null);
    }
  };

  const recordRent = async (lease: Lease) => {
    setBusyId(lease.id);
    setError("");
    try {
      const period = new Date().toISOString().slice(0, 7);
      await recordLeasePayment(lease.id, {
        kind: "rent",
        amount: lease.monthly_rent,
        period,
      });
      setLeases((prev) => (prev ?? []).map((l) => (l.id === lease.id ? { ...l } : l)));
      setError("");
      setLeases(await fetchLandlordLeases());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record payment.");
    } finally {
      setBusyId(null);
    }
  };

  if (leases === null) {
    return <Card>Loading leases…</Card>;
  }
  if (leases.length === 0) {
    return (
      <Card>
        <div style={{ textAlign: "center", padding: "30px 0", color: LIGHT }}>
          <div style={{ fontSize: 34, marginBottom: 10 }}>📜</div>
          <div style={{ fontWeight: 700, color: DARK }}>No leases yet</div>
          <p style={{ fontSize: 13, marginTop: 6 }}>
            Approve a booking on the Bookings page, then press
            <b> Create lease</b> to start a tenancy.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {error ? (
        <div
          style={{
            background: "#FEECEC",
            border: "1px solid #F3D0D0",
            borderRadius: 10,
            padding: "10px 14px",
            fontSize: 13,
            fontWeight: 600,
            color: "#B42318",
          }}
        >
          {error}
        </div>
      ) : null}
      {leases.map((lease) => (
        <Card
          key={lease.id}
          style={{
            display: "flex",
            gap: 16,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 12,
              background: NAVY + "12",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              fontSize: 22,
            }}
          >
            📜
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontWeight: 700, fontSize: 14, color: DARK }}>
                {lease.property_name}
              </span>
              <StatusBadge s={lease.status} />
            </div>
            <div style={{ fontSize: 12, color: LIGHT, marginTop: 3 }}>
              {lease.tenant_name} · from {lease.start_date}
              {lease.end_date ? ` to ${lease.end_date}` : " · ongoing"}
            </div>
            <div style={{ fontSize: 12, color: MID, marginTop: 4 }}>
              Rent {fK(lease.monthly_rent)}/mo · deposit {fK(lease.deposit_paid)}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {lease.status === "draft" ? (
              <Btn
                small
                disabled={busyId === lease.id}
                onClick={() => void activate(lease)}
              >
                {busyId === lease.id ? "Working…" : "Activate"}
              </Btn>
            ) : null}
            {lease.status === "active" ? (
              <Btn
                small
                disabled={busyId === lease.id}
                onClick={() => void recordRent(lease)}
              >
                {busyId === lease.id ? "Working…" : `Record ${fK(lease.monthly_rent)} rent`}
              </Btn>
            ) : null}
          </div>
        </Card>
      ))}
    </div>
  );
}

// ─── Page: Payments ───────────
function PaymentsPage({
  store,
  setStore,
}: {
  store: Store;
  setStore: React.Dispatch<React.SetStateAction<Store>>;
}) {
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const record = (id: string) =>
    setStore((s) => ({
      ...s,
      payments: s.payments.map((p) =>
        p.id === id
          ? { ...p, paid: p.amount, status: "paid" as const, method: "M-Pesa" }
          : p,
      ),
    }));

  const sum = (st: string) =>
    store.payments
      .filter((p) => p.status === st)
      .reduce((a, p) => a + p.amount, 0);
  const outstanding = store.payments.reduce((a, p) => a + p.amount - p.paid, 0);
  const collected = store.payments.reduce((a, p) => a + p.paid, 0);
  const shown = store.payments.filter(
    (p) =>
      (filter === "all" || p.status === filter) &&
      (p.tenant.toLowerCase().includes(q.toLowerCase()) ||
        p.unit.toLowerCase().includes(q.toLowerCase()) ||
        p.month.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
        }}
      >
        {[
          {
            l: "Collected",
            v: fM(collected),
            c: GREEN,
          },
          { l: "Outstanding", v: fM(outstanding), c: RED },
          { l: "Overdue", v: fM(sum("overdue")), c: RED },
          { l: "Pending", v: fM(sum("pending")), c: AMBER },
          { l: "Partial", v: fM(sum("partial")), c: BLUE },
        ].map((k) => (
          <Card
            key={k.l}
            style={{
              padding: "14px 16px",
              borderLeft: `3px solid ${k.c}`,
            }}
          >
            <div style={{ fontSize: 11, color: LIGHT, fontWeight: 600 }}>
              {k.l.toUpperCase()}
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: DARK }}>
              {k.v}
            </div>
          </Card>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: CARD,
            border: `1px solid ${LINE}`,
            borderRadius: 10,
            padding: "8px 12px",
            flex: 1,
            minWidth: 220,
          }}
        >
          <IcoSearch s={15} c={LIGHT} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tenant, unit or month..."
            style={{
              border: "none",
              outline: "none",
              background: "none",
              fontSize: 13,
              width: "100%",
              fontFamily: "'Inter', sans-serif",
            }}
          />
        </div>
        {["all", "paid", "pending", "overdue", "partial"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              cursor: "pointer",
              border: "none",
              borderRadius: 8,
              padding: "8px 14px",
              fontSize: 12,
              fontWeight: 600,
              textTransform: "capitalize",
              background: filter === f ? NAVY : CARD,
              color: filter === f ? "#fff" : MID,
              outline: filter === f ? "none" : `1px solid ${LINE}`,
            }}
          >
            {f === "all" ? "All" : f}
          </button>
        ))}
      </div>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 13,
              minWidth: 720,
            }}
          >
            <thead>
              <tr
                style={{
                  textAlign: "left",
                  color: LIGHT,
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: 0.6,
                }}
              >
                {[
                  "Tenant",
                  "Unit",
                  "Month",
                  "Amount",
                  "Paid",
                  "Status",
                  "Method",
                  "",
                ].map((h, i) => (
                  <th
                    key={i}
                    style={{
                      padding: "12px 16px",
                      borderBottom: `1px solid ${LINE}`,
                      fontWeight: 600,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} style={{ borderBottom: `1px solid ${LINE}` }}>
                  <td
                    style={{
                      padding: "12px 16px",
                      fontWeight: 600,
                      color: DARK,
                    }}
                  >
                    {p.tenant}
                  </td>
                  <td style={{ padding: "12px 16px", color: MID }}>{p.unit}</td>
                  <td style={{ padding: "12px 16px", color: MID }}>
                    {p.month}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      color: DARK,
                      fontWeight: 600,
                    }}
                  >
                    {fK(p.amount)}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      color: p.paid === p.amount ? GREEN : MID,
                    }}
                  >
                    {fK(p.paid)}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <StatusBadge s={p.status} />
                  </td>
                  <td style={{ padding: "12px 16px", color: MID }}>
                    {p.method}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    {p.status !== "paid" ? (
                      <Btn small onClick={() => record(p.id)}>
                        Record payment
                      </Btn>
                    ) : (
                      <Btn small variant="ghost">
                        Receipt
                      </Btn>
                    )}
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    style={{ padding: 32, textAlign: "center", color: LIGHT }}
                  >
                    No payments match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Page: Maintenance ────────────────
function MaintenancePage({
  store,
  setStore,
}: {
  store: Store;
  setStore: React.Dispatch<React.SetStateAction<Store>>;
}) {
  const advance = (id: string) =>
    setStore((s) => ({
      ...s,
      tickets: s.tickets.map((t) => {
        if (t.id !== id) return t;
        const flow: Ticket["status"][] = [
          "open",
          "assigned",
          "in-progress",
          "resolved",
          "confirmed",
        ];
        return {
          ...t,
          status: flow[Math.min(flow.indexOf(t.status) + 1, flow.length - 1)],
        };
      }),
    }));

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
        gap: 16,
      }}
    >
      {store.tickets.map((t) => (
        <Card key={t.id}>
          <img
            src={t.photo}
            alt={t.title}
            style={{
              width: "100%",
              height: 120,
              objectFit: "cover",
              borderRadius: 10,
              marginBottom: 12,
            }}
          />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 6,
            }}
          >
            <span style={{ fontWeight: 700, fontSize: 14, color: DARK }}>
              {t.title}
            </span>
            <StatusBadge s={t.priority} />
          </div>
          <div style={{ fontSize: 12, color: LIGHT, marginBottom: 8 }}>
            {t.tenant} · {t.unit} · {t.date}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <StatusBadge s={t.status} />
            {t.cost != null && (
              <span style={{ fontSize: 12, fontWeight: 600, color: DARK }}>
                {fK(t.cost)}
              </span>
            )}
          </div>
          {t.assignee && (
            <div style={{ fontSize: 12, color: MID, marginBottom: 10 }}>
              Assigned to <b>{t.assignee}</b>
            </div>
          )}
          {t.status !== "confirmed" && (
            <Btn small onClick={() => advance(t.id)}>
              {t.status === "open"
                ? "Assign"
                : t.status === "assigned"
                  ? "Start work"
                  : t.status === "in-progress"
                    ? "Mark resolved"
                    : "Confirm (tenant)"}
            </Btn>
          )}
        </Card>
      ))}
    </div>
  );
}

// ─── Shell: Sidebar + routing ─────────
export const LANDLORD_DASHBOARD_PATHS = {
  overview: "/landlord/dashboard",
  properties: "/landlord/properties",
  "marketplace-listings": "/landlord/listings",
  units: "/landlord/units",
  tenants: "/landlord/tenants",
  bookings: "/landlord/bookings",
  leases: "/landlord/leases",
  payments: "/landlord/payments",
  maintenance: "/landlord/maintenance",
  vacancies: "/landlord/vacancies",
  communities: "/landlord/communities",
  messages: "/landlord/messages",
  analytics: "/landlord/analytics",
  notifications: "/landlord/notifications",
  settings: "/landlord/settings",
} as const;

export type LandlordDashboardPage = keyof typeof LANDLORD_DASHBOARD_PATHS;

export function landlordDashboardPageFromPath(
  pathname: string,
): LandlordDashboardPage | null {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  switch (normalizedPath) {
    case LANDLORD_DASHBOARD_PATHS.overview:
      return "overview";
    case LANDLORD_DASHBOARD_PATHS.properties:
      return "properties";
    case LANDLORD_DASHBOARD_PATHS["marketplace-listings"]:
      return "marketplace-listings";
    case LANDLORD_DASHBOARD_PATHS.units:
      return "units";
    case LANDLORD_DASHBOARD_PATHS.tenants:
      return "tenants";
    case LANDLORD_DASHBOARD_PATHS.bookings:
      return "bookings";
    case LANDLORD_DASHBOARD_PATHS.leases:
      return "leases";
    case LANDLORD_DASHBOARD_PATHS.payments:
      return "payments";
    case LANDLORD_DASHBOARD_PATHS.maintenance:
      return "maintenance";
    case LANDLORD_DASHBOARD_PATHS.vacancies:
      return "vacancies";
    case LANDLORD_DASHBOARD_PATHS.communities:
      return "communities";
    case LANDLORD_DASHBOARD_PATHS.messages:
      return "messages";
    case LANDLORD_DASHBOARD_PATHS.analytics:
      return "analytics";
    case LANDLORD_DASHBOARD_PATHS.notifications:
      return "notifications";
    case LANDLORD_DASHBOARD_PATHS.settings:
      return "settings";
    default:
      return null;
  }
}

export function isLandlordDashboardPath(pathname: string): boolean {
  return landlordDashboardPageFromPath(pathname) !== null;
}

const NAV_ITEMS = [
  { id: "overview", label: "Dashboard", icon: IcoGrid },
  { id: "properties", label: "Properties", icon: IcoBuild },
  { id: "marketplace-listings", label: "Marketplace listings", icon: IcoTag },
  { id: "units", label: "Units", icon: IcoHome },
  { id: "tenants", label: "Tenants", icon: IcoUsers },
  { id: "bookings", label: "Bookings", icon: IcoCal },
  { id: "leases", label: "Leases", icon: IcoHome },
  { id: "payments", label: "Rent & Payments", icon: IcoWallet },
  { id: "maintenance", label: "Maintenance", icon: IcoWrench },
  { id: "vacancies", label: "Vacancies", icon: IcoTag },
  { id: "communities", label: "Communities", icon: IcoWa },
  { id: "messages", label: "Messages", icon: IcoChat },
  { id: "analytics", label: "Analytics & Reports", icon: IcoChart },
  { id: "notifications", label: "Notifications", icon: IcoBell },
  { id: "settings", label: "Settings", icon: IcoGear },
] as const;

export default function LandlordDashboard({
  onSignOut,
}: {
  onSignOut: () => void
}) {
  const session = useContext(SessionContext);
  const sessionName = session?.name || "Verified member";
  const sessionRoleLabel = session?.roleLabel ?? null;
  const [openAddUnit, setOpenAddUnit] = useState(false);
  const [unitPropFilter, setUnitPropFilter] = useState("all");
  const [page, setPage] = useState<LandlordDashboardPage>(
    () => landlordDashboardPageFromPath(window.location.pathname) ?? "overview",
  );
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [store, setStore] = useState<Store>({
    units,
    bookings,
    payments,
    tickets,
  });

  const navigateToPage = (nextPage: LandlordDashboardPage) => {
    setPage(nextPage);
    const nextPath = LANDLORD_DASHBOARD_PATHS[nextPage];
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
    }
  };

  useEffect(() => {
    const syncPageWithLocation = () => {
      const nextPage = landlordDashboardPageFromPath(
        window.location.pathname,
      );
      if (nextPage) setPage(nextPage);
    };
    window.addEventListener("popstate", syncPageWithLocation);
    return () => window.removeEventListener("popstate", syncPageWithLocation);
  }, []);

  // Load real booking requests submitted through the app (e.g. by tenants).
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetchLandlordBookings()
        .then((rows) => {
          if (cancelled || rows.length === 0) return;
          setStore((s) => {
            const live = rows.map((r) => ({
              id: `db-${r.id}`,
              dbId: r.id,
              name: r.name,
              unit: r.move_in_date ? `Move-in ${r.move_in_date}` : "—",
              property: r.property || "General",
              date: new Date(r.created_at).toLocaleDateString(),
              status: r.status,
              phone: r.phone,
              note: r.message || `Phone: ${r.phone}`,
            }));
            // Keep mock/demo entries that aren't mirrored by live rows.
            const liveKeys = new Set(live.map((b) => `${b.name}|${b.property}|${b.phone}`));
            const merged = [
              ...live,
              ...s.bookings.filter(
                (b) => !liveKeys.has(`${b.name}|${b.property}|${b.phone}`),
              ),
            ];
            return { ...s, bookings: merged };
          });
        })
        .catch(() => {
          // Non-critical: demo data remains visible.
        });
    load();
    const timer = setInterval(load, 15000); // poll every 15s
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const openUnitsFor = (propName: string) => {
    setUnitPropFilter(propName);
    navigateToPage("units");
    setOpen(false);
  };

  const pendingCount = store.bookings.filter(
    (b) => b.status === "pending",
  ).length;
  const urgentCount = store.tickets.filter(
    (t) => t.priority === "urgent" && t.status !== "confirmed",
  ).length;

  // Live landlord notifications (booking requests from members)
  const [liveNotifs, setLiveNotifs] = useState<LandlordNotification[]>([]);
  const liveUnread = liveNotifs.filter((n) => n.unread).length;

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetchLandlordNotifications().then((rows) => {
        if (!cancelled) setLiveNotifs(rows);
      });
    load();
    const timer = setInterval(load, 15000); // poll every 15s
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const pages: Record<string, React.ReactNode> = {
    overview: <Overview store={store} />,
    properties: <PropertiesPage onOpenUnits={openUnitsFor} />,
    "marketplace-listings": <LandlordListingsPage />,
    units: (
      <UnitsPage
        store={store}
        setStore={setStore}
        propFilter={unitPropFilter}
        setPropFilter={setUnitPropFilter}
        openAdd={openAddUnit}
        onCloseAdd={() => setOpenAddUnit(false)}
      />
    ),
    tenants: <TenantsPage store={store} />,
    bookings: <BookingsPage store={store} setStore={setStore} />,
    leases: <LeasesPage />,
    payments: <PaymentsPage store={store} setStore={setStore} />,
    maintenance: <MaintenancePage store={store} setStore={setStore} />,
    vacancies: <VacanciesPage store={store} setStore={setStore} />,
    communities: <CommunitiesPage />,
    messages: <MessagesPage />,
    analytics: <AnalyticsPage store={store} />,
    notifications: <NotificationsPage />,
    settings: <SettingsPage />,
  };

  const titles: Record<string, string> = {
    overview: "Dashboard Overview",
    properties: "Properties",
    "marketplace-listings": "Marketplace Listings",
    units: "Units",
    tenants: "Tenants",
    bookings: "Booking Requests",
    leases: "Leases",
    payments: "Rent & Payments",
    maintenance: "Maintenance",
    vacancies: "Vacancies",
    communities: "Communities",
    messages: "Messages",
    analytics: "Analytics & Reports",
    notifications: "Notifications",
    settings: "Settings",
  };

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: BG,
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Sidebar */}
      <aside
        className="dash-sidebar"
        style={{
          width: 240,
          background: NAVY,
          color: "#fff",
          padding: "20px 14px",
          display: "flex",
          flexDirection: "column",
          position: "sticky",
          top: 0,
          height: "100vh",
          flexShrink: 0,
        }}
      >
        <div style={{ marginBottom: 16, padding: "0 8px" }}>
          <div
            style={{ fontWeight: 800, fontSize: 18, letterSpacing: "-0.5px" }}
          >
            yudo <span style={{ color: ORANGE }}>ot</span>
          </div>
          <div
            style={{
              fontSize: 9,
              letterSpacing: 2,
              color: "rgba(255,255,255,0.6)",
              textTransform: "uppercase",
            }}
          >
            Landlord Portal
          </div>
        </div>
        <nav
          aria-label="Landlord dashboard"
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 4,
            minHeight: 0,
            overflowY: "auto",
            paddingBottom: 12,
          }}
        >
          {NAV_ITEMS.map((n) => {
            const Icon = n.icon;
            const active = page === n.id;
            return (
              <button
                key={n.id}
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  navigateToPage(n.id);
                  setOpen(false);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "11px 14px",
                  borderRadius: 10,
                  border: "none",
                  cursor: "pointer",
                  textAlign: "left",
                  fontSize: 14,
                  fontWeight: active ? 600 : 400,
                  flexShrink: 0,
                  color: active ? "#fff" : "rgba(255,255,255,0.65)",
                  background: active ? ORANGE : "transparent",
                }}
              >
                <Icon s={17} c={active ? "#fff" : "currentColor"} />
                <span style={{ flex: 1 }}>{n.label}</span>
                {n.id === "bookings" && pendingCount > 0 && (
                  <span
                    style={{
                      background: active ? "#fff" : ORANGE,
                      color: active ? ORANGE : "#fff",
                      borderRadius: 10,
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "2px 7px",
                    }}
                  >
                    {pendingCount}
                  </span>
                )}
                {n.id === "maintenance" && urgentCount > 0 && (
                  <span
                    style={{
                      background: RED,
                      color: "#fff",
                      borderRadius: 10,
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "2px 7px",
                    }}
                  >
                    {urgentCount}
                  </span>
                )}
                {n.id === "messages" && (
                  <span
                    style={{
                      background: BLUE,
                      color: "#fff",
                      borderRadius: 10,
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "2px 7px",
                    }}
                  >
                    2
                  </span>
                )}
                {n.id === "vacancies" &&
                  store.units.filter((u) => u.status === "available").length >
                    0 && (
                    <span
                      style={{
                        background: GREEN,
                        color: "#fff",
                        borderRadius: 10,
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 7px",
                      }}
                    >
                      {
                        store.units.filter((u) => u.status === "available")
                          .length
                      }
                    </span>
                  )}
              </button>
            );
          })}
        </nav>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "12px 8px",
              borderTop: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <img
              src={img("1472099621-95934824342f")}
              alt="Landlord"
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                objectFit: "cover",
              }}
            />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{sessionName}</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
                {sessionRoleLabel || "Verified member"}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              width: "100%",
              padding: "10px 12px",
              border: "1px solid rgba(255,255,255,0.18)",
              borderRadius: 10,
              background: "rgba(255,255,255,0.06)",
              color: "rgba(255,255,255,0.82)",
              cursor: "pointer",
              textAlign: "left",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 17l5-5-5-5" />
              <path d="M15 12H3" />
              <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 28px" }}>
        {/* Topbar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 22,
          }}
        >
          <button
            className="dash-menu-btn"
            onClick={() => setOpen((o) => !o)}
            style={{
              display: "none",
              background: CARD,
              border: `1px solid ${LINE}`,
              borderRadius: 10,
              padding: 8,
              cursor: "pointer",
            }}
          >
            <IcoMenu s={18} c={DARK} />
          </button>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: DARK, flex: 1 }}>
            {titles[page]}
          </h1>
          <button
            onClick={() => navigateToPage("notifications")}
            style={{
              position: "relative",
              background: CARD,
              border: `1px solid ${LINE}`,
              borderRadius: 10,
              padding: 9,
              cursor: "pointer",
            }}
          >
            <IcoBell s={17} c={MID} />
            {pendingCount + urgentCount + liveUnread > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: -3,
                  right: -3,
                  background: RED,
                  color: "#fff",
                  borderRadius: "50%",
                  width: 16,
                  height: 16,
                  fontSize: 9,
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {pendingCount + urgentCount + liveUnread}
              </span>
            )}
          </button>
          <Btn
            onClick={() => {
              navigateToPage("units");
              setOpenAddUnit(true);
            }}
          >
            <span
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <IcoPlus s={14} c="#fff" /> Add Unit
            </span>
          </Btn>
        </div>

        {pages[page]}

        {openAddUnit && (
          <AddUnitModal
            onClose={() => setOpenAddUnit(false)}
            onAdd={(u) => {
              const n = store.units.length + 1;
              setStore((s) => ({
                ...s,
                units: [
                  {
                    id: "u-new-" + n,
                    property: u.property,
                    label: u.label,
                    floor: u.floor,
                    beds: u.beds,
                    rent: u.rent,
                    deposit: u.deposit,
                    status: "available",
                    published: true,
                    img: img(1560448204),
                    amenities: ["Water included", "Parking", "CCTV"],
                    availableFrom: "Now",
                  },
                  ...s.units,
                ],
              }));
              setOpenAddUnit(false);
              navigateToPage("units");
            }}
          />
        )}
      </main>

      {/* Mobile sidebar overlay */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            zIndex: 200,
          }}
          className="dash-overlay"
        />
      )}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        .dash-sidebar { z-index: 210; }
        .dash-menu-btn { display: none !important; }
        @media (max-width: 900px) {
          .dash-sidebar { position: fixed; left: ${open ? 0 : -260}px; transition: left 0.25s; }
          .dash-menu-btn { display: flex !important; }
          .dash-two-col { grid-template-columns: 1fr !important; }
          .dash-msg-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

// ─── Page: Vacancies ──────────
function VacanciesPage({
  store,
  setStore,
}: {
  store: Store;
  setStore: React.Dispatch<React.SetStateAction<Store>>;
}) {
  const vac = store.units.filter((u) => u.status === "available");
  const togglePublish = (id: string) =>
    setStore((s) => ({
      ...s,
      units: s.units.map((u) =>
        u.id === id ? { ...u, published: !u.published } : u,
      ),
    }));
  const inquiries = (u: Unit) =>
    store.bookings.filter(
      (b) =>
        b.unit === u.label &&
        (b.status === "pending" || b.status === "viewing"),
    ).length;
  const bookingsFor = (u: Unit) =>
    store.bookings.filter((b) => b.unit === u.label && b.status !== "rejected")
      .length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 13, color: MID, flex: 1 }}>
          {vac.length} available units · {vac.filter((u) => u.published).length}{" "}
          live on the Yudo OT marketplace
        </span>
        <Btn
          onClick={() =>
            setStore((s) => ({
              ...s,
              units: s.units.map((u) =>
                u.status === "available" ? { ...u, published: true } : u,
              ),
            }))
          }
        >
          Publish all vacancies
        </Btn>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: 16,
        }}
      >
        {vac.map((u) => {
          const prop = properties.find((p) => p.name === u.property);
          return (
            <Card key={u.id} style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ position: "relative", height: 150 }}>
                <img
                  src={u.img}
                  alt={u.label}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: 12,
                    left: 12,
                    display: "flex",
                    gap: 6,
                  }}
                >
                  <Badge
                    text={u.published ? "Live on marketplace" : "Draft"}
                    color={u.published ? GREEN : LIGHT}
                  />
                </div>
              </div>
              <div style={{ padding: 16 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: DARK }}>
                      {u.label} · {u.beds} bed
                    </h3>
                    <div
                      style={{
                        fontSize: 12,
                        color: LIGHT,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <IcoPin s={12} /> {prop?.location} · {u.property}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 800, color: NAVY }}>
                      {fK(u.rent)}
                    </div>
                    <div style={{ fontSize: 10, color: LIGHT }}>per month</div>
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: 14,
                    margin: "12px 0",
                    fontSize: 12,
                    color: MID,
                    flexWrap: "wrap",
                  }}
                >
                  <span>
                    <b style={{ color: DARK }}>Available:</b>{" "}
                    {u.availableFrom ?? "Now"}
                  </span>
                  <span>
                    <b style={{ color: DARK }}>Inquiries:</b> {inquiries(u)}
                  </span>
                  <span>
                    <b style={{ color: DARK }}>Bookings:</b> {bookingsFor(u)}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Btn small onClick={() => togglePublish(u.id)}>
                    {u.published ? "Unpublish" : "Publish to Yudo OT"}
                  </Btn>
                  <Btn small variant="ghost">
                    Schedule viewing
                  </Btn>
                </div>
              </div>
            </Card>
          );
        })}
        {vac.length === 0 && (
          <Card
            style={{ gridColumn: "1 / -1", textAlign: "center", color: LIGHT }}
          >
            No vacant units — 100% occupancy. 🎉
          </Card>
        )}
      </div>
    </div>
  );
}

// ─── Page: Communities ─────────
const COMMUNITIES = [
  {
    id: "c1",
    name: "Sunset Heights Tenants",
    members: 21,
    channel: "WhatsApp",
    unread: 3,
    img: img("1612637968894-660373e23b03"),
    last: "Amina: Is the water schedule changing this week?",
  },
  {
    id: "c2",
    name: "Skyline Towers Tenants",
    members: 30,
    channel: "In-app",
    unread: 0,
    img: img("1545324418-cc1a3fa10c00"),
    last: "You: Lift maintenance on Friday 10 AM",
  },
  {
    id: "c3",
    name: "Garden View Courts",
    members: 7,
    channel: "WhatsApp",
    unread: 1,
    img: img("1574362848149-11496d93a7c7"),
    last: "Sarah: Thank you for the quick repaint!",
  },
];

const ANNOUNCEMENTS = [
  {
    id: "a1",
    title: "Water shut-off — Thursday 9 AM to 2 PM",
    to: "Sunset Heights Tenants",
    sent: "Sep 25, 2026 · via WhatsApp + In-app",
    seen: "18/21 read",
  },
  {
    id: "a2",
    title: "Rent receipts for September now available",
    to: "All communities",
    sent: "Sep 20, 2026 · In-app",
    seen: "46/58 read",
  },
];

function CommunitiesPage() {
  const [draft, setDraft] = useState("");
  const [target, setTarget] = useState("All communities");
  const [posted, setPosted] = useState(ANNOUNCEMENTS);

  return (
    <div
      style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 16 }}
      className="dash-two-col"
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 14,
            }}
          >
            <h3 style={{ fontSize: 15, fontWeight: 700, color: DARK }}>
              Tenant communities
            </h3>
            <Btn small>
              <span
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <IcoPlus s={13} c="#fff" /> New community
              </span>
            </Btn>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {COMMUNITIES.map((c) => (
              <div
                key={c.id}
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  padding: "10px 12px",
                  background: BG,
                  borderRadius: 12,
                  cursor: "pointer",
                }}
              >
                <img
                  src={c.img}
                  alt={c.name}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 10,
                    objectFit: "cover",
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{ fontWeight: 700, fontSize: 13, color: DARK }}
                    >
                      {c.name}
                    </span>
                    <Badge
                      text={c.channel}
                      color={c.channel === "WhatsApp" ? GREEN : BLUE}
                    />
                    {c.unread > 0 && (
                      <Badge text={`${c.unread} new`} color={RED} />
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: MID,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {c.last}
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: DARK }}>
                    {c.members}
                  </div>
                  <div style={{ fontSize: 10, color: LIGHT }}>members</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 12,
            }}
          >
            Publish announcement
          </h3>
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            style={{
              width: "100%",
              border: `1px solid ${LINE}`,
              borderRadius: 8,
              padding: "8px 10px",
              fontSize: 13,
              marginBottom: 10,
              fontFamily: "'Inter', sans-serif",
              color: DARK,
              background: CARD,
            }}
          >
            <option>All communities</option>
            {COMMUNITIES.map((c) => (
              <option key={c.id}>{c.name}</option>
            ))}
          </select>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. Borehole maintenance this Saturday — water off from 9 AM."
            rows={3}
            style={{
              width: "100%",
              border: `1px solid ${LINE}`,
              borderRadius: 8,
              padding: "10px 12px",
              fontSize: 13,
              resize: "vertical",
              fontFamily: "'Inter', sans-serif",
              color: DARK,
              marginBottom: 10,
            }}
          />
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Btn
              small
              onClick={() => {
                if (!draft.trim()) return;
                setPosted([
                  {
                    id: "new-" + Date.now(),
                    title: draft.trim(),
                    to: target,
                    sent: "Just now · In-app + WhatsApp",
                    seen: "0 recipients read yet",
                  },
                  ...posted,
                ]);
                setDraft("");
              }}
            >
              <span
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <IcoSend s={13} c="#fff" /> Send announcement
              </span>
            </Btn>
            <span style={{ fontSize: 11, color: LIGHT }}>
              Delivered in-app & via linked WhatsApp groups
            </span>
          </div>
        </Card>

        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 12,
            }}
          >
            Sent announcements
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {posted.map((a) => (
              <div
                key={a.id}
                style={{
                  background: BG,
                  borderRadius: 10,
                  padding: "12px 14px",
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600, color: DARK }}>
                  {a.title}
                </div>
                <div style={{ fontSize: 11, color: LIGHT, marginTop: 4 }}>
                  {a.to} · {a.sent} · {a.seen}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 12,
            }}
          >
            WhatsApp integrations
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {COMMUNITIES.filter((c) => c.channel === "WhatsApp").map((c) => (
              <div
                key={c.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  justifyContent: "space-between",
                  background: BG,
                  borderRadius: 10,
                  padding: "10px 12px",
                }}
              >
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <IcoWa s={20} c={GREEN} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: DARK }}>
                    {c.name}
                  </span>
                </div>
                <Badge text="Connected" color={GREEN} />
              </div>
            ))}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                justifyContent: "space-between",
                background: BG,
                borderRadius: 10,
                padding: "10px 12px",
              }}
            >
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <IcoWa s={20} c={LIGHT} />
                <span style={{ fontSize: 13, fontWeight: 600, color: MID }}>
                  Palm Court Tenants
                </span>
              </div>
              <Btn small variant="ghost">
                Connect
              </Btn>
            </div>
          </div>
        </Card>
        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 12,
            }}
          >
            Complaints to monitor
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { t: "Water pressure complaints — Sunset Heights", n: 4 },
              { t: "Noise reports — Skyline Towers 12th floor", n: 2 },
              { t: "Bins overflow — Garden View", n: 1 },
            ].map((x) => (
              <div
                key={x.t}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  background: BG,
                  borderRadius: 10,
                  padding: "10px 12px",
                  fontSize: 12,
                }}
              >
                <span style={{ color: DARK }}>{x.t}</span>
                <Badge text={`${x.n} mentions`} color={AMBER} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Page: Messages ───────────
const THREADS = [
  {
    id: "m1",
    name: "Amina Yusuf",
    unit: "A-101 · Sunset Heights",
    preview: "Thank you! Noted on the water schedule.",
    time: "12 min",
    unread: 0,
    img: img("1494790108377-be9c29b29330"),
    msgs: [
      { me: false, t: "Hi, will water be off on Thursday?" },
      { me: true, t: "Yes, 9 AM to 2 PM for the borehole service." },
      { me: false, t: "Thank you! Noted on the water schedule." },
    ],
  },
  {
    id: "m2",
    name: "Kevin Mutiso",
    unit: "Booking · A-102",
    preview: "Can I view the unit on Monday instead?",
    time: "1 hr",
    unread: 2,
    img: img("1500648767791-00dcc994a43e"),
    msgs: [
      { me: false, t: "Hello, I applied for A-102. Is it still available?" },
      { me: true, t: "Yes it is. Viewing is set for Sep 30 at 2 PM." },
      { me: false, t: "Can I view the unit on Monday instead?" },
    ],
  },
  {
    id: "m3",
    name: "Faith Wanjiru",
    unit: "ST-901 · Skyline Towers",
    preview: "The heater tech arrived, thank you.",
    time: "3 hrs",
    unread: 0,
    img: img("1544005313-94ddf0286df2"),
    msgs: [{ me: false, t: "The heater tech arrived, thank you." }],
  },
  {
    id: "m4",
    name: "Joseph (Plumber)",
    unit: "Staff · caretaker",
    preview: "Fixed the A-101 tap, invoice attached.",
    time: "Yesterday",
    unread: 0,
    img: img("1560250097-0b93528c311a"),
    msgs: [{ me: false, t: "Fixed the A-101 tap, invoice attached." }],
  },
];

function MessagesPage() {
  const [active, setActive] = useState(THREADS[0]);
  const [draft, setDraft] = useState("");
  const [extra, setExtra] = useState<
    Record<string, { me: boolean; t: string }[]>
  >({});
  const msgs = [...(active?.msgs ?? []), ...(extra[active?.id] ?? [])];

  return (
    <div
      style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 16 }}
      className="dash-msg-grid"
    >
      <Card style={{ padding: 0, overflow: "hidden", height: "72vh" }}>
        <div
          style={{ padding: "14px 16px", borderBottom: `1px solid ${LINE}` }}
        >
          <h3 style={{ fontSize: 15, fontWeight: 700, color: DARK }}>
            Conversations
          </h3>
        </div>
        <div style={{ overflowY: "auto", height: "calc(72vh - 56px)" }}>
          {THREADS.map((t) => (
            <div
              key={t.id}
              onClick={() => setActive(t)}
              style={{
                display: "flex",
                gap: 10,
                padding: "12px 16px",
                cursor: "pointer",
                borderBottom: `1px solid ${LINE}`,
                background: active?.id === t.id ? BG : "transparent",
              }}
            >
              <img
                src={t.img}
                alt={t.name}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  objectFit: "cover",
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 6,
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: 13, color: DARK }}>
                    {t.name}
                  </span>
                  <span style={{ fontSize: 10, color: LIGHT }}>{t.time}</span>
                </div>
                <div style={{ fontSize: 11, color: LIGHT }}>{t.unit}</div>
                <div
                  style={{
                    fontSize: 12,
                    color: t.unread > 0 ? DARK : MID,
                    fontWeight: t.unread > 0 ? 600 : 400,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {t.preview}
                </div>
              </div>
              {t.unread > 0 && (
                <span
                  style={{
                    background: ORANGE,
                    color: "#fff",
                    borderRadius: 10,
                    fontSize: 10,
                    fontWeight: 700,
                    alignSelf: "center",
                    padding: "2px 7px",
                  }}
                >
                  {t.unread}
                </span>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card
        style={{
          padding: 0,
          height: "72vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            padding: "14px 16px",
            borderBottom: `1px solid ${LINE}`,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: DARK }}>
              {active?.name}
            </div>
            <div style={{ fontSize: 11, color: LIGHT }}>{active?.unit}</div>
          </div>
          <Btn small variant="ghost">
            View profile
          </Btn>
        </div>
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          {msgs.map((m, i) => (
            <div
              key={i}
              style={{
                alignSelf: m.me ? "flex-end" : "flex-start",
                maxWidth: "70%",
                background: m.me ? NAVY : BG,
                color: m.me ? "#fff" : DARK,
                borderRadius: 14,
                padding: "10px 14px",
                fontSize: 13,
                lineHeight: 1.45,
              }}
            >
              {m.t}
            </div>
          ))}
        </div>
        <div
          style={{
            borderTop: `1px solid ${LINE}`,
            padding: 12,
            display: "flex",
            gap: 8,
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && draft.trim()) {
                setExtra((x) => ({
                  ...x,
                  [active.id]: [
                    ...(x[active.id] ?? []),
                    { me: true, t: draft.trim() },
                  ],
                }));
                setDraft("");
              }
            }}
            placeholder="Type a message and press Enter..."
            style={{
              flex: 1,
              border: `1px solid ${LINE}`,
              borderRadius: 10,
              padding: "10px 14px",
              fontSize: 13,
              fontFamily: "'Inter', sans-serif",
              outline: "none",
            }}
          />
          <Btn
            small
            onClick={() => {
              if (!draft.trim()) return;
              setExtra((x) => ({
                ...x,
                [active.id]: [
                  ...(x[active.id] ?? []),
                  { me: true, t: draft.trim() },
                ],
              }));
              setDraft("");
            }}
          >
            <IcoSend s={14} c="#fff" />
          </Btn>
        </div>
      </Card>
    </div>
  );
}

// ─── Page: Analytics & Reports ─────────
function AnalyticsPage({ store }: { store: Store }) {
  const totalUnits = properties.reduce((a, p) => a + p.units, 0);
  const occUnits = properties.reduce((a, p) => a + p.occupied, 0);
  const occRate = Math.round((occUnits / totalUnits) * 100);
  const collected = store.payments.reduce((a, p) => a + p.paid, 0);
  const expected = store.payments.reduce((a, p) => a + p.amount, 0);
  const outstanding = expected - collected;
  const collectionRate = Math.round((collected / expected) * 100);
  const approved = store.bookings.filter((b) => b.status === "approved").length;
  const convRate = Math.round((approved / store.bookings.length) * 100);
  const maintCost = store.tickets.reduce((a, t) => a + (t.cost ?? 0), 0);
  const satisfaction =
    Math.round(
      (tenants.reduce((a, t) => a + t.rating, 0) / tenants.length) * 10,
    ) / 10;

  const revenueByProp = properties.map((p) => {
    const u = store.units.filter(
      (x) => x.property === p.name && x.status === "occupied",
    );
    return { name: p.name, v: u.reduce((a, x) => a + x.rent, 0) };
  });
  const maxRev = Math.max(...revenueByProp.map((r) => r.v), 1);

  const trend = [
    { m: "Apr", v: 386000 },
    { m: "May", v: 402000 },
    { m: "Jun", v: 371000 },
    { m: "Jul", v: 428000 },
    { m: "Aug", v: 455000 },
    { m: "Sep", v: collected },
  ];
  const maxT = Math.max(...trend.map((t) => t.v));
  const pts = trend
    .map((t, i) => {
      const x = 20 + (i * 260) / (trend.length - 1);
      const y = 110 - (t.v / maxT) * 90;
      return `${x},${y}`;
    })
    .join(" ");

  const kpis = [
    {
      l: "Monthly Income",
      v: fM(collected),
      s: "+8.2% vs last month",
      c: GREEN,
    },
    {
      l: "Occupancy Rate",
      v: occRate + "%",
      s: `${occUnits} of ${totalUnits} units`,
      c: BLUE,
    },
    {
      l: "Vacancy Rate",
      v: 100 - occRate + "%",
      s: `${totalUnits - occUnits} vacant units`,
      c: AMBER,
    },
    {
      l: "Collection Rate",
      v: collectionRate + "%",
      s: `${fM(outstanding)} outstanding`,
      c: collectionRate > 80 ? GREEN : RED,
    },
    {
      l: "Booking Conversion",
      v: convRate + "%",
      s: `${approved}/${store.bookings.length} approved`,
      c: BLUE,
    },
    { l: "Maintenance Spend", v: fM(maintCost), s: "last 30 days", c: RED },
    {
      l: "Tenant Satisfaction",
      v: satisfaction + "★",
      s: "avg tenant rating",
      c: ORANGE,
    },
    {
      l: "Avg Time to Fill",
      v: "14 days",
      s: "-3 days vs last quarter",
      c: GREEN,
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 12,
        }}
      >
        {kpis.map((k) => (
          <Card
            key={k.l}
            style={{ borderLeft: `3px solid ${k.c}`, padding: "14px 16px" }}
          >
            <div style={{ fontSize: 10, color: LIGHT, fontWeight: 700 }}>
              {k.l.toUpperCase()}
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: DARK }}>
              {k.v}
            </div>
            <div style={{ fontSize: 11, color: k.c }}>{k.s}</div>
          </Card>
        ))}
      </div>

      <div
        style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 16 }}
        className="dash-two-col"
      >
        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 14,
            }}
          >
            Revenue trend — 6 months
          </h3>
          <svg
            width="100%"
            height="150"
            viewBox="0 0 300 130"
            preserveAspectRatio="none"
          >
            <polyline
              points={pts}
              fill="none"
              stroke={ORANGE}
              strokeWidth={3}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {trend.map((t, i) => {
              const x = 20 + (i * 260) / (trend.length - 1);
              const y = 110 - (t.v / maxT) * 90;
              return (
                <g key={t.m}>
                  <circle
                    cx={x}
                    cy={y}
                    r={4}
                    fill={i === trend.length - 1 ? ORANGE : NAVY}
                  />
                  <text
                    x={x}
                    y={126}
                    textAnchor="middle"
                    fontSize={9}
                    fill={MID}
                  >
                    {t.m}
                  </text>
                </g>
              );
            })}
          </svg>
        </Card>
        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 14,
            }}
          >
            Revenue by property (potential)
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {revenueByProp.map((r) => (
              <div key={r.name}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    marginBottom: 4,
                  }}
                >
                  <span style={{ color: DARK, fontWeight: 600 }}>{r.name}</span>
                  <span style={{ color: MID }}>{fM(r.v)}</span>
                </div>
                <div style={{ height: 8, background: BG, borderRadius: 4 }}>
                  <div
                    style={{
                      height: "100%",
                      width: (r.v / maxRev) * 100 + "%",
                      background: NAVY,
                      borderRadius: 4,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <h3
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: DARK,
            marginBottom: 14,
          }}
        >
          Property performance
        </h3>
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 13,
              minWidth: 640,
            }}
          >
            <thead>
              <tr
                style={{
                  textAlign: "left",
                  color: LIGHT,
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: 0.6,
                }}
              >
                {[
                  "Property",
                  "Units",
                  "Occupancy",
                  "Monthly Revenue",
                  "Open Tickets",
                  "Rating",
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "10px 14px",
                      borderBottom: `1px solid ${LINE}`,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {properties.map((p, i) => {
                const pct = Math.round((p.occupied / p.units) * 100);
                const openT = store.tickets.filter(
                  (t) =>
                    t.unit &&
                    store.units.find(
                      (u) => u.label === t.unit && u.property === p.name,
                    ) &&
                    t.status !== "resolved" &&
                    t.status !== "confirmed",
                ).length;
                return (
                  <tr key={p.id} style={{ borderBottom: `1px solid ${LINE}` }}>
                    <td
                      style={{
                        padding: "10px 14px",
                        fontWeight: 700,
                        color: DARK,
                      }}
                    >
                      {p.name}
                    </td>
                    <td style={{ padding: "10px 14px", color: MID }}>
                      {p.units}
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      <Badge
                        text={pct + "%"}
                        color={pct > 85 ? GREEN : pct > 60 ? ORANGE : RED}
                      />
                    </td>
                    <td
                      style={{
                        padding: "10px 14px",
                        fontWeight: 600,
                        color: DARK,
                      }}
                    >
                      {fM(revenueByProp[i].v)}
                    </td>
                    <td
                      style={{ padding: "10px 14px", color: openT ? RED : MID }}
                    >
                      {openT}
                    </td>
                    <td
                      style={{
                        padding: "10px 14px",
                        color: ORANGE,
                        fontWeight: 700,
                      }}
                    >
                      ★ {(4.4 + (i % 3) * 0.2).toFixed(1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Page: Notifications ─────────
type Notif = {
  id: string;
  kind: string;
  text: string;
  time: string;
  unread: boolean;
  channels: string;
};
const NOTIFS: Notif[] = [
  {
    id: "n1",
    kind: "book",
    text: "New booking request from Kevin Mutiso for A-102",
    time: "1 hr ago",
    unread: true,
    channels: "In-app · SMS",
  },
  {
    id: "n2",
    kind: "pay",
    text: "Payment received — Amina Yusuf, KSh 52,000 (M-Pesa)",
    time: "12 min ago",
    unread: true,
    channels: "In-app",
  },
  {
    id: "n3",
    kind: "overdue",
    text: "Rent overdue — Daniel Mwangi, B-203 (Sep 2026)",
    time: "3 hrs ago",
    unread: true,
    channels: "In-app · Email",
  },
  {
    id: "n4",
    kind: "fix",
    text: "URGENT maintenance — power outage in B-203",
    time: "2 hrs ago",
    unread: true,
    channels: "In-app · SMS · Push",
  },
  {
    id: "n5",
    kind: "lease",
    text: "Lease expiring in 30 days — Sarah Njeri (GV-1)",
    time: "Yesterday",
    unread: false,
    channels: "In-app · Email",
  },
  {
    id: "n6",
    kind: "user",
    text: "New tenant registration — John Kamau",
    time: "Yesterday",
    unread: false,
    channels: "In-app",
  },
  {
    id: "n7",
    kind: "book",
    text: "Property inquiry — 3 people viewing RV-2 listing",
    time: "2 days ago",
    unread: false,
    channels: "In-app",
  },
  {
    id: "n8",
    kind: "comm",
    text: "Announcement sent to Sunset Heights Tenants (21 delivered)",
    time: "3 days ago",
    unread: false,
    channels: "WhatsApp · In-app",
  },
  {
    id: "n9",
    kind: "sys",
    text: "System backup completed successfully",
    time: "4 days ago",
    unread: false,
    channels: "In-app",
  },
];
const NOTIF_META: Record<string, { c: string; l: string }> = {
  book: { c: BLUE, l: "Booking" },
  pay: { c: GREEN, l: "Payment" },
  overdue: { c: RED, l: "Overdue" },
  fix: { c: RED, l: "Maintenance" },
  lease: { c: AMBER, l: "Lease" },
  user: { c: BLUE, l: "Tenant" },
  comm: { c: ORANGE, l: "Community" },
  sys: { c: LIGHT, l: "System" },
};

function NotificationsPage() {
  const [live, setLive] = useState<LandlordNotification[]>([]);
  const [items, setItems] = useState(NOTIFS);
  const [tab, setTab] = useState("all");

  useEffect(() => {
    let cancelled = false;
    fetchLandlordNotifications().then((rows) => {
      if (!cancelled && rows.length) {
        setLive(rows);
        setItems([
          ...rows.map((r) => ({
            id: r.id,
            kind: r.kind,
            text: r.text,
            time: formatNotifTime(r.created_at),
            unread: r.unread,
            channels: r.channels,
          })),
          ...NOTIFS,
        ]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const markRead = (id: string) => {
    setItems((s) => s.map((x) => (x.id === id ? { ...x, unread: false } : x)));
    if (live.some((l) => l.id === id)) void markNotificationRead(id);
  };

  const shown = items.filter((n) =>
    tab === "all"
      ? true
      : tab === "unread"
        ? n.unread
        : NOTIF_META[n.kind]?.l.toLowerCase() === tab,
  );
  const unread = items.filter((n) => n.unread).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        {["all", "unread", "booking", "payment", "lease", "community"].map(
          (t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                cursor: "pointer",
                border: "none",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 600,
                textTransform: "capitalize",
                background: tab === t ? NAVY : CARD,
                color: tab === t ? "#fff" : MID,
                outline: tab === t ? "none" : `1px solid ${LINE}`,
              }}
            >
              {t}
              {t === "unread" && unread > 0 && ` (${unread})`}
            </button>
          ),
        )}
        <div style={{ flex: 1 }} />
        <Btn
          small
          variant="ghost"
          onClick={() => {
            setItems((s) => s.map((n) => ({ ...n, unread: false })));
            void markAllNotificationsRead();
          }}
        >
          Mark all as read
        </Btn>
      </div>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        {shown.map((n) => {
          const meta = NOTIF_META[n.kind] ?? NOTIF_META.sys;
          return (
            <div
              key={n.id}
              onClick={() => markRead(n.id)}
              style={{
                display: "flex",
                gap: 12,
                alignItems: "flex-start",
                padding: "14px 18px",
                borderBottom: `1px solid ${LINE}`,
                background: n.unread ? `${ORANGE}0A` : "transparent",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background: n.unread ? meta.c : LINE,
                  marginTop: 5,
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontSize: 13,
                    color: DARK,
                    fontWeight: n.unread ? 600 : 400,
                    lineHeight: 1.45,
                  }}
                >
                  {n.text}
                </div>
                <div style={{ fontSize: 11, color: LIGHT, marginTop: 3 }}>
                  {meta.l} · {n.time} · delivered via {n.channels}
                </div>
              </div>
              <Badge text={meta.l} color={meta.c} />
            </div>
          );
        })}
        {shown.length === 0 && (
          <div
            style={{
              padding: 32,
              textAlign: "center",
              color: LIGHT,
              fontSize: 13,
            }}
          >
            You're all caught up — no notifications here.
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Page: Settings ───────────
function SettingsPage() {
  const [channel, setChannel] = useState({
    app: true,
    sms: true,
    email: true,
    push: false,
    wa: true,
  });
  const [mpesa, setMpesa] = useState("Paybill 555222 · Acc 10034");
  const T = ({
    k,
    l,
    d,
  }: {
    k: keyof typeof channel;
    l: string;
    d: string;
  }) => (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 0",
        borderBottom: `1px solid ${LINE}`,
      }}
    >
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: DARK }}>{l}</div>
        <div style={{ fontSize: 11, color: LIGHT }}>{d}</div>
      </div>
      <button
        onClick={() => setChannel((c) => ({ ...c, [k]: !c[k] }))}
        style={{
          width: 44,
          height: 24,
          borderRadius: 12,
          border: "none",
          cursor: "pointer",
          background: channel[k] ? GREEN : "#D1D5DB",
          position: "relative",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 2,
            left: channel[k] ? 22 : 2,
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: "#fff",
            transition: "left 0.15s",
          }}
        />
      </button>
    </div>
  );

  return (
    <div
      style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}
      className="dash-two-col"
    >
      <Card>
        <h3
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: DARK,
            marginBottom: 12,
          }}
        >
          Landlord profile
        </h3>
        {[
          ["Full name", "Sarah Njeri"],
          ["Email", "sarah@yudoproperties.co.ke"],
          ["Phone", "+254 733 555 444"],
          ["ID / Business no.", "CMA-2291-K"],
        ].map(([k, v]) => (
          <div key={k} style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: LIGHT }}>
              {k.toUpperCase()}
            </label>
            <input
              defaultValue={v}
              style={{
                width: "100%",
                border: `1px solid ${LINE}`,
                borderRadius: 8,
                padding: "9px 12px",
                fontSize: 13,
                fontFamily: "'Inter', sans-serif",
                marginTop: 4,
                color: DARK,
              }}
            />
          </div>
        ))}
        <Btn small>Save profile</Btn>
      </Card>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 12,
            }}
          >
            Payment methods
          </h3>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              background: BG,
              borderRadius: 10,
              padding: "12px 14px",
              marginBottom: 12,
            }}
          >
            <IcoWallet s={20} c={GREEN} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: DARK }}>
                M-Pesa collection
              </div>
              <input
                value={mpesa}
                onChange={(e) => setMpesa(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  background: "none",
                  fontSize: 12,
                  color: MID,
                  width: "100%",
                  fontFamily: "'Inter', sans-serif",
                }}
              />
            </div>
            <Badge text="Active" color={GREEN} />
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              background: BG,
              borderRadius: 10,
              padding: "12px 14px",
            }}
          >
            <IcoWallet s={20} c={BLUE} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: DARK }}>
                Bank transfer
              </div>
              <div style={{ fontSize: 12, color: MID }}>KCB · ****4471</div>
            </div>
            <Badge text="Active" color={GREEN} />
          </div>
        </Card>
        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 8,
            }}
          >
            Notification channels
          </h3>
          <T
            k="app"
            l="In-app notifications"
            d="Always available in the bell menu"
          />
          <T
            k="sms"
            l="SMS alerts"
            d="Urgent items: overdue rent, emergencies"
          />
          <T k="email" l="Email digests" d="Daily summary of activity" />
          <T k="push" l="Push notifications" d="Browser / mobile push" />
          <T k="wa" l="WhatsApp" d="Community announcements to tenant groups" />
        </Card>
        <Card>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: DARK,
              marginBottom: 12,
            }}
          >
            Team & access
          </h3>
          {[
            ["Sarah Njeri", "Owner · Full access"],
            ["Joseph Kimani", "Caretaker · Maintenance only"],
            ["Linda Achieng", "Accountant · Payments only"],
          ].map(([n, r]) => (
            <div
              key={n}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "9px 0",
                borderBottom: `1px solid ${LINE}`,
                fontSize: 13,
              }}
            >
              <span style={{ fontWeight: 600, color: DARK }}>{n}</span>
              <span style={{ color: LIGHT, fontSize: 12 }}>{r}</span>
            </div>
          ))}
          <div style={{ marginTop: 12 }}>
            <Btn small variant="ghost">
              <span
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <IcoPlus s={13} c={MID} /> Invite team member
              </span>
            </Btn>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Modal: Add Unit ─────────
function AddUnitModal({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (u: {
    property: string;
    label: string;
    floor: number;
    beds: number;
    rent: number;
    deposit: number;
  }) => void;
}) {
  const [property, setProperty] = useState(properties[0].name);
  const [label, setLabel] = useState("");
  const [floor, setFloor] = useState(1);
  const [beds, setBeds] = useState(1);
  const [rent, setRent] = useState(35000);
  const [deposit, setDeposit] = useState(70000);

  const field = (l: string, node: React.ReactNode) => (
    <div style={{ marginBottom: 12 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: LIGHT }}>
        {l.toUpperCase()}
      </label>
      {node}
    </div>
  );
  const inputS: React.CSSProperties = {
    width: "100%",
    border: `1px solid ${LINE}`,
    borderRadius: 8,
    padding: "9px 12px",
    fontSize: 13,
    fontFamily: "'Inter', sans-serif",
    marginTop: 4,
    color: DARK,
    background: CARD,
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        zIndex: 300,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: CARD,
          borderRadius: 16,
          padding: 24,
          width: "min(520px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 24px 64px rgba(0,0,0,0.3)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 18,
          }}
        >
          <h3 style={{ fontSize: 18, fontWeight: 800, color: DARK }}>
            Add rental unit
          </h3>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer" }}
          >
            <IcoX s={20} c={MID} />
          </button>
        </div>
        {field(
          "Property",
          <select
            value={property}
            onChange={(e) => setProperty(e.target.value)}
            style={inputS}
          >
            {properties.map((p) => (
              <option key={p.id}>{p.name}</option>
            ))}
          </select>,
        )}
        {field(
          "Unit label (block-floor, e.g. C-304)",
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="C-304"
            style={inputS}
          />,
        )}
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
        >
          {field(
            "Floor",
            <input
              type="number"
              value={floor}
              onChange={(e) => setFloor(+e.target.value)}
              style={inputS}
            />,
          )}
          {field(
            "Bedrooms",
            <input
              type="number"
              value={beds}
              onChange={(e) => setBeds(+e.target.value)}
              style={inputS}
            />,
          )}
        </div>
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
        >
          {field(
            "Monthly rent (KSh)",
            <input
              type="number"
              value={rent}
              onChange={(e) => setRent(+e.target.value)}
              style={inputS}
            />,
          )}
          {field(
            "Deposit (KSh)",
            <input
              type="number"
              value={deposit}
              onChange={(e) => setDeposit(+e.target.value)}
              style={inputS}
            />,
          )}
        </div>
        <div
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "flex-end",
            marginTop: 8,
          }}
        >
          <Btn variant="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            onClick={() =>
              label.trim() &&
              onAdd({
                property,
                label: label.trim(),
                floor,
                beds,
                rent,
                deposit,
              })
            }
          >
            Add unit & publish
          </Btn>
        </div>
      </div>
    </div>
  );
}
