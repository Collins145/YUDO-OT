import { useEffect, useRef, useState } from "react";
import AdminDashboard, {
  ADMIN_DASHBOARD_PATHS,
  isAdminDashboardPath,
} from "./AdminDashboard";
import AdminSignIn, { isAdminSignInPath } from "./AdminSignIn";
import LandlordAccessGate from "./LandlordAccessGate";
import LandlordDashboard, {
  isLandlordDashboardPath,
  LANDLORD_DASHBOARD_PATHS,
} from "./LandlordDashboard";
import TenantDashboard, {
  isTenantDashboardPath,
  TENANT_DASHBOARD_PATHS,
} from "./TenantDashboard";
import {
  ApiError,
  authenticate,
  dashboardFor,
  fetchProperties,
  getAuthConfig,
  getCurrentUser,
  isAuthConfigured,
  isBookingApiConfigured,
  requestPasswordReset,
  signInWithGoogle,
  signOut,
  submitBookingRequest,
  type AuthMode,
  type AuthUser,
  type PropertyListing,
  type PropertySearchFilters,
} from "./api/propertyApi";

// ─── Brand tokens ────────────────────────────────────────────────────────────
const NAVY = "#1B2857";
const ORANGE = "#F5A323";
const LIGHT_BG = "#F4F6FB";
const CARD_BG = "#FFFFFF";
const TEXT_DARK = "#111827";
const TEXT_MID = "#4B5563";
const TEXT_LIGHT = "#9CA3AF";

// ─── Unsplash image URLs ──────────────────────────────────────────────────────
const IMG = {
  hero: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1600&h=700&fit=crop&auto=format",
  p1: "https://images.unsplash.com/photo-1612637968894-660373e23b03?w=600&h=400&fit=crop&auto=format",
  p2: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop&auto=format",
  p3: "https://images.unsplash.com/photo-1574362848149-11496d93a7c7?w=600&h=400&fit=crop&auto=format",
  p4: "https://images.unsplash.com/photo-1595330449916-e7c3e1962bd3?w=600&h=400&fit=crop&auto=format",
  p5: "https://images.unsplash.com/photo-1565953522043-baea26b83b7e?w=600&h=400&fit=crop&auto=format",
  p6: "https://images.unsplash.com/photo-1460317442991-0ec209397118?w=600&h=400&fit=crop&auto=format",
  interior:
    "https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=900&h=600&fit=crop&auto=format",
};

// ─── Icons (inline SVG) ───────────────────────────────────────────────────────
const HouseIcon = ({
  size = 20,
  color = "currentColor",
}: {
  size?: number;
  color?: string;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 9.5L12 3l9 6.5V21H3z" />
    <path d="M9 21V12h6v9" />
  </svg>
);
const SearchIcon = () => (
  <svg
    width={18}
    height={18}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
);
const BedIcon = () => (
  <svg
    width={15}
    height={15}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M2 9V7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v2" />
    <rect x="2" y="9" width="20" height="10" rx="2" />
    <path d="M2 19v2M22 19v2" />
  </svg>
);
const BathIcon = () => (
  <svg
    width={15}
    height={15}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.683 3 4 3.683 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" />
    <line x1="10" y1="5" x2="8" y2="7" />
    <line x1="2" y1="12" x2="22" y2="12" />
  </svg>
);
const AreaIcon = () => (
  <svg
    width={15}
    height={15}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 9h18M9 3v18" />
  </svg>
);
const HeartIcon = ({ filled }: { filled?: boolean }) => (
  <svg
    width={18}
    height={18}
    viewBox="0 0 24 24"
    fill={filled ? ORANGE : "none"}
    stroke={filled ? ORANGE : "currentColor"}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);
const StarIcon = ({ filled = true }: { filled?: boolean }) => (
  <svg
    width={14}
    height={14}
    viewBox="0 0 24 24"
    fill={filled ? ORANGE : "none"}
    stroke={filled ? ORANGE : TEXT_LIGHT}
    strokeWidth={2}
  >
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);
const MapPinIcon = ({ size = 14 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);
const ChevronDownIcon = () => (
  <svg
    width={14}
    height={14}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.5}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);
const ShieldIcon = () => (
  <svg
    width={28}
    height={28}
    viewBox="0 0 24 24"
    fill="none"
    stroke={ORANGE}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);
const BellIcon = () => (
  <svg
    width={28}
    height={28}
    viewBox="0 0 24 24"
    fill="none"
    stroke={ORANGE}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);
const CalendarIcon = () => (
  <svg
    width={28}
    height={28}
    viewBox="0 0 24 24"
    fill="none"
    stroke={ORANGE}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);
const CreditCardIcon = () => (
  <svg
    width={28}
    height={28}
    viewBox="0 0 24 24"
    fill="none"
    stroke={ORANGE}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="1" y="4" width="22" height="16" rx="2" />
    <line x1="1" y1="10" x2="23" y2="10" />
  </svg>
);
const CheckCircleIcon = () => (
  <svg
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke={ORANGE}
    strokeWidth={2.5}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);
const MenuIcon = () => (
  <svg
    width={22}
    height={22}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
  >
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);

// ─── Data ─────────────────────────────────────────────────────────────────────
const listings: PropertyListing[] = [
  {
    id: 1,
    img: IMG.p1,
    name: "Sunset Heights Apartment",
    location: "Nairobi, Westlands",
    beds: 3,
    baths: 2,
    area: 1200,
    price: 85000,
    rating: 4.8,
    reviews: 24,
    type: "Apartment",
    roomType: "3 Bedrooms",
    county: "Nairobi City County",
    town: "Nairobi",
    locality: "Westlands",
    description:
      "Bright three-bedroom apartment with a spacious living area in Westlands.",
    amenities: ["Parking", "Balcony", "24-hour security"],
    available: true,
  },
  {
    id: 2,
    img: IMG.p2,
    name: "Skyline Towers Studio",
    location: "Nairobi, Kilimani",
    beds: 1,
    baths: 1,
    area: 650,
    price: 42000,
    rating: 4.5,
    reviews: 16,
    type: "Studio",
    roomType: "1 Bedroom",
    county: "Nairobi City County",
    town: "Nairobi",
    locality: "Kilimani",
    description:
      "Compact studio apartment close to shops and public transport in Kilimani.",
    amenities: ["Fitted kitchen", "Water supply", "Security"],
    available: true,
  },
  {
    id: 3,
    img: IMG.p3,
    name: "Garden View Bungalow",
    location: "Nairobi, Karen",
    beds: 4,
    baths: 3,
    area: 2400,
    price: 135000,
    rating: 4.9,
    reviews: 31,
    type: "House",
    roomType: "4+ Bedrooms",
    county: "Nairobi City County",
    town: "Nairobi",
    locality: "Karen",
    description:
      "Four-bedroom bungalow with a private garden in a quiet Karen neighborhood.",
    amenities: ["Private garden", "Parking", "Staff quarters"],
    available: true,
  },
  {
    id: 4,
    img: IMG.p4,
    name: "City Center Loft",
    location: "Nairobi, CBD",
    beds: 2,
    baths: 1,
    area: 900,
    price: 58000,
    rating: 4.6,
    reviews: 19,
    type: "Loft",
    roomType: "2 Bedrooms",
    county: "Nairobi City County",
    town: "Nairobi",
    locality: "CBD",
    description:
      "Two-bedroom loft near Nairobi CBD offices, shops, and transit connections.",
    amenities: ["Lift", "Backup power", "Controlled access"],
    available: false,
  },
  {
    id: 5,
    img: IMG.p5,
    name: "Blue Ridge Penthouse",
    location: "Nairobi, Parklands",
    beds: 3,
    baths: 2,
    area: 1800,
    price: 120000,
    rating: 4.7,
    reviews: 28,
    type: "Penthouse",
    roomType: "3 Bedrooms",
    county: "Nairobi City County",
    town: "Nairobi",
    locality: "Parklands",
    description:
      "Three-bedroom penthouse with generous interior space in Parklands.",
    amenities: ["Balcony", "Parking", "Lift", "Security"],
    available: true,
  },
  {
    id: 6,
    img: IMG.p6,
    name: "Palm Court Serviced Apt",
    location: "Nairobi, Lavington",
    beds: 2,
    baths: 2,
    area: 1100,
    price: 75000,
    rating: 4.4,
    reviews: 12,
    type: "Apartment",
    roomType: "2 Bedrooms",
    county: "Nairobi City County",
    town: "Nairobi",
    locality: "Lavington",
    description:
      "Serviced two-bedroom apartment in Lavington with shared resident facilities.",
    amenities: ["Furnished", "Housekeeping", "Parking"],
    available: true,
  },
  {
    id: 7,
    img: IMG.p4,
    name: "Affordable Single Room",
    location: "Nairobi, Eastleigh",
    beds: 1,
    baths: 1,
    area: 120,
    price: 2500,
    rating: 4.2,
    reviews: 8,
    type: "Single Room",
    roomType: "Single Room",
    county: "Nairobi City County",
    town: "Nairobi",
    locality: "Eastleigh",
    description:
      "Affordable single room in Eastleigh with convenient access to local shops.",
    amenities: ["Water supply", "Shared washroom", "Nearby public transport"],
    available: true,
  },
  {
    id: 8,
    img: IMG.p2,
    name: "Kisumu Bedsitter",
    location: "Kisumu, Kondele",
    beds: 1,
    baths: 1,
    area: 220,
    price: 5000,
    rating: 4.3,
    reviews: 11,
    type: "Bedsitter",
    roomType: "Bedsitter",
    county: "Kisumu County",
    town: "Kisumu",
    locality: "Kondele",
    description:
      "Budget-friendly bedsitter in Kondele, suitable for one person or a student.",
    amenities: ["Private washroom", "Water supply", "Nearby public transport"],
    available: true,
  },
];

const features = [
  {
    icon: <SearchIcon />,
    title: "Easy Search",
    desc: "Filter by location, price, size, and amenities to find your ideal home in seconds.",
  },
  {
    icon: <CalendarIcon />,
    title: "Instant Booking",
    desc: "Book viewings and secure your rental directly on the platform — no back-and-forth calls.",
  },
  {
    icon: <CreditCardIcon />,
    title: "Secure Payments",
    desc: "Pay rent and deposits through our encrypted payment gateway with full transaction history.",
  },
  {
    icon: <BellIcon />,
    title: "Real-time Updates",
    desc: "Get instant notifications on new listings, booking confirmations, and rent due dates.",
  },
];

const stats = [
  { value: "12,400+", label: "Verified Listings" },
  { value: "98%", label: "Satisfied Users" },
  { value: "47", label: "Cities Covered" },
];

const navLinks = [
  { label: "Home", id: "home" },
  { label: "About Us", id: "about" },
  { label: "Listings", id: "listings" },
  { label: "Reviews", id: "reviews" },
  { label: "Landlords", id: "landlords" },
  { label: "Contact", id: "contact" },
];

// ─── Marketing page routes ────────────────────────────────────────────────────
// Each navbar section is its own addressable page. The dashboard routes
// (/tenant/*, /landlord/*, /admin/*) are handled separately below.
const SECTION_PATHS: Record<string, string> = {
  home: "/",
  about: "/about",
  listings: "/listings",
  reviews: "/reviews",
  landlords: "/landlords",
  contact: "/contact",
};

const sectionForPath = (path: string): string | null => {
  const entry = Object.entries(SECTION_PATHS).find(([, p]) => p === path);
  return entry ? entry[0] : null;
};

const reviews = [
  {
    name: "Amina Yusuf",
    role: "Tenant · Kilimani",
    group: "tenant" as const,
    quote:
      "The search was effortless and I found a place within a week. The verified listings saved me from wasting time on fake offers.",
  },
  {
    name: "Daniel Mwangi",
    role: "Tenant · Westlands",
    group: "tenant" as const,
    quote:
      "Booking viewings and paying deposits online felt secure and simple. I loved getting real-time updates on new listings.",
  },
  {
    name: "Sarah Njeri",
    role: "Landlord · Karen",
    group: "landlord" as const,
    quote:
      "Yudo OT made it easy to list and manage my property. The platform helped me reach the right tenants quickly.",
  },
  {
    name: "Brian Otieno",
    role: "Tenant · Kisumu",
    group: "tenant" as const,
    quote:
      "As a student, the budget filters helped me find an affordable bedsitter near campus without visiting dozens of places.",
  },
  {
    name: "Grace Wambui",
    role: "Landlord · Nakuru",
    group: "landlord" as const,
    quote:
      "Booking requests come straight to my dashboard, so I fill vacancies faster and keep all tenant conversations in one place.",
  },
  {
    name: "Kevin Kiptoo",
    role: "Tenant · Eldoret",
    group: "tenant" as const,
    quote:
      "The property photos and descriptions matched exactly what I found on the ground. No surprises at viewing day.",
  },
];

const reviewSummary = {
  average: "4.8",
  total: "2,300+",
};

const aboutStory =
  "Yudo OT started in Nairobi with a simple frustration: renting in Kenya meant chasing rumours, paying for fake viewings, and dealing with brokers who disappeared after collecting a fee. We built a single platform where tenants can discover real, verified homes and landlords can reach serious renters directly — with screening, bookings, and payments handled in one place.";

const aboutMilestones = [
  { year: "2024", text: "Founded in Nairobi after months of tenant and landlord research." },
  { year: "2025", text: "Launched verified listings and booking requests across 12 counties." },
  { year: "2026", text: "Expanded coverage to 47 cities with landlord dashboards and secure payments." },
];

const aboutValues = [
  { title: "Transparency", desc: "Real photos, honest pricing, and clear availability on every listing." },
  { title: "Safety first", desc: "Every property and landlord goes through verification before going live." },
  { title: "Fair access", desc: "Options for every budget, from single rooms to penthouses." },
];

const landlordSteps = [
  {
    step: "1",
    title: "Create your property account",
    desc: "Sign up as a landlord, caretaker, or property manager and verify your details.",
  },
  {
    step: "2",
    title: "List your properties",
    desc: "Add photos, rent, amenities, and availability — your listings go live after a quick review.",
  },
  {
    step: "3",
    title: "Receive and manage requests",
    desc: "Booking requests land in your dashboard so you can confirm viewings and tenants faster.",
  },
];

const landlordBenefits = [
  "Reach tenants actively searching in your county",
  "Track occupancy and requests in one dashboard",
  "Reduce vacancy periods with faster responses",
  "No broker fees between you and your tenants",
];

const contactChannels = [
  {
    title: "Email support",
    value: "support@yudoot.co.ke",
    note: "Replies within one business day",
  },
  {
    title: "Phone & WhatsApp",
    value: "+254 700 000 000",
    note: "Mon–Sat, 8:00 AM – 6:00 PM EAT",
  },
  {
    title: "Office",
    value: "Westlands, Nairobi",
    note: "Visits by appointment only",
  },
];

const contactFaqs = [
  {
    q: "How do I request a viewing?",
    a: "Open any listing, tap View Details, then Book Now. Your request goes straight to the property's landlord or caretaker.",
  },
  {
    q: "How long does verification take?",
    a: "New listings are usually reviewed and published within 24 hours of submission.",
  },
  {
    q: "I'm a landlord — how do I list?",
    a: "Use the Manager Portal to create a property account, then add your listings from your dashboard.",
  },
];

const countyLocations = [
  { county: "Baringo County", towns: ["Kabarnet", "Marigat", "Eldama Ravine"] },
  { county: "Bomet County", towns: ["Bomet", "Sotik", "Longisa"] },
  { county: "Bungoma County", towns: ["Bungoma", "Webuye", "Kimilili"] },
  { county: "Busia County", towns: ["Busia", "Malaba", "Nambale"] },
  {
    county: "Elgeyo-Marakwet County",
    towns: ["Iten", "Kapsowar", "Chebiemit"],
  },
  { county: "Embu County", towns: ["Embu", "Runyenjes"] },
  { county: "Garissa County", towns: ["Garissa", "Dadaab"] },
  { county: "Homa Bay County", towns: ["Homa Bay", "Oyugis"] },
  { county: "Isiolo County", towns: ["Isiolo"] },
  { county: "Kajiado County", towns: ["Kajiado", "Ngong", "Kitengela"] },
  { county: "Kakamega County", towns: ["Kakamega", "Mumias"] },
  { county: "Kericho County", towns: ["Kericho", "Litein"] },
  { county: "Kiambu County", towns: ["Kiambu", "Thika", "Ruiru", "Kikuyu"] },
  { county: "Kilifi County", towns: ["Kilifi", "Malindi", "Mariakani"] },
  { county: "Kirinyaga County", towns: ["Kerugoya", "Wanguru"] },
  { county: "Kisii County", towns: ["Kisii", "Ogembo"] },
  { county: "Kisumu County", towns: ["Kisumu", "Ahero"] },
  { county: "Kitui County", towns: ["Kitui", "Mwingi"] },
  { county: "Kwale County", towns: ["Kwale", "Ukunda"] },
  { county: "Laikipia County", towns: ["Rumuruti", "Nanyuki"] },
  { county: "Lamu County", towns: ["Lamu", "Mpeketoni"] },
  { county: "Machakos County", towns: ["Machakos", "Athi River", "Kangundo"] },
  { county: "Makueni County", towns: ["Wote", "Makindu"] },
  { county: "Mandera County", towns: ["Mandera"] },
  { county: "Marsabit County", towns: ["Marsabit", "Moyale"] },
  { county: "Meru County", towns: ["Meru", "Maua"] },
  { county: "Migori County", towns: ["Migori", "Awendo"] },
  { county: "Mombasa County", towns: ["Mombasa"] },
  { county: "Murang'a County", towns: ["Murang'a", "Kenol", "Kangema"] },
  { county: "Nairobi City County", towns: ["Nairobi"] },
  { county: "Nakuru County", towns: ["Nakuru", "Naivasha", "Gilgil"] },
  { county: "Nandi County", towns: ["Kapsabet", "Nandi Hills"] },
  { county: "Narok County", towns: ["Narok", "Kilgoris"] },
  { county: "Nyamira County", towns: ["Nyamira"] },
  { county: "Nyandarua County", towns: ["Ol Kalou", "Engineer"] },
  { county: "Nyeri County", towns: ["Nyeri", "Karatina", "Othaya"] },
  { county: "Samburu County", towns: ["Maralal"] },
  { county: "Siaya County", towns: ["Siaya", "Bondo"] },
  { county: "Taita-Taveta County", towns: ["Mwatate", "Voi", "Taveta"] },
  { county: "Tana River County", towns: ["Hola", "Garsen"] },
  { county: "Tharaka-Nithi County", towns: ["Kathwana", "Chuka"] },
  { county: "Trans-Nzoia County", towns: ["Kitale", "Kiminini"] },
  { county: "Turkana County", towns: ["Lodwar", "Kakuma"] },
  { county: "Uasin Gishu County", towns: ["Eldoret"] },
  { county: "Vihiga County", towns: ["Mbale", "Luanda"] },
  { county: "Wajir County", towns: ["Wajir"] },
  { county: "West Pokot County", towns: ["Kapenguria"] },
];
const types = [
  "All Types",
  "Apartment",
  "House",
  "Studio",
  "Penthouse",
  "Loft",
  "Single Room",
  "Bedsitter",
];
const rooms = [
  "Any Rooms",
  "Single Room",
  "Bedsitter",
  "1 Bedroom",
  "2 Bedrooms",
  "3 Bedrooms",
  "4+ Bedrooms",
];
const budgets = [
  "Any Budget",
  "Up to KSh 2,500",
  "Up to KSh 5,000",
  "Up to KSh 10,000",
  "Up to KSh 25,000",
  "Up to KSh 50,000",
];
// ─── Component: Logo ──────────────────────────────────────────────────────────
function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div
        style={{
          background: NAVY,
          borderRadius: 10,
          width: 42,
          height: 42,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <HouseIcon size={22} color={ORANGE} />
      </div>
      <div>
        <div
          style={{
            fontFamily: "'Inter', sans-serif",
            fontWeight: 800,
            fontSize: 18,
            letterSpacing: "-0.5px",
            color: dark ? NAVY : "#fff",
            lineHeight: 1.1,
          }}
        >
          yudo <span style={{ color: ORANGE }}>ot</span>
        </div>
        <div
          style={{
            fontFamily: "'Inter', sans-serif",
            fontWeight: 500,
            fontSize: 9,
            letterSpacing: 2,
            color: dark ? TEXT_MID : "rgba(255,255,255,0.65)",
            textTransform: "uppercase",
          }}
        >
          Find Houses
        </div>
      </div>
    </div>
  );
}

// ─── Component: Navbar ────────────────────────────────────────────────────────
function Navbar({
    activeSection,
    onNavigate,
    user,
    onAuthOpen,
    onSignOut,
    onManagerOpen,
  }: {
    activeSection: string;
    onNavigate: (id: string) => void;
    user: AuthUser | null;
    onAuthOpen: (mode: AuthMode) => void;
    onSignOut: () => void;
    onManagerOpen?: () => void;
  }) {
  const [open, setOpen] = useState(false);

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: NAVY,
        boxShadow: "0 2px 24px rgba(27,40,87,0.18)",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
          display: "flex",
          alignItems: "center",
          height: 68,
        }}
      >
        <Logo />
        {/* Desktop nav */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            marginLeft: 48,
            flex: 1,
          }}
          className="desktop-nav"
        >
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => onNavigate(link.id)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "6px 14px",
                borderRadius: 8,
                fontFamily: "'Inter', sans-serif",
                fontWeight: activeSection === link.id ? 600 : 400,
                fontSize: 14,
                color:
                  activeSection === link.id ? ORANGE : "rgba(255,255,255,0.78)",
                borderBottom:
                  activeSection === link.id
                    ? `2px solid ${ORANGE}`
                    : "2px solid transparent",
                transition: "all 0.18s",
              }}
            >
              {link.label}
            </button>
          ))}
        </div>
        <div
          style={{ display: "flex", alignItems: "center", gap: 10 }}
          className="desktop-nav"
        >
          {user ? (
            <>
              <span style={{ color: "#fff", fontSize: 13 }}>{user.name}</span>
              <button onClick={onSignOut} style={navAuthButtonStyle}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onAuthOpen("login")}
                style={navAuthButtonStyle}
              >
                Sign In
              </button>
              <button
                onClick={() => onAuthOpen("register")}
                style={{ ...navAuthButtonStyle, background: ORANGE, border: 0 }}
              >
                Sign Up
              </button>
              <button
                onClick={onManagerOpen}
                style={{
                  ...navAuthButtonStyle,
                  background: "transparent",
                  color: ORANGE,
                  borderColor: ORANGE,
                }}
              >
                Manager Portal
              </button>
            </>
          )}
        </div>
        {/* Mobile hamburger */}
        <button
          onClick={() => setOpen((o) => !o)}
          style={{
            display: "none",
            background: "none",
            border: "none",
            color: "#fff",
            cursor: "pointer",
            marginLeft: "auto",
          }}
          className="mobile-menu-btn"
        >
          <MenuIcon />
        </button>
      </div>
      {/* Mobile drawer */}
      {open && (
        <div
          style={{
            background: NAVY,
            borderTop: "1px solid rgba(255,255,255,0.1)",
            padding: "16px 24px 20px",
          }}
          className="mobile-drawer"
        >
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => {
                onNavigate(link.id);
                setOpen(false);
              }}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "10px 0",
                fontFamily: "'Inter', sans-serif",
                fontWeight: activeSection === link.id ? 600 : 400,
                fontSize: 15,
                color:
                  activeSection === link.id ? ORANGE : "rgba(255,255,255,0.8)",
              }}
            >
              {link.label}
            </button>
          ))}
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            {user ? (
              <button
                onClick={() => {
                  onSignOut();
                  setOpen(false);
                }}
                style={{ flex: 1, padding: 9, cursor: "pointer" }}
              >
                Sign Out
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    onAuthOpen("login");
                    setOpen(false);
                  }}
                  style={{ flex: 1, padding: 9, cursor: "pointer" }}
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    onAuthOpen("register");
                    setOpen(false);
                  }}
                  style={{ flex: 1, padding: 9, cursor: "pointer" }}
                >
                  Sign Up
                </button>
                <button
                  onClick={() => {
                    onManagerOpen?.();
                    setOpen(false);
                  }}
                  style={{ flex: 1, padding: 9, cursor: "pointer" }}
                >
                  Manager Portal
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

const navAuthButtonStyle: React.CSSProperties = {
  background: "none",
  border: "1.5px solid rgba(255,255,255,0.35)",
  borderRadius: 8,
  color: "#fff",
  padding: "8px 18px",
  cursor: "pointer",
  fontFamily: "'Inter', sans-serif",
  fontWeight: 600,
  fontSize: 14,
};

export type AuthModalMode = "login" | "register";

const TENANT_AUTH_MODES: AuthMode[] = ["login", "register"];

// Mapping between what the UI shows and what gets persisted/used.
const authModeMap: Record<"login" | "register" | "landlord_login" | "landlord_register", AuthMode> = {
  login: "login",
  register: "register",
  landlord_login: "login",
  landlord_register: "register",
};

function AuthModal({
  mode,
  onModeChange,
  onClose,
  onAuthenticated,
  onLandlordAuthenticated,
  onSwitchAccountType,
  googleEnabled,
  message,
  accountType = "tenant",
}: {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
  onLandlordAuthenticated?: () => void;
  googleEnabled: boolean;
  message: string;
  accountType?: "tenant" | "landlord";
  onSwitchAccountType?: (type: "tenant" | "landlord") => void;
}) {
  const [role, setRole] = useState<"landlord" | "caretaker" | "property_manager">(
    "landlord",
  );
  const isTenantFlow = TENANT_AUTH_MODES.includes(mode);
  const uiMode =
    mode === "login" || mode === "landlord_login"
      ? "login"
      : "register";
  // Modes to toggle between within the current flow.
  const flowModes: { login: AuthMode; register: AuthMode } =
    isTenantFlow
      ? { login: "login", register: "register" }
      : { login: "landlord_login", register: "landlord_register" };
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [policyView, setPolicyView] = useState<"terms" | "privacy" | null>(
    null,
  );
  const [isForgotView, setIsForgotView] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetStatus, setResetStatus] = useState("");
  const [resetError, setResetError] = useState("");

  const handleForgotPassword = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    setIsResetting(true);
    setResetError("");
    setResetStatus("");
    try {
      await requestPasswordReset(email);
      setResetStatus(
        `If an account exists for ${email}, we've sent a password reset link. Open it to set a new password.`,
      );
    } catch (resetAuthError) {
      setResetError(
        resetAuthError instanceof Error
          ? resetAuthError.message
          : "Could not send the reset email.",
      );
    } finally {
      setIsResetting(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (uiMode === "register" && formData.get("password") !== formData.get("confirmPassword")) {
      setError("Passwords do not match.");
      return;
    }
    if (uiMode === "register" && formData.get("termsAccepted") !== "on") {
      setError("Please agree to the Terms of Service and Privacy Policy.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    setStatus("");
    try {
      const result = await authenticate(authModeMap[mode], {
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
        // Landlord/caretaker/property-manager signups carry their role.
        ...(accountType === "landlord" && uiMode === "register"
          ? { role }
          : {}),
      });
      if (result.user) {
        onAuthenticated(result.user);
        // Landlord accounts go straight to their dashboard to monitor
        // properties.
        if (accountType === "landlord") onLandlordAuthenticated?.();
      } else if (result.requiresEmailConfirmation) {
        setStatus(
          `Account created for ${String(formData.get("email") ?? "")}! Please sign in with your email and password to continue.`,
        );
      }
    } catch (authError) {
      setError(
        authError instanceof Error
          ? authError.message
          : "Could not authenticate.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={authOverlayStyle}
    >
      <section
        role="dialog"
        aria-modal="true"
          aria-label={
        policyView
          ? policyView === "terms"
            ? "Terms of Service"
            : "Privacy Policy"
          : isForgotView
            ? "Reset your password"
            : mode === "register"
              ? "Create account"
              : "Sign in"
        }
        style={authDialogStyle}
      >
        <div style={authDialogHeaderStyle}>
          <div>
            <h2 style={{ color: NAVY, fontSize: 23 }}>
              {policyView
                ? policyView === "terms"
                  ? "Terms of Service"
                  : "Privacy Policy"
                : isForgotView
                ? "Reset your password"
                : uiMode === "register"
                  ? accountType === "landlord"
                    ? "Create your property account"
                    : "Create your account"
                  : "Welcome back"}
            </h2>
            <p style={{ color: TEXT_MID, fontSize: 14, marginTop: 6 }}>
              {policyView
                ? "Yudo OT · Draft for review"
                : uiMode === "register"
                  ? accountType === "landlord"
                    ? "Register as a landlord, caretaker, or property manager."
                    : "Register to request property bookings."
                  : accountType === "landlord"
                    ? "Sign in to open your management dashboard."
                    : "Sign in to continue with your booking."}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {policyView ? (
              <button
                type="button"
                onClick={() => setPolicyView(null)}
                style={modalCloseStyle}
              >
                Back
              </button>
            ) : null}
            <button
              onClick={onClose}
              aria-label="Close authentication"
              style={modalCloseStyle}
            >
              Close
            </button>
          </div>
        </div>
        {policyView ? (
          <div style={{ color: TEXT_MID, fontSize: 14, lineHeight: 1.65 }}>
            <p
              role="note"
              style={{
                background: "#FFF7E8",
                borderRadius: 8,
                color: "#8A4B08",
                marginBottom: 16,
                padding: 12,
              }}
            >
              Draft policy text for review. Have this content checked and
              approved before relying on it as Yudo OT's legal policy.
            </p>
            {policyView === "terms" ? (
              <>
                <h3 style={{ color: NAVY, margin: "16px 0 6px" }}>
                  Using Yudo OT
                </h3>
                <p>
                  Yudo OT helps members find rental properties and request
                  bookings. By creating an account, you agree to provide
                  accurate information, keep your sign-in details secure, and
                  use the application lawfully and respectfully.
                </p>
                <h3 style={{ color: NAVY, margin: "16px 0 6px" }}>
                  Listings and booking requests
                </h3>
                <p>
                  Property details and availability may change. A booking
                  request is not a confirmed booking unless Yudo OT or the
                  relevant property provider confirms it.
                </p>
                <h3 style={{ color: NAVY, margin: "16px 0 6px" }}>
                  Account and access
                </h3>
                <p>
                  You are responsible for activity carried out using your
                  account. Yudo OT may update or suspend access where necessary
                  to protect members or the service.
                </p>
                <h3 style={{ color: NAVY, margin: "16px 0 6px" }}>Updates</h3>
                <p>
                  These draft terms should be updated with the final operating,
                  payment, cancellation, dispute, and contact details before
                  publication.
                </p>
              </>
            ) : (
              <>
                <h3 style={{ color: NAVY, margin: "16px 0 6px" }}>
                  Information you provide
                </h3>
                <p>
                  Yudo OT uses the details you enter, such as your name, email
                  address, and account credentials, to create and manage your
                  account. If you use booking features, information needed to
                  handle those requests may also be processed.
                </p>
                <h3 style={{ color: NAVY, margin: "16px 0 6px" }}>
                  How information is used
                </h3>
                <p>
                  Account and booking information is used to operate the
                  application, respond to requests, and maintain service
                  security. The final policy should identify all service
                  providers, retention periods, and any additional uses.
                </p>
                <h3 style={{ color: NAVY, margin: "16px 0 6px" }}>
                  Your choices and questions
                </h3>
                <p>
                  The final policy should explain how members can access,
                  correct, or request deletion of their information, and provide
                  Yudo OT's privacy contact details.
                </p>
              </>
            )}
          </div>
        ) : isForgotView ? (
          <>
            {resetStatus ? (
              <p role="status" style={{ color: "#047857", marginBottom: 14 }}>
                {resetStatus}
              </p>
            ) : null}
            {resetError ? (
              <p role="alert" style={{ color: "#B91C1C", fontSize: 13, marginBottom: 14 }}>
                {resetError}
              </p>
            ) : null}
            {!resetStatus ? (
              <form
                onSubmit={(event) => void handleForgotPassword(event)}
                style={{ display: "grid", gap: 14 }}
              >
                <p style={{ color: TEXT_MID, fontSize: 14, margin: 0 }}>
                  Enter the email address you registered with. We'll send you a
                  link to set a new password.
                </p>
                <label style={authLabelStyle}>
                  Email address
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    style={authInputStyle}
                  />
                </label>
                <button
                  type="submit"
                  disabled={isResetting || !isAuthConfigured}
                  style={authPrimaryButtonStyle}
                >
                  {isResetting ? "Sending reset link..." : "Send reset link"}
                </button>
              </form>
            ) : null}
            <p
              style={{
                color: TEXT_MID,
                fontSize: 13,
                textAlign: "center",
                marginTop: 18,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setResetError("");
                  setResetStatus("");
                  setIsForgotView(false);
                }}
                style={authTextButtonStyle}
              >
                Back to sign in
              </button>
            </p>
          </>
        ) : (
          <>
            {/* Tenant / Landlord flow switch */}
            {onSwitchAccountType ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                  marginBottom: 16,
                  background: "#F3F4F6",
                  borderRadius: 10,
                  padding: 4,
                }}
              >
                <button
                  type="button"
                  onClick={() => onSwitchAccountType("tenant")}
                  style={{
                    border: 0,
                    borderRadius: 8,
                    padding: "9px 10px",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    background:
                      accountType === "tenant" ? "#fff" : "transparent",
                    color: accountType === "tenant" ? NAVY : "#6B7280",
                    boxShadow:
                      accountType === "tenant"
                        ? "0 1px 4px rgba(17,24,39,0.12)"
                        : "none",
                  }}
                >
                  Tenant
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchAccountType("landlord")}
                  style={{
                    border: 0,
                    borderRadius: 8,
                    padding: "9px 10px",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    background:
                      accountType === "landlord" ? "#fff" : "transparent",
                    color: accountType === "landlord" ? NAVY : "#6B7280",
                    boxShadow:
                      accountType === "landlord"
                        ? "0 1px 4px rgba(17,24,39,0.12)"
                        : "none",
                  }}
                >
                  Landlord / Manager
                </button>
              </div>
            ) : null}
            {message ? (
              <p role="status" style={{ color: TEXT_MID, marginBottom: 14 }}>
                {message}
              </p>
            ) : null}
            {!isAuthConfigured ? (
              <p
                role="note"
                style={{ color: TEXT_MID, marginBottom: 14, fontSize: 13 }}
              >
                Add your Supabase project URL and anon key to .env, then restart
                the app to enable authentication.
              </p>
            ) : null}
            {status ? (
              <p role="status" style={{ color: "#047857", marginBottom: 14 }}>
                {status}
              </p>
            ) : null}
            {status && uiMode === "register" ? (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStatus("");
                  onModeChange(flowModes.login);
                }}
                style={{
                  background: ORANGE,
                  border: 0,
                  borderRadius: 8,
                  color: "#fff",
                  padding: "11px 16px",
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                  marginBottom: 14,
                }}
              >
                Sign in now →
              </button>
            ) : null}
            <form
              onSubmit={(event) => void handleSubmit(event)}
              style={{ display: "grid", gap: 14 }}
            >
              {uiMode === "register" ? (
                <>
                  {accountType === "landlord" ? (
                    <label style={authLabelStyle}>
                      Account type
                      <select
                        name="accountRole"
                        value={role}
                        onChange={(event) =>
                          setRole(
                            event.target.value as
                              | "landlord"
                              | "caretaker"
                              | "property_manager",
                          )
                        }
                        style={{ ...authInputStyle, background: "#fff" }}
                      >
                        <option value="landlord">
                          Landlord (property owner)
                        </option>
                        <option value="caretaker">Caretaker</option>
                        <option value="property_manager">
                          Property Manager
                        </option>
                      </select>
                    </label>
                  ) : null}
                  <label style={authLabelStyle}>
                    Full name
                    <input
                      name="name"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={120}
                      style={authInputStyle}
                    />
                  </label>
                </>
              ) : null}
              <label style={authLabelStyle}>
                Email address
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  style={authInputStyle}
                />
              </label>
              <label style={authLabelStyle}>
                <span
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                  }}
                >
                  Password
                  {uiMode === "login" && !policyView ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setStatus("");
                        setIsForgotView(true);
                      }}
                      style={{
                        ...authTextButtonStyle,
                        fontSize: 12,
                      }}
                    >
                      Forgot password?
                    </button>
                  ) : null}
                </span>
                <input
                  name="password"
                  type="password"
                  autoComplete={
                    uiMode === "register" ? "new-password" : "current-password"
                  }
                  minLength={uiMode === "register" ? 8 : undefined}
                  required
                  style={authInputStyle}
                />
              </label>
              {uiMode === "register" ? (
                <>
                  <label style={authLabelStyle}>
                    Confirm password
                    <input
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      required
                      style={authInputStyle}
                    />
                  </label>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 8,
                      color: TEXT_MID,
                      fontSize: 13,
                      lineHeight: 1.5,
                    }}
                  >
                    <input
                      name="termsAccepted"
                      type="checkbox"
                      required
                      style={{ marginTop: 3, flexShrink: 0 }}
                    />
                    <span>
                      I agree to the{" "}
                      <button
                        type="button"
                        onClick={() => setPolicyView("terms")}
                        style={authTextButtonStyle}
                      >
                        Terms of Service
                      </button>{" "}
                      and{" "}
                      <button
                        type="button"
                        onClick={() => setPolicyView("privacy")}
                        style={authTextButtonStyle}
                      >
                        Privacy Policy
                      </button>
                      .
                    </span>
                  </label>
                </>
              ) : null}
              {error ? (
                <p role="alert" style={{ color: "#B91C1C", fontSize: 13 }}>
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={isSubmitting || !isAuthConfigured}
                style={authPrimaryButtonStyle}
              >
                {isSubmitting
                  ? "Please wait..."
                  : uiMode === "register"
                    ? accountType === "landlord"
                      ? "Create property account"
                      : "Create account"
                    : accountType === "landlord"
                      ? "Sign in to dashboard"
                      : "Sign in"}
              </button>
            </form>
            <div style={authDividerStyle}>
              <span style={authDividerLineStyle} />
              <span style={{ color: TEXT_LIGHT, fontSize: 12 }}>OR</span>
              <span style={authDividerLineStyle} />
            </div>
            {googleEnabled ? (
              <button
                type="button"
                onClick={() =>
                  void signInWithGoogle().catch((error) =>
                    setError(error.message),
                  )
                }
                style={{ ...authSecondaryButtonStyle, width: "100%" }}
              >
                Continue with Google
              </button>
            ) : (
              <p
                style={{ color: TEXT_LIGHT, fontSize: 12, textAlign: "center" }}
              >
                Configure Supabase and enable Google under Supabase Auth
                providers.
              </p>
            )}
            <p
              style={{
                color: TEXT_MID,
                fontSize: 13,
                textAlign: "center",
                marginTop: 18,
              }}
            >
              {uiMode === "register" ? "Already a member?" : "New to Yudo OT?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  onModeChange(
                    uiMode === "register"
                      ? flowModes.login
                      : flowModes.register,
                  );
                }}
                style={authTextButtonStyle}
              >
                {uiMode === "register" ? "Sign in" : "Create an account"}
              </button>
            </p>
          </>
        )}
      </section>
    </div>
  );
}

const authOverlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 600,
  background: "rgba(17,24,39,0.72)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 20,
};
const authDialogStyle: React.CSSProperties = {
  width: "min(440px, 100%)",
  maxHeight: "90vh",
  overflowY: "auto",
  background: CARD_BG,
  borderRadius: 12,
  padding: 28,
};
const authDialogHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: 12,
  marginBottom: 20,
};
const modalCloseStyle: React.CSSProperties = {
  border: "1px solid #E5E7EB",
  background: "#fff",
  borderRadius: 8,
  padding: "7px 10px",
  cursor: "pointer",
  color: TEXT_MID,
};
const authLabelStyle: React.CSSProperties = {
  display: "grid",
  gap: 6,
  color: TEXT_MID,
  fontSize: 13,
};
const authInputStyle: React.CSSProperties = {
  width: "100%",
  border: "1px solid #D1D5DB",
  borderRadius: 6,
  padding: "10px 12px",
  font: "inherit",
  color: TEXT_DARK,
};
const authPrimaryButtonStyle: React.CSSProperties = {
  border: "none",
  borderRadius: 8,
  background: ORANGE,
  color: "#fff",
  padding: "12px 20px",
  fontWeight: 700,
  cursor: "pointer",
};
const authSecondaryButtonStyle: React.CSSProperties = {
  border: "1px solid #D1D5DB",
  borderRadius: 8,
  background: "#fff",
  color: TEXT_DARK,
  padding: "11px 16px",
  fontWeight: 600,
  cursor: "pointer",
};
const authDividerStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  margin: "18px 0",
};
const authDividerLineStyle: React.CSSProperties = {
  flex: 1,
  height: 1,
  background: "#E5E7EB",
};
const authTextButtonStyle: React.CSSProperties = {
  border: 0,
  padding: 0,
  color: NAVY,
  fontWeight: 700,
  cursor: "pointer",
};

// ─── Component: SelectFilter ──────────────────────────────────────────────────
function SelectFilter({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        flex: 1,
        minWidth: 120,
      }}
    >
      <label
        style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 600,
          fontSize: 11,
          color: TEXT_MID,
          textTransform: "uppercase",
          letterSpacing: 0.8,
        }}
      >
        {label}
      </label>
      <div style={{ position: "relative" }}>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            appearance: "none",
            width: "100%",
            background: "none",
            border: "none",
            fontFamily: "'Inter', sans-serif",
            fontWeight: 500,
            fontSize: 14,
            color: TEXT_DARK,
            cursor: "pointer",
            outline: "none",
            paddingRight: 20,
          }}
        >
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "50%",
            transform: "translateY(-50%)",
            pointerEvents: "none",
            color: TEXT_MID,
          }}
        >
          <ChevronDownIcon />
        </div>
      </div>
    </div>
  );
}

// ─── Component: Hero ──────────────────────────────────────────────────────────
function Hero({
  onSearch,
  heroRef,
}: {
  onSearch: (filters: PropertySearchFilters) => void;
  heroRef: React.RefObject<HTMLElement>;
}) {
  const [county, setCounty] = useState("All Counties");
  const [town, setTown] = useState("All Towns");
  const [locality, setLocality] = useState("");
  const [type, setType] = useState("All Types");
  const [room, setRoom] = useState("Any Rooms");
  const [budget, setBudget] = useState("Any Budget");
  const [query, setQuery] = useState("");
  const selectedCounty = countyLocations.find(
    (location) => location.county === county,
  );
  const townOptions = selectedCounty?.towns ?? [];
  const localityOptions = Array.from(
    new Set(
      listings
        .filter(
          (listing) =>
            (county === "All Counties" || listing.county === county) &&
            (town === "All Towns" || listing.town === town),
        )
        .map((listing) => listing.locality),
    ),
  );

  return (
    <section
      ref={heroRef}
      id="home"
      style={{
        position: "relative",
        minHeight: "88vh",
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      {/* Background image */}
      <img
        src={IMG.hero}
        alt="Modern living room"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "center",
        }}
      />
      {/* Overlays */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(135deg, ${NAVY}EE 0%, ${NAVY}99 55%, ${NAVY}44 100%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.4) 100%)",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 2,
          maxWidth: 1200,
          margin: "0 auto",
          padding: "120px 24px 80px",
          width: "100%",
        }}
      >
        {/* Badge */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: `${ORANGE}22`,
            border: `1px solid ${ORANGE}55`,
            borderRadius: 24,
            padding: "6px 16px",
            marginBottom: 24,
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: ORANGE,
            }}
          />
          <span
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 500,
              fontSize: 13,
              color: ORANGE,
            }}
          >
            Kenya's #1 Rental Platform
          </span>
        </div>

        {/* Heading */}
        <h1
          style={{
            fontFamily: "'Inter', sans-serif",
            fontWeight: 800,
            fontSize: "clamp(32px, 5.5vw, 62px)",
            color: "#fff",
            lineHeight: 1.12,
            maxWidth: 680,
            marginBottom: 16,
            letterSpacing: "-1.5px",
          }}
        >
          Find Your <span style={{ color: ORANGE }}>Perfect</span>
          <br />
          Place to Live
        </h1>
        <p
          style={{
            fontFamily: "'Inter', sans-serif",
            fontWeight: 400,
            fontSize: 17,
            color: "rgba(255,255,255,0.75)",
            maxWidth: 520,
            lineHeight: 1.65,
            marginBottom: 40,
          }}
        >
          Search thousands of verified rental listings across Kenya. Connect
          directly with landlords, book viewings, and move in — all in one
          place.
        </p>

        {/* Search panel */}
        <div
          style={{
            background: CARD_BG,
            borderRadius: 16,
            padding: "20px 24px",
            display: "flex",
            alignItems: "center",
            gap: 0,
            flexWrap: "wrap",
            boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
            maxWidth: 900,
          }}
        >
          {/* Text search */}
          <div
            style={{
              flex: 2,
              minWidth: 180,
              paddingRight: 20,
              marginRight: 20,
              borderRight: `1px solid #E5E7EB`,
            }}
          >
            <label
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: 11,
                color: TEXT_MID,
                textTransform: "uppercase",
                letterSpacing: 0.8,
                display: "block",
                marginBottom: 4,
              }}
            >
              Search
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: TEXT_LIGHT }}>
                <SearchIcon />
              </span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Apartment, area, keyword..."
                style={{
                  border: "none",
                  outline: "none",
                  background: "none",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 500,
                  fontSize: 14,
                  color: TEXT_DARK,
                  width: "100%",
                }}
              />
            </div>
          </div>

          <div
            style={{
              flex: 1,
              paddingRight: 20,
              marginRight: 20,
              borderRight: "1px solid #E5E7EB",
            }}
          >
            <SelectFilter
              label="County"
              options={[
                "All Counties",
                ...countyLocations.map((item) => item.county),
              ]}
              value={county}
              onChange={(value) => {
                setCounty(value);
                setTown("All Towns");
                setLocality("");
              }}
            />
          </div>
          <div
            style={{
              flex: 1,
              paddingRight: 20,
              marginRight: 20,
              borderRight: "1px solid #E5E7EB",
            }}
          >
            <SelectFilter
              label="Town"
              options={["All Towns", ...townOptions]}
              value={town}
              onChange={(value) => {
                setTown(value);
                setLocality("");
              }}
            />
          </div>
          <div
            style={{
              flex: 1,
              minWidth: 140,
              paddingRight: 20,
              marginRight: 20,
              borderRight: "1px solid #E5E7EB",
            }}
          >
            <label
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: 11,
                color: TEXT_MID,
                textTransform: "uppercase",
                letterSpacing: 0.8,
                display: "block",
                marginBottom: 4,
              }}
              htmlFor="search-locality"
            >
              Area / Village
            </label>
            <input
              id="search-locality"
              list="search-locality-options"
              value={locality}
              onChange={(event) => setLocality(event.target.value)}
              placeholder={
                town === "All Towns"
                  ? "Choose a town first"
                  : "Any area or village"
              }
              disabled={town === "All Towns"}
              style={{
                width: "100%",
                border: "none",
                outline: "none",
                background: "none",
                fontFamily: "'Inter', sans-serif",
                fontWeight: 500,
                fontSize: 14,
                color: TEXT_DARK,
                paddingRight: 4,
                opacity: town === "All Towns" ? 0.55 : 1,
              }}
            />
            <datalist id="search-locality-options">
              {localityOptions.map((area) => (
                <option key={area} value={area} />
              ))}
            </datalist>
          </div>
          <div
            style={{
              flex: 1,
              paddingRight: 20,
              marginRight: 20,
              borderRight: "1px solid #E5E7EB",
            }}
          >
            <SelectFilter
              label="Type"
              options={types}
              value={type}
              onChange={setType}
            />
          </div>
          <div
            style={{
              flex: 1,
              paddingRight: 20,
              marginRight: 20,
              borderRight: "1px solid #E5E7EB",
            }}
          >
            <SelectFilter
              label="Rooms"
              options={rooms}
              value={room}
              onChange={setRoom}
            />
          </div>
          <div
            style={{
              flex: 1,
              paddingRight: 20,
              marginRight: 20,
              borderRight: "1px solid #E5E7EB",
            }}
          >
            <SelectFilter
              label="Budget"
              options={budgets}
              value={budget}
              onChange={setBudget}
            />
          </div>

          <button
            onClick={() =>
              onSearch({ county, town, locality, type, room, budget, query })
            }
            style={{
              background: ORANGE,
              border: "none",
              borderRadius: 12,
              color: "#fff",
              padding: "14px 24px",
              cursor: "pointer",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              fontSize: 15,
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexShrink: 0,
              boxShadow: `0 6px 20px ${ORANGE}66`,
              transition: "transform 0.15s, box-shadow 0.15s",
            }}
          >
            <SearchIcon /> Search
          </button>
        </div>

        {/* Quick tags */}
        <div
          style={{ display: "flex", gap: 10, marginTop: 20, flexWrap: "wrap" }}
        >
          {[
            "Apartments in Westlands",
            "2-Bedroom Kilimani",
            "House in Karen",
            "Studio CBD",
          ].map((tag) => (
            <button
              key={tag}
              style={{
                background: "rgba(255,255,255,0.12)",
                backdropFilter: "blur(8px)",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: 20,
                color: "rgba(255,255,255,0.85)",
                padding: "6px 16px",
                cursor: "pointer",
                fontFamily: "'Inter', sans-serif",
                fontWeight: 400,
                fontSize: 13,
                transition: "background 0.15s",
              }}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Component: PropertyCard ──────────────────────────────────────────────────
function PropertyCard({
  listing,
  onViewDetails,
}: {
  listing: PropertyListing;
  onViewDetails: () => void;
}) {
  const [fav, setFav] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: CARD_BG,
        borderRadius: 16,
        overflow: "hidden",
        boxShadow: hovered
          ? "0 16px 48px rgba(27,40,87,0.16)"
          : "0 4px 20px rgba(27,40,87,0.08)",
        transition: "box-shadow 0.25s, transform 0.25s",
        transform: hovered ? "translateY(-4px)" : "none",
        border: "1px solid rgba(0,0,0,0.05)",
        cursor: "pointer",
      }}
    >
      {/* Image */}
      <div
        style={{
          position: "relative",
          height: 210,
          overflow: "hidden",
          background: "#E5E7EB",
        }}
      >
        <img
          src={listing.img}
          alt={listing.name}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transition: "transform 0.4s",
            transform: hovered ? "scale(1.06)" : "scale(1)",
          }}
        />
        {/* Type badge */}
        <div
          style={{
            position: "absolute",
            top: 14,
            left: 14,
            background: NAVY,
            color: "#fff",
            borderRadius: 8,
            padding: "4px 12px",
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            fontSize: 11,
            letterSpacing: 0.5,
          }}
        >
          {listing.type}
        </div>
        {/* Availability */}
        {!listing.available && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 16,
                color: "#fff",
                background: "rgba(0,0,0,0.5)",
                padding: "6px 20px",
                borderRadius: 8,
              }}
            >
              Coming Soon
            </span>
          </div>
        )}
        {/* Favourite */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setFav((f) => !f);
          }}
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            background: "rgba(255,255,255,0.92)",
            border: "none",
            borderRadius: "50%",
            width: 36,
            height: 36,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
            transition: "transform 0.15s",
          }}
        >
          <HeartIcon filled={fav} />
        </button>
      </div>

      {/* Content */}
      <div style={{ padding: "16px 18px 18px" }}>
        {/* Rating */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            marginBottom: 8,
          }}
        >
          {[1, 2, 3, 4, 5].map((i) => (
            <StarIcon key={i} filled={i <= Math.round(listing.rating)} />
          ))}
          <span
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 12,
              color: TEXT_MID,
              marginLeft: 4,
            }}
          >
            {listing.rating} ({listing.reviews} reviews)
          </span>
        </div>

        <h3
          style={{
            fontFamily: "'Inter', sans-serif",
            fontWeight: 700,
            fontSize: 16,
            color: TEXT_DARK,
            marginBottom: 6,
            lineHeight: 1.3,
          }}
        >
          {listing.name}
        </h3>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            marginBottom: 14,
            color: TEXT_MID,
          }}
        >
          <MapPinIcon />
          <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13 }}>
            {listing.location}
          </span>
        </div>

        {/* Stats row */}
        <div
          style={{
            display: "flex",
            gap: 16,
            paddingTop: 14,
            borderTop: "1px solid #F3F4F6",
            marginBottom: 14,
          }}
        >
          {[
            { icon: <BedIcon />, val: `${listing.beds} Beds` },
            { icon: <BathIcon />, val: `${listing.baths} Baths` },
            {
              icon: <AreaIcon />,
              val: `${listing.area.toLocaleString()} sqft`,
            },
          ].map((s) => (
            <div
              key={s.val}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                color: TEXT_MID,
              }}
            >
              {s.icon}
              <span
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                {s.val}
              </span>
            </div>
          ))}
        </div>

        {/* Price + CTA */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 800,
                fontSize: 20,
                color: NAVY,
              }}
            >
              KSh {listing.price.toLocaleString()}
            </span>
            <span
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 12,
                color: TEXT_LIGHT,
                marginLeft: 4,
              }}
            >
              /month
            </span>
          </div>
          <button
            onClick={onViewDetails}
            style={{
              background: NAVY,
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "9px 14px",
              cursor: "pointer",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: 13,
              transition: "opacity 0.15s",
            }}
          >
            View Details
          </button>
        </div>
      </div>
    </div>
  );
}

function PropertyDetailsModal({
  listing,
  onClose,
  onBookNow,
}: {
  listing: PropertyListing;
  onClose: () => void;
  onBookNow: () => void;
}) {
  return (
    <div
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 500,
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
        aria-label={`${listing.name} details`}
        style={{
          width: "min(720px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          background: CARD_BG,
          borderRadius: 12,
        }}
      >
        <img
          src={listing.img}
          alt={listing.name}
          style={{ width: "100%", height: 260, objectFit: "cover" }}
        />
        <div style={{ padding: "24px 28px 28px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <div>
              <p
                style={{
                  color: ORANGE,
                  fontSize: 12,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  marginBottom: 6,
                }}
              >
                {listing.type}
              </p>
              <h2 style={{ color: NAVY, fontSize: 24, lineHeight: 1.25 }}>
                {listing.name}
              </h2>
              <p style={{ color: TEXT_MID, marginTop: 6 }}>
                {listing.location}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close property details"
              style={{
                border: "1px solid #E5E7EB",
                background: "#fff",
                borderRadius: 8,
                padding: "7px 10px",
                cursor: "pointer",
                color: TEXT_MID,
              }}
            >
              Close
            </button>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
              gap: 12,
              padding: "18px 0",
              margin: "18px 0",
              borderTop: "1px solid #E5E7EB",
              borderBottom: "1px solid #E5E7EB",
              color: TEXT_DARK,
              fontSize: 14,
            }}
          >
            <span>{listing.roomType || `${listing.beds} bedrooms`}</span>
            <span>{listing.baths} bathrooms</span>
            <span>{listing.area.toLocaleString()} sqft</span>
            <span>
              {listing.rating} rating ({listing.reviews} reviews)
            </span>
          </div>
          <p style={{ color: TEXT_MID, lineHeight: 1.65 }}>
            {listing.description ||
              `${listing.type} available in ${listing.location}. Contact the landlord to arrange a viewing and confirm the property details.`}
          </p>
          <div style={{ marginTop: 18 }}>
            <h3 style={{ color: NAVY, fontSize: 15, marginBottom: 8 }}>
              Amenities
            </h3>
            <p style={{ color: TEXT_MID, fontSize: 14 }}>
              {listing.amenities?.length
                ? listing.amenities.join(" · ")
                : "Amenities have not been provided for this listing."}
            </p>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              marginTop: 24,
              flexWrap: "wrap",
            }}
          >
            <div>
              <strong style={{ color: NAVY, fontSize: 21 }}>
                KSh {listing.price.toLocaleString()}
              </strong>
              <span style={{ color: TEXT_LIGHT, fontSize: 13 }}> / month</span>
              {listing.deposit ? (
                <p style={{ color: TEXT_MID, fontSize: 12, marginTop: 4 }}>
                  Deposit: KSh {listing.deposit.toLocaleString()}
                </p>
              ) : null}
            </div>
            {listing.available ? (
              <button
                onClick={onBookNow}
                style={{
                  border: "none",
                  borderRadius: 8,
                  background: ORANGE,
                  color: "#fff",
                  padding: "12px 20px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Request to Book
              </button>
            ) : (
              <span style={{ color: TEXT_MID, fontWeight: 600 }}>
                Currently unavailable
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function BookingRequestModal({
  listing,
  user,
  onClose,
  onUnauthorized,
}: {
  listing: PropertyListing;
  user: AuthUser;
  onClose: () => void;
  onUnauthorized: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setError("");

    try {
      const bookingRequest = {
        propertyId: listing.id,
        phone: String(formData.get("phone") ?? ""),
        moveInDate: String(formData.get("moveInDate") ?? ""),
        message: String(formData.get("message") ?? ""),
      };
      if (isBookingApiConfigured) {
        await submitBookingRequest(bookingRequest);
        setConfirmation("Your booking request has been sent to the landlord.");
      } else {
        setError(
          "Booking is unavailable because the booking service is not configured.",
        );
      }
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        onUnauthorized();
        return;
      }
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not send your request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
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
          background: CARD_BG,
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
            <p style={{ color: TEXT_MID, fontSize: 14, marginTop: 6 }}>
              {listing.name} · KSh {listing.price.toLocaleString()} / month
            </p>
            <p style={{ color: TEXT_LIGHT, fontSize: 12, marginTop: 4 }}>
              Signed in as {user.email}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close booking request"
            style={{
              border: "1px solid #E5E7EB",
              background: "#fff",
              borderRadius: 8,
              padding: "7px 10px",
              cursor: "pointer",
              color: TEXT_MID,
            }}
          >
            Close
          </button>
        </div>
        {confirmation ? (
          <p role="status" style={{ color: "#047857", lineHeight: 1.6 }}>
            {confirmation}
          </p>
        ) : (
          <>
            <form
              onSubmit={(event) => void handleSubmit(event)}
              style={{ display: "grid", gap: 14 }}
            >
              {[
                { label: "Phone number", name: "phone", type: "tel" },
                {
                  label: "Preferred move-in date",
                  name: "moveInDate",
                  type: "date",
                },
              ].map((field) => (
                <label
                  key={field.name}
                  style={{
                    display: "grid",
                    gap: 6,
                    color: TEXT_MID,
                    fontSize: 13,
                  }}
                >
                  {field.label}
                  <input
                    name={field.name}
                    type={field.type}
                    required
                    style={{
                      width: "100%",
                      border: "1px solid #D1D5DB",
                      borderRadius: 6,
                      padding: "10px 12px",
                      font: "inherit",
                      color: TEXT_DARK,
                    }}
                  />
                </label>
              ))}
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: TEXT_MID,
                  fontSize: 13,
                }}
              >
                Message to landlord (optional)
                <textarea
                  name="message"
                  rows={3}
                  style={{
                    width: "100%",
                    border: "1px solid #D1D5DB",
                    borderRadius: 6,
                    padding: "10px 12px",
                    font: "inherit",
                    color: TEXT_DARK,
                    resize: "vertical",
                  }}
                />
              </label>
              {error ? (
                <p role="alert" style={{ color: "#B91C1C", fontSize: 13 }}>
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  border: "none",
                  borderRadius: 8,
                  background: isSubmitting ? "#9CA3AF" : ORANGE,
                  color: "#fff",
                  padding: "12px 20px",
                  fontWeight: 700,
                  cursor: isSubmitting ? "wait" : "pointer",
                }}
              >
                {isSubmitting ? "Sending request..." : "Send booking request"}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

// ─── Component: Listings ──────────────────────────────────────────────────────
function Listings({
  listingsRef,
  searchFilters,
  onRequestBooking,
}: {
  listingsRef: React.RefObject<HTMLElement>;
  searchFilters: PropertySearchFilters | null;
  onRequestBooking: (listing: PropertyListing) => void;
}) {
  const [propertyListings, setPropertyListings] = useState(listings);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [selectedProperty, setSelectedProperty] =
    useState<PropertyListing | null>(null);
  const [activeType, setActiveType] = useState("All");
  const tabs = [
    "All",
    "Apartment",
    "House",
    "Studio",
    "Penthouse",
    "Loft",
    "Single Room",
    "Bedsitter",
  ];
  useEffect(() => {
    if (!searchFilters) return;

    const controller = new AbortController();
    setIsLoading(true);
    setApiError("");

    fetchProperties(searchFilters, controller.signal)
      .then((results) => {
        setPropertyListings(results ?? listings);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setPropertyListings([]);
        setApiError("Could not load properties. Please try searching again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [searchFilters]);

  const budgetMatch = searchFilters?.budget.match(/[\d,]+/);
  const budgetLimit = budgetMatch
    ? Number(budgetMatch[0].replace(/,/g, ""))
    : null;
  const searchText = searchFilters?.query.trim().toLowerCase();
  const filtered = propertyListings.filter((listing) => {
    const matchesTab = activeType === "All" || listing.type === activeType;
    const matchesCity =
      !searchFilters ||
      searchFilters.county === "All Counties" ||
      listing.county === searchFilters.county;
    const matchesTown =
      !searchFilters ||
      searchFilters.town === "All Towns" ||
      listing.town === searchFilters.town;
    const matchesLocality =
      !searchFilters ||
      !searchFilters.locality.trim() ||
      listing.locality
        .toLowerCase()
        .includes(searchFilters.locality.trim().toLowerCase());
    const matchesType =
      !searchFilters ||
      searchFilters.type === "All Types" ||
      listing.type === searchFilters.type;
    const matchesRoom =
      !searchFilters ||
      searchFilters.room === "Any Rooms" ||
      listing.roomType === searchFilters.room;
    const matchesBudget = budgetLimit === null || listing.price <= budgetLimit;
    const matchesText =
      !searchText ||
      `${listing.name} ${listing.location} ${listing.type} ${listing.roomType}`
        .toLowerCase()
        .includes(searchText);
    return (
      matchesTab &&
      matchesCity &&
      matchesTown &&
      matchesLocality &&
      matchesType &&
      matchesRoom &&
      matchesBudget &&
      matchesText
    );
  });

  return (
    <section
      ref={listingsRef}
      id="listings"
      style={{ background: LIGHT_BG, padding: "80px 24px" }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 36,
          }}
        >
          <div>
            <div
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: 13,
                color: ORANGE,
                textTransform: "uppercase",
                letterSpacing: 1.5,
                marginBottom: 8,
              }}
            >
              Available Listings
            </div>
            <h2
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 800,
                fontSize: "clamp(24px, 3.5vw, 36px)",
                color: NAVY,
                lineHeight: 1.15,
                letterSpacing: "-0.8px",
              }}
            >
              Properties Available Now
            </h2>
            <p
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 14,
                color: TEXT_MID,
                marginTop: 10,
                maxWidth: 520,
              }}
            >
              Browse verified homes currently open for booking requests — filter
              by type to narrow the results.
            </p>
          </div>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: 14,
              color: TEXT_MID,
              paddingBottom: 6,
            }}
          >
            {isLoading
              ? "Loading properties…"
              : `${filtered.length} propert${filtered.length === 1 ? "y" : "ies"} shown`}
          </div>
        </div>

        {/* Type filter tabs */}
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 32,
          }}
        >
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setActiveType(t)}
              style={{
                background: activeType === t ? NAVY : CARD_BG,
                color: activeType === t ? "#fff" : TEXT_MID,
                border: `1.5px solid ${activeType === t ? NAVY : "#E5E7EB"}`,
                borderRadius: 24,
                padding: "7px 20px",
                cursor: "pointer",
                fontFamily: "'Inter', sans-serif",
                fontWeight: 500,
                fontSize: 13,
                transition: "all 0.18s",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: 24,
          }}
        >
          {isLoading ? (
            <p style={{ gridColumn: "1 / -1", color: TEXT_MID }}>
              Searching available properties...
            </p>
          ) : apiError ? (
            <p style={{ gridColumn: "1 / -1", color: TEXT_MID }}>{apiError}</p>
          ) : filtered.length > 0 ? (
            filtered.map((listing) => (
              <PropertyCard
                key={listing.id}
                listing={listing}
                onViewDetails={() => setSelectedProperty(listing)}
              />
            ))
          ) : (
            <p style={{ gridColumn: "1 / -1", color: TEXT_MID }}>
              No properties found for these search options.
            </p>
          )}
        </div>
      </div>
      {selectedProperty ? (
        <PropertyDetailsModal
          listing={selectedProperty}
          onClose={() => setSelectedProperty(null)}
          onBookNow={() => {
            onRequestBooking(selectedProperty);
            setSelectedProperty(null);
          }}
        />
      ) : null}
    </section>
  );
}

// ─── Component: SectionHeading ─────────────────────────────────────────────
function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div
      style={{
        textAlign: "center",
        marginBottom: 48,
        maxWidth: 680,
        marginLeft: "auto",
        marginRight: "auto",
      }}
    >
      <div
        style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 600,
          fontSize: 13,
          color: ORANGE,
          textTransform: "uppercase",
          letterSpacing: 1.5,
          marginBottom: 10,
        }}
      >
        {eyebrow}
      </div>
      <h2
        style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 800,
          fontSize: "clamp(24px, 3.5vw, 36px)",
          color: NAVY,
          letterSpacing: "-0.8px",
          lineHeight: 1.2,
        }}
      >
        {title}
      </h2>
      <p
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: 16,
          color: TEXT_MID,
          margin: "14px auto 0",
          lineHeight: 1.7,
        }}
      >
        {description}
      </p>
    </div>
  );
}

// ─── Component: Reviews ─────────────────────────────────────────────────────
function Reviews({ reviewsRef }: { reviewsRef: React.RefObject<HTMLElement> }) {
  const [reviewFilter, setReviewFilter] = useState<
    "all" | "tenant" | "landlord"
  >("all");
  return (
    <section
      ref={reviewsRef}
      id="reviews"
      style={{ background: LIGHT_BG, padding: "80px 24px" }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <SectionHeading
          eyebrow="Reviews"
          title="What tenants and landlords are saying"
          description="First-hand accounts from tenants who found homes and landlords who filled vacancies through Yudo OT."
        />
        {/* Rating summary + audience filter */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 20,
            background: CARD_BG,
            borderRadius: 16,
            padding: "20px 24px",
            border: "1px solid rgba(0,0,0,0.05)",
            boxShadow: "0 8px 28px rgba(27,40,87,0.06)",
            marginBottom: 24,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 800,
                fontSize: 40,
                color: NAVY,
                lineHeight: 1,
              }}
            >
              {reviewSummary.average}
            </div>
            <div>
              <div style={{ display: "flex", gap: 2, marginBottom: 6 }}>
                {["★", "★", "★", "★", "★"].map((star) => (
                  <span key={star} style={{ color: ORANGE, fontSize: 16 }}>
                    {star}
                  </span>
                ))}
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 13,
                  color: TEXT_MID,
                }}
              >
                Average rating from {reviewSummary.total} tenant and landlord
                reviews
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(
              [
                { id: "all", label: "All reviews" },
                { id: "tenant", label: "Tenants" },
                { id: "landlord", label: "Landlords" },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                onClick={() => setReviewFilter(chip.id)}
                style={{
                  background: reviewFilter === chip.id ? NAVY : CARD_BG,
                  color: reviewFilter === chip.id ? "#fff" : TEXT_MID,
                  border: `1.5px solid ${
                    reviewFilter === chip.id ? NAVY : "#E5E7EB"
                  }`,
                  borderRadius: 24,
                  padding: "7px 18px",
                  cursor: "pointer",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 500,
                  fontSize: 13,
                  transition: "all 0.18s",
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 24,
          }}
        >
          {reviews
            .filter(
              (item) => reviewFilter === "all" || item.group === reviewFilter,
            )
            .map((item) => (
            <div
              key={item.name}
              style={{
                background: CARD_BG,
                borderRadius: 16,
                padding: "28px",
                boxShadow: "0 8px 28px rgba(27,40,87,0.08)",
                border: "1px solid rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ display: "flex", gap: 2, marginBottom: 14 }}>
                {["★", "★", "★", "★", "★"].map((star) => (
                  <span key={star} style={{ color: ORANGE, fontSize: 16 }}>
                    {star}
                  </span>
                ))}
              </div>
              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 15,
                  color: TEXT_MID,
                  lineHeight: 1.7,
                  marginBottom: 20,
                }}
              >
                “{item.quote}”
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: "50%",
                    background: `${ORANGE}20`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 700,
                    color: NAVY,
                  }}
                >
                  {item.name.charAt(0)}
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 700,
                      fontSize: 15,
                      color: NAVY,
                    }}
                  >
                    {item.name}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 13,
                      color: TEXT_LIGHT,
                    }}
                  >
                    {item.role}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Component: About ───────────────────────────────────────────────────────
function About({ aboutRef }: { aboutRef: React.RefObject<HTMLElement> }) {
  return (
    <section
      ref={aboutRef}
      id="about"
      style={{ background: CARD_BG, padding: "80px 24px" }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "1.1fr 0.9fr",
          gap: 40,
          alignItems: "center",
        }}
        className="about-grid"
      >
        <div>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: 13,
              color: ORANGE,
              textTransform: "uppercase",
              letterSpacing: 1.5,
              marginBottom: 12,
            }}
          >
            About Yudo OT
          </div>
          <h2
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 800,
              fontSize: "clamp(24px, 3.5vw, 36px)",
              color: NAVY,
              letterSpacing: "-0.8px",
              lineHeight: 1.2,
              marginBottom: 16,
            }}
          >
            A modern rental marketplace built for Kenya
          </h2>
          <p
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 15,
              color: TEXT_MID,
              lineHeight: 1.75,
              marginBottom: 22,
            }}
          >
            {aboutStory}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {aboutMilestones.map((milestone) => (
              <div
                key={milestone.year}
                style={{ display: "flex", alignItems: "flex-start", gap: 12 }}
              >
                <div
                  style={{
                    minWidth: 52,
                    background: `${ORANGE}18`,
                    borderRadius: 8,
                    padding: "4px 8px",
                    textAlign: "center",
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 800,
                    fontSize: 13,
                    color: NAVY,
                  }}
                >
                  {milestone.year}
                </div>
                <span
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 14,
                    color: TEXT_MID,
                    lineHeight: 1.6,
                  }}
                >
                  {milestone.text}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div
          style={{
            background: LIGHT_BG,
            borderRadius: 20,
            padding: "32px",
            border: "1px solid rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              fontSize: 18,
              color: NAVY,
              marginBottom: 12,
            }}
          >
            What guides us
          </div>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            {aboutValues.map((value) => (
              <li
                key={value.title}
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 14,
                  color: TEXT_MID,
                  lineHeight: 1.6,
                }}
              >
                <span
                  style={{
                    fontWeight: 700,
                    color: NAVY,
                    display: "block",
                    marginBottom: 2,
                  }}
                >
                  • {value.title}
                </span>
                {value.desc}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// ─── Component: LandlordsDashboard ─────────────────────────────────────────
function LandlordsDashboard({
  landlordsRef,
  onOpen,
  onAuthOpen,
}: {
  landlordsRef: React.RefObject<HTMLElement>;
  onOpen: () => void;
  onAuthOpen?: () => void;
}) {
  const stats = [
    { label: "Active properties", value: "18", note: "+3 this month" },
    { label: "Occupancy", value: "94%", note: "Strong demand" },
    { label: "Pending requests", value: "6", note: "2 urgent" },
    { label: "Monthly income", value: "KSh 1.24M", note: "Forecasted" },
  ];

  const properties = [
    {
      name: "Westlands Residence",
      tenant: "Amina K.",
      occupancy: "Occupied · 3 bed",
      status: "Healthy",
    },
    {
      name: "Kilimani Loft",
      tenant: "No tenant yet",
      occupancy: "Vacant · 2 bed",
      status: "Open",
    },
    {
      name: "Karen Villa",
      tenant: "Daniel M.",
      occupancy: "Occupied · 4 bed",
      status: "Healthy",
    },
  ];

  const tasks = [
    { title: "Confirm viewing for Karen Villa", time: "Today · 4:00 PM" },
    {
      title: "Send rent reminder to Westlands Residence",
      time: "Tomorrow · 9:30 AM",
    },
    {
      title: "Review new application for Kilimani Loft",
      time: "Friday · 11:00 AM",
    },
  ];

  return (
    <section
      ref={landlordsRef}
      id="landlords"
      style={{
        background: "linear-gradient(135deg, #f8faff 0%, #eef4ff 100%)",
        padding: "80px 24px",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <SectionHeading
          eyebrow="Landlords"
          title="A dashboard built for property management"
          description="Monitor performance, stay on top of tenant activity, and manage your rentals without switching tools."
        />
        {/* How listing works */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 24,
            marginBottom: 24,
          }}
        >
          {landlordSteps.map((item) => (
            <div
              key={item.step}
              style={{
                background: CARD_BG,
                borderRadius: 16,
                padding: "24px",
                border: "1px solid rgba(0,0,0,0.05)",
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  background: ORANGE,
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 800,
                  fontSize: 16,
                  marginBottom: 14,
                }}
              >
                {item.step}
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 700,
                  fontSize: 15,
                  color: NAVY,
                  marginBottom: 8,
                }}
              >
                {item.title}
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 13,
                  color: TEXT_MID,
                  lineHeight: 1.65,
                }}
              >
                {item.desc}
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.05fr 0.95fr",
            gap: 24,
          }}
          className="landlords-grid"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div
              style={{
                background: NAVY,
                borderRadius: 24,
                padding: "28px 30px",
                color: "#fff",
                boxShadow: "0 18px 44px rgba(27,40,87,0.18)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 600,
                    fontSize: 13,
                    color: "rgba(255,255,255,0.7)",
                    textTransform: "uppercase",
                    letterSpacing: 1.2,
                    marginBottom: 8,
                  }}
                >
                  Welcome back
                </div>
                <div
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 800,
                    fontSize: 24,
                    letterSpacing: "-0.5px",
                  }}
                >
                  Your portfolio is performing well
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  onClick={onOpen}
                  style={{
                    background: ORANGE,
                    border: "none",
                    borderRadius: 12,
                    color: "#fff",
                    padding: "12px 20px",
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  Open Dashboard
                </button>
                {onAuthOpen ? (
                  <button
                    onClick={onAuthOpen}
                    style={{
                      background: "transparent",
                      border: "1.5px solid rgba(255,255,255,0.5)",
                      borderRadius: 12,
                      color: "#fff",
                      padding: "12px 20px",
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 700,
                      fontSize: 14,
                      cursor: "pointer",
                    }}
                  >
                    Sign in / Register
                  </button>
                ) : null}
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 16,
              }}
            >
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  style={{
                    background: CARD_BG,
                    borderRadius: 16,
                    padding: "20px",
                    border: "1px solid rgba(0,0,0,0.05)",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 13,
                      color: TEXT_LIGHT,
                      marginBottom: 8,
                    }}
                  >
                    {stat.label}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 800,
                      fontSize: 24,
                      color: NAVY,
                      marginBottom: 6,
                    }}
                  >
                    {stat.value}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 13,
                      color: ORANGE,
                    }}
                  >
                    {stat.note}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              background: CARD_BG,
              borderRadius: 24,
              padding: "24px",
              border: "1px solid rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 18,
                color: NAVY,
                marginBottom: 16,
              }}
            >
              Why landlords list with Yudo OT
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 12,
                marginBottom: 20,
              }}
            >
              {landlordBenefits.map((benefit) => (
                <div
                  key={benefit}
                  style={{ display: "flex", alignItems: "center", gap: 10 }}
                >
                  <CheckCircleIcon />
                  <span
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 14,
                      color: TEXT_MID,
                    }}
                  >
                    {benefit}
                  </span>
                </div>
              ))}
            </div>
            <div
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 15,
                color: NAVY,
                marginBottom: 12,
              }}
            >
              A look inside your dashboard
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {properties.map((property) => (
                <div
                  key={property.name}
                  style={{
                    background: LIGHT_BG,
                    borderRadius: 14,
                    padding: "14px 16px",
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
                    <div
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontWeight: 700,
                        fontSize: 15,
                        color: NAVY,
                      }}
                    >
                      {property.name}
                    </div>
                    <div
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 12,
                        fontWeight: 700,
                        color: property.status === "Healthy" ? ORANGE : NAVY,
                      }}
                    >
                      {property.status}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 13,
                      color: TEXT_MID,
                    }}
                  >
                    {property.tenant} · {property.occupancy}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 24,
            marginTop: 24,
          }}
          className="landlords-bottom-grid"
        >
          <div
            style={{
              background: CARD_BG,
              borderRadius: 20,
              padding: "24px",
              border: "1px solid rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 18,
                color: NAVY,
                marginBottom: 16,
              }}
            >
              Upcoming viewings
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {tasks.slice(0, 2).map((task) => (
                <div
                  key={task.title}
                  style={{
                    background: LIGHT_BG,
                    borderRadius: 12,
                    padding: "12px 14px",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 600,
                      fontSize: 14,
                      color: NAVY,
                      marginBottom: 4,
                    }}
                  >
                    {task.title}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 13,
                      color: TEXT_MID,
                    }}
                  >
                    {task.time}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div
            style={{
              background: NAVY,
              borderRadius: 20,
              padding: "24px",
              color: "#fff",
            }}
          >
            <div
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 18,
                marginBottom: 16,
              }}
            >
              Priority tasks
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {tasks.map((task) => (
                <div
                  key={task.title}
                  style={{
                    border: "1px solid rgba(255,255,255,0.14)",
                    borderRadius: 12,
                    padding: "12px 14px",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 600,
                      fontSize: 14,
                      marginBottom: 4,
                    }}
                  >
                    {task.title}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 13,
                      color: "rgba(255,255,255,0.7)",
                    }}
                  >
                    {task.time}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Component: Contact ────────────────────────────────────────────────────
function Contact({ contactRef }: { contactRef: React.RefObject<HTMLElement> }) {
  return (
    <section
      ref={contactRef}
      id="contact"
      style={{ background: LIGHT_BG, padding: "80px 24px" }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <SectionHeading
          eyebrow="Contact"
          title="Talk to the Yudo OT team"
          description="Questions about a listing, a booking, or your account? Reach us through any of the channels below."
        />
        {/* Contact channels */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 24,
            marginBottom: 24,
          }}
        >
          {contactChannels.map((channel) => (
            <div
              key={channel.title}
              style={{
                background: CARD_BG,
                borderRadius: 16,
                padding: "24px",
                border: "1px solid rgba(0,0,0,0.05)",
                boxShadow: "0 8px 28px rgba(27,40,87,0.06)",
              }}
            >
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: 13,
                  color: ORANGE,
                  textTransform: "uppercase",
                  letterSpacing: 1.2,
                  marginBottom: 10,
                }}
              >
                {channel.title}
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 700,
                  fontSize: 16,
                  color: NAVY,
                  marginBottom: 6,
                  wordBreak: "break-word",
                }}
              >
                {channel.value}
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 13,
                  color: TEXT_MID,
                }}
              >
                {channel.note}
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 24,
            alignItems: "stretch",
          }}
          className="contact-grid"
        >
          <div
            style={{
              background: CARD_BG,
              borderRadius: 20,
              padding: "32px",
              boxShadow: "0 8px 28px rgba(27,40,87,0.08)",
              border: "1px solid rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 18,
                color: NAVY,
                marginBottom: 16,
              }}
            >
              Frequently asked questions
            </div>
            <div
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              {contactFaqs.map((faq) => (
                <div
                  key={faq.q}
                  style={{
                    background: LIGHT_BG,
                    borderRadius: 14,
                    padding: "16px 18px",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 700,
                      fontSize: 14,
                      color: NAVY,
                      marginBottom: 6,
                    }}
                  >
                    {faq.q}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 13,
                      color: TEXT_MID,
                      lineHeight: 1.65,
                    }}
                  >
                    {faq.a}
                  </div>
                </div>
              ))}
            </div>
            <p
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 13,
                color: TEXT_LIGHT,
                marginTop: 18,
              }}
            >
              Can't find your answer? Email support@yudoot.co.ke or call +254
              700 000 000.
            </p>
          </div>
          <div
            style={{
              background: NAVY,
              borderRadius: 20,
              padding: "32px",
              color: "#fff",
            }}
          >
            <div
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 18,
                marginBottom: 12,
              }}
            >
              Report a problem
            </div>
            <p
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 15,
                lineHeight: 1.7,
                color: "rgba(255,255,255,0.82)",
                marginBottom: 20,
              }}
            >
              Spotted a listing that looks wrong, a payment issue, or a sign-in
              problem? Send us the details and our team will investigate within
              one business day.
            </p>
            <a
              href="mailto:support@yudoot.co.ke"
              style={{
                background: ORANGE,
                border: "none",
                borderRadius: 12,
                color: "#fff",
                padding: "12px 24px",
                cursor: "pointer",
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 15,
                textDecoration: "none",
                display: "inline-block",
              }}
            >
              Email Support
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Component: Features ──────────────────────────────────────────────────────
function Features() {
  return (
    <section style={{ background: CARD_BG, padding: "80px 24px" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: 13,
              color: ORANGE,
              textTransform: "uppercase",
              letterSpacing: 1.5,
              marginBottom: 10,
            }}
          >
            Why Choose Yudo OT
          </div>
          <h2
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 800,
              fontSize: "clamp(24px, 3.5vw, 36px)",
              color: NAVY,
              letterSpacing: "-0.8px",
              lineHeight: 1.2,
            }}
          >
            Everything You Need to Rent Smarter
          </h2>
          <p
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 16,
              color: TEXT_MID,
              maxWidth: 520,
              margin: "14px auto 0",
              lineHeight: 1.7,
            }}
          >
            From search to sign-off, we simplify every step of the rental
            journey for tenants and landlords alike.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 24,
          }}
        >
          {features.map((f, i) => (
            <div
              key={i}
              style={{
                background: LIGHT_BG,
                borderRadius: 16,
                padding: "32px 28px",
                border: "1.5px solid rgba(0,0,0,0.04)",
                transition: "box-shadow 0.2s, transform 0.2s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.boxShadow =
                  "0 12px 36px rgba(27,40,87,0.10)";
                (e.currentTarget as HTMLElement).style.transform =
                  "translateY(-4px)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.boxShadow = "none";
                (e.currentTarget as HTMLElement).style.transform = "none";
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  background: `${ORANGE}18`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 20,
                }}
              >
                {f.icon}
              </div>
              <h3
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 700,
                  fontSize: 17,
                  color: NAVY,
                  marginBottom: 10,
                }}
              >
                {f.title}
              </h3>
              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 14,
                  color: TEXT_MID,
                  lineHeight: 1.65,
                }}
              >
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Component: Split CTA ─────────────────────────────────────────────────────
function SplitCTA() {
  return (
    <section style={{ background: LIGHT_BG, padding: "80px 24px" }}>
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 24,
        }}
        className="split-grid"
      >
        {/* Tenant card */}
        <div
          style={{
            background: NAVY,
            borderRadius: 20,
            padding: "44px 40px",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: -30,
              top: -30,
              width: 180,
              height: 180,
              borderRadius: "50%",
              background: `${ORANGE}18`,
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 20,
              bottom: -40,
              width: 120,
              height: 120,
              borderRadius: "50%",
              background: `${ORANGE}10`,
            }}
          />
          <div style={{ position: "relative", zIndex: 1 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: `${ORANGE}30`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 24,
              }}
            >
              <HouseIcon size={26} color={ORANGE} />
            </div>
            <h3
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 800,
                fontSize: 26,
                color: "#fff",
                marginBottom: 14,
                letterSpacing: "-0.5px",
              }}
            >
              For Tenants
            </h3>
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                marginBottom: 32,
              }}
            >
              {[
                "Browse thousands of verified listings",
                "Book viewings with one click",
                "Pay rent securely online",
                "Get due date & deal notifications",
              ].map((item) => (
                <li
                  key={item}
                  style={{ display: "flex", alignItems: "center", gap: 10 }}
                >
                  <CheckCircleIcon />
                  <span
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 14,
                      color: "rgba(255,255,255,0.82)",
                    }}
                  >
                    {item}
                  </span>
                </li>
              ))}
            </ul>
            <button
              style={{
                background: ORANGE,
                border: "none",
                borderRadius: 12,
                color: "#fff",
                padding: "12px 28px",
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 15,
                cursor: "pointer",
                boxShadow: `0 6px 20px ${ORANGE}66`,
              }}
            >
              Find a Home
            </button>
          </div>
        </div>

        {/* Landlord card */}
        <div
          style={{
            background: ORANGE,
            borderRadius: 20,
            padding: "44px 40px",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: -30,
              top: -30,
              width: 180,
              height: 180,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.15)",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 20,
              bottom: -40,
              width: 120,
              height: 120,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.08)",
            }}
          />
          <div style={{ position: "relative", zIndex: 1 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: "rgba(255,255,255,0.25)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 24,
              }}
            >
              <HouseIcon size={26} color="#fff" />
            </div>
            <h3
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 800,
                fontSize: 26,
                color: "#fff",
                marginBottom: 14,
                letterSpacing: "-0.5px",
              }}
            >
              For Landlords
            </h3>
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                marginBottom: 32,
              }}
            >
              {[
                "List & manage your properties",
                "Handle tenant applications",
                "Receive payments to your bank",
                "Track analytics & reports",
              ].map((item) => (
                <li
                  key={item}
                  style={{ display: "flex", alignItems: "center", gap: 10 }}
                >
                  <div style={{ width: 20, height: 20, flexShrink: 0 }}>
                    <svg
                      width={20}
                      height={20}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#fff"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  </div>
                  <span
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 14,
                      color: "rgba(255,255,255,0.9)",
                    }}
                  >
                    {item}
                  </span>
                </li>
              ))}
            </ul>
            <button
              style={{
                background: NAVY,
                border: "none",
                borderRadius: 12,
                color: "#fff",
                padding: "12px 28px",
                fontFamily: "'Inter', sans-serif",
                fontWeight: 700,
                fontSize: 15,
                cursor: "pointer",
                boxShadow: `0 6px 20px ${NAVY}55`,
              }}
            >
              List Your Property
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Component: Stats ─────────────────────────────────────────────────────────
function Stats() {
  return (
    <section style={{ background: NAVY, padding: "64px 24px" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 0,
          }}
          className="stats-grid"
        >
          {stats.map((s, i) => (
            <div
              key={i}
              style={{
                textAlign: "center",
                padding: "20px 16px",
                borderRight:
                  i < stats.length - 1
                    ? "1px solid rgba(255,255,255,0.12)"
                    : "none",
              }}
            >
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 800,
                  fontSize: "clamp(32px, 5vw, 52px)",
                  color: ORANGE,
                  letterSpacing: "-1.5px",
                  lineHeight: 1,
                }}
              >
                {s.value}
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 500,
                  fontSize: 15,
                  color: "rgba(255,255,255,0.65)",
                  marginTop: 10,
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Component: Interior Showcase ─────────────────────────────────────────────
function Showcase() {
  return (
    <section style={{ background: CARD_BG, padding: "80px 24px" }}>
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 56,
          alignItems: "center",
        }}
        className="showcase-grid"
      >
        {/* Image */}
        <div
          style={{
            position: "relative",
            borderRadius: 20,
            overflow: "hidden",
            height: 460,
            background: "#E5E7EB",
          }}
        >
          <img
            src={IMG.interior}
            alt="Modern apartment interior"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          {/* Floating price tag */}
          <div
            style={{
              position: "absolute",
              bottom: 28,
              left: 28,
              background: CARD_BG,
              borderRadius: 14,
              padding: "14px 20px",
              boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            <span
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 500,
                fontSize: 12,
                color: TEXT_LIGHT,
              }}
            >
              Starting from
            </span>
            <span
              style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 800,
                fontSize: 22,
                color: NAVY,
              }}
            >
              KSh 42,000
              <span style={{ fontWeight: 400, fontSize: 13, color: TEXT_MID }}>
                /mo
              </span>
            </span>
          </div>
        </div>
        {/* Text */}
        <div>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: 13,
              color: ORANGE,
              textTransform: "uppercase",
              letterSpacing: 1.5,
              marginBottom: 12,
            }}
          >
            Trusted by Thousands
          </div>
          <h2
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 800,
              fontSize: "clamp(22px, 3vw, 36px)",
              color: NAVY,
              letterSpacing: "-0.8px",
              lineHeight: 1.2,
              marginBottom: 20,
            }}
          >
            A Platform Built for
            <br />
            Your Peace of Mind
          </h2>
          <p
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 15,
              color: TEXT_MID,
              lineHeight: 1.75,
              marginBottom: 28,
            }}
          >
            Every listing on Yudo OT is manually verified. We work with
            certified landlords, licensed agents, and trusted property managers
            to ensure you only see real, accurate, and fairly priced rentals.
          </p>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              marginBottom: 36,
            }}
          >
            {[
              {
                icon: <ShieldIcon />,
                title: "Verified Listings Only",
                desc: "All properties are inspected and confirmed before going live.",
              },
              {
                icon: <CreditCardIcon />,
                title: "Safe & Secure Payments",
                desc: "Bank-grade encryption on all transactions.",
              },
              {
                icon: <BellIcon />,
                title: "Rent Due Alerts",
                desc: "Never miss a payment with smart notification reminders.",
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{ display: "flex", gap: 16, alignItems: "flex-start" }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: `${ORANGE}15`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 700,
                      fontSize: 15,
                      color: NAVY,
                      marginBottom: 3,
                    }}
                  >
                    {item.title}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 13,
                      color: TEXT_MID,
                      lineHeight: 1.55,
                    }}
                  >
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button
            style={{
              background: NAVY,
              border: "none",
              borderRadius: 12,
              color: "#fff",
              padding: "14px 32px",
              cursor: "pointer",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              fontSize: 15,
              boxShadow: `0 6px 20px ${NAVY}44`,
            }}
          >
            Explore All Listings
          </button>
        </div>
      </div>
    </section>
  );
}

// ─── Component: Footer ────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer
      style={{
        background: NAVY,
        color: "rgba(255,255,255,0.7)",
        padding: "56px 24px 32px",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr 1fr 1fr",
            gap: 40,
            marginBottom: 48,
          }}
          className="footer-grid"
        >
          <div>
            <Logo />
            <p
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: 14,
                lineHeight: 1.7,
                marginTop: 18,
                maxWidth: 280,
              }}
            >
              Kenya's trusted rental marketplace. Find, book, and manage your
              perfect home — all in one platform.
            </p>
          </div>
          {[
            {
              title: "Platform",
              links: [
                "Home",
                "Listings",
                "Reviews",
                "Landlords",
                "About Us",
                "Contact",
              ],
            },
            {
              title: "For Users",
              links: [
                "Tenant Dashboard",
                "Landlord Portal",
                "Book a Viewing",
                "Payment Centre",
                "Notifications",
              ],
            },
            {
              title: "Support",
              links: [
                "Help Centre",
                "Contact Us",
                "Privacy Policy",
                "Terms of Service",
                "Cookie Policy",
              ],
            },
          ].map((col) => (
            <div key={col.title}>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 700,
                  fontSize: 13,
                  color: "#fff",
                  textTransform: "uppercase",
                  letterSpacing: 1.2,
                  marginBottom: 18,
                }}
              >
                {col.title}
              </div>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {col.links.map((l) => (
                  <li key={l}>
                    <a
                      href="#"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 14,
                        color: "rgba(255,255,255,0.6)",
                        textDecoration: "none",
                        transition: "color 0.15s",
                      }}
                    >
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: 24,
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13 }}>
            © 2026 Yudo OT. All rights reserved.
          </span>
          <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 13 }}>
            Built with ♥ for Kenya's rental market
          </span>
        </div>
      </div>
    </footer>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [activeSection, setActiveSection] = useState(() => {
    const section = sectionForPath(window.location.pathname);
    return section ?? "home";
  });
  const [pageSection, setPageSection] = useState(() =>
    sectionForPath(window.location.pathname),
  );
  const [showDashboard, setShowDashboard] = useState(() =>
    isTenantDashboardPath(window.location.pathname) ||
    isLandlordDashboardPath(window.location.pathname) ||
    isAdminDashboardPath(window.location.pathname) ||
    isAdminSignInPath(window.location.pathname),
  );
  const [showAdminSignIn, setShowAdminSignIn] = useState(() =>
    isAdminSignInPath(window.location.pathname),
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("register");
  const [authAccountType, setAuthAccountType] = useState<
    "tenant" | "landlord"
  >("tenant");
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authSuccessMessage, setAuthSuccessMessage] = useState("");
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [pendingBooking, setPendingBooking] = useState<PropertyListing | null>(
    null,
  );
  const [bookingProperty, setBookingProperty] =
    useState<PropertyListing | null>(null);
  const [searchFilters, setSearchFilters] =
    useState<PropertySearchFilters | null>(null);
  const heroRef = useRef<HTMLElement>(null!);
  const listingsRef = useRef<HTMLElement>(null!);
  const reviewsRef = useRef<HTMLElement>(null!);
  const aboutRef = useRef<HTMLElement>(null!);
  const contactRef = useRef<HTMLElement>(null!);
  const landlordsRef = useRef<HTMLElement>(null!);

  useEffect(() => {
    getCurrentUser()
      .then((currentUser) => {
        setUser(currentUser);
        const isTenantRoute = isTenantDashboardPath(window.location.pathname);
        const isLandlordRoute = isLandlordDashboardPath(
          window.location.pathname,
        );
        const isAdminRoute = isAdminDashboardPath(window.location.pathname);
        if (!isTenantRoute && !isLandlordRoute && !isAdminRoute) {
          if (
            isAdminSignInPath(window.location.pathname) &&
            !currentUser
          ) {
            setShowAdminSignIn(true);
            return;
          }
          if (isAdminSignInPath(window.location.pathname) && currentUser) {
            // Already signed in: superusers go straight to the console.
            setShowAdminSignIn(false);
            if (dashboardFor(currentUser) === "admin") {
              window.history.replaceState(
                null,
                "",
                ADMIN_DASHBOARD_PATHS.overview,
              );
              setShowDashboard(true);
            }
            return;
          }
          if (currentUser && window.location.pathname === "/") {
            const dashboard = dashboardFor(currentUser);
            const dashboardPath =
              dashboard === "tenant"
                ? TENANT_DASHBOARD_PATHS.vacant
                : dashboard === "landlord"
                  ? LANDLORD_DASHBOARD_PATHS.overview
                  : dashboard === "admin"
                    ? ADMIN_DASHBOARD_PATHS.overview
                    : null;
            if (dashboardPath) {
              window.history.replaceState(null, "", dashboardPath);
              setShowDashboard(true);
            }
          }
          return;
        }
        if (
          currentUser &&
          ((isTenantRoute && dashboardFor(currentUser) === "tenant") ||
            (isLandlordRoute && dashboardFor(currentUser) === "landlord") ||
            (isAdminRoute && dashboardFor(currentUser) === "admin"))
        ) {
          setShowDashboard(true);
          return;
        }

        window.history.replaceState(null, "", "/");
        setShowDashboard(false);
        if (!currentUser) {
          setAuthMode("login");
          setAuthAccountType(isLandlordRoute ? "landlord" : "tenant");
          setAuthMessage(
            isAdminRoute
              ? "Sign in to open the administrator dashboard."
              : `Sign in to open your ${isLandlordRoute ? "landlord" : "tenant"} dashboard.`,
          );
          setIsAuthOpen(true);
        }
      })
      .catch((sessionError: unknown) => {
        setUser(null);
        const isTenantRoute = isTenantDashboardPath(window.location.pathname);
        const isLandlordRoute = isLandlordDashboardPath(
          window.location.pathname,
        );
        const isAdminRoute = isAdminDashboardPath(window.location.pathname);
        if (isAdminSignInPath(window.location.pathname)) return;
        if (!isTenantRoute && !isLandlordRoute && !isAdminRoute) return;
        window.history.replaceState(null, "", "/");
        setShowDashboard(false);
        setAuthMode("login");
        setAuthAccountType(isLandlordRoute ? "landlord" : "tenant");
        setAuthMessage(
          sessionError instanceof Error
            ? `Your session could not be restored. ${sessionError.message}`
            : "Your session could not be restored. Please sign in again.",
        );
        setIsAuthOpen(true);
      });

    getAuthConfig()
      .then((config) => setGoogleEnabled(config.googleEnabled))
      .catch(() => setGoogleEnabled(false));
  }, []);

  useEffect(() => {
    const syncDashboardRoute = () => {
      const isAdminSignInRoute = isAdminSignInPath(window.location.pathname);
      setShowAdminSignIn(isAdminSignInRoute && !user);
      if (isAdminSignInRoute) {
        if (user && dashboardFor(user) === "admin") {
          window.history.replaceState(null, "", ADMIN_DASHBOARD_PATHS.overview);
          setShowAdminSignIn(false);
          setShowDashboard(true);
        }
        return;
      }
      const isTenantRoute = isTenantDashboardPath(window.location.pathname);
      const isLandlordRoute = isLandlordDashboardPath(
        window.location.pathname,
      );
      const isAdminRoute = isAdminDashboardPath(window.location.pathname);
      if (
        user &&
        dashboardFor(user) === "landlord" &&
        window.location.pathname === "/"
      ) {
        window.history.replaceState(
          null,
          "",
          LANDLORD_DASHBOARD_PATHS.overview,
        );
        setShowDashboard(true);
        return;
      }
      if (
        (isTenantRoute && (!user || dashboardFor(user) !== "tenant")) ||
        (isLandlordRoute && (!user || dashboardFor(user) !== "landlord")) ||
        (isAdminRoute && (!user || dashboardFor(user) !== "admin"))
      ) {
        window.history.replaceState(null, "", "/");
        setShowDashboard(false);
        if (!user) {
          setAuthMode("login");
          setAuthAccountType(isLandlordRoute ? "landlord" : "tenant");
          setAuthMessage(
            isAdminRoute
              ? "Sign in to open the administrator dashboard."
              : `Sign in to open your ${isLandlordRoute ? "landlord" : "tenant"} dashboard.`,
          );
          setIsAuthOpen(true);
        }
        return;
      }
      setShowDashboard(isTenantRoute || isLandlordRoute || isAdminRoute);
    };
    window.addEventListener("popstate", syncDashboardRoute);
    return () => window.removeEventListener("popstate", syncDashboardRoute);
  }, [user]);

  useEffect(() => {
    if (!authSuccessMessage) return;
    const timeout = window.setTimeout(() => setAuthSuccessMessage(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [authSuccessMessage]);

  // Marketing route sync: browser back/forward between /, /about, /listings,
  // /reviews, /landlords, and /contact re-selects the visible section.
  useEffect(() => {
    const syncMarketingRoute = () => {
      const section = sectionForPath(window.location.pathname) ?? "home";
      setActiveSection(section);
      setPageSection(section);
      window.setTimeout(() => {
        document
          .getElementById(section)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    };
    window.addEventListener("popstate", syncMarketingRoute);
    return () => window.removeEventListener("popstate", syncMarketingRoute);
  }, []);

  // Marketing page rendering: when a navbar page route is active, show the
  // page's own content cluster (plus the shared hero on the home route).
  const isHomeRoute = (pageSection ?? "home") === "home";
  const aboutPage = pageSection === "about";
  const listingsPage = pageSection === "listings";
  const reviewsPage = pageSection === "reviews";
  const landlordsPage = pageSection === "landlords";
  const contactPage = pageSection === "contact";

  useEffect(() => {
    if (!user || !pendingBooking) return;
    setBookingProperty(pendingBooking);
    setPendingBooking(null);
    setIsAuthOpen(false);
    setAuthMessage("");
  }, [user, pendingBooking]);

  const scrollToSection = (id: string) => {
    setActiveSection(id);

    // Marketing navbar entries are real pages: update the address bar and
    // scroll to the section once it renders.
    const path = SECTION_PATHS[id];
    if (path !== undefined) {
      if (window.location.pathname !== path) {
        window.history.pushState(null, "", path);
      }
      setPageSection(id);
      window.setTimeout(() => {
        const el = document.getElementById(
          id === "home" ? "home" : id,
        );
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
      return;
    }

    const sectionMap: Record<string, React.RefObject<HTMLElement>> = {
      home: heroRef,
      listings: listingsRef,
      reviews: reviewsRef,
      landlords: landlordsRef,
      about: aboutRef,
      contact: contactRef,
    };

    sectionMap[id]?.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const openAuth = (mode: AuthMode, message = "") => {
    setAuthMode(mode);
    setAuthMessage(message);
    setIsAuthOpen(true);
    scrollToSection("home");
  };

  const requestBooking = (listing: PropertyListing) => {
    if (!user) {
      setPendingBooking(listing);
      openAuth(
        "register",
        "Create an account or sign in before requesting this booking.",
      );
      return;
    }
    setBookingProperty(listing);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      window.history.replaceState(null, "", "/");
      setUser(null);
      setBookingProperty(null);
      setPendingBooking(null);
      setIsAuthOpen(false);
      setShowDashboard(false);
    }
  };

  const handleUnauthorizedBooking = () => {
    if (bookingProperty) setPendingBooking(bookingProperty);
    setBookingProperty(null);
    openAuth(
      "login",
      "Your session expired. Sign in again to continue booking.",
    );
  };

  const handleAuthenticated = (authenticatedUser: AuthUser) => {
    setUser(authenticatedUser);
    setIsAuthOpen(false);
    setShowDashboard(true);
    if (dashboardFor(authenticatedUser) === "tenant") {
      window.history.pushState(null, "", TENANT_DASHBOARD_PATHS.vacant);
    } else if (dashboardFor(authenticatedUser) === "landlord") {
      window.history.pushState(null, "", LANDLORD_DASHBOARD_PATHS.overview);
    } else if (dashboardFor(authenticatedUser) === "admin") {
      window.history.pushState(null, "", ADMIN_DASHBOARD_PATHS.overview);
    }
    setAuthSuccessMessage("Sign-in successful. Welcome back!");
  };

  const handleAdminSignIn = (authenticatedUser: AuthUser) => {
    setUser(authenticatedUser);
    setShowAdminSignIn(false);
    setIsAuthOpen(false);
    setShowDashboard(true);
    window.history.replaceState(null, "", ADMIN_DASHBOARD_PATHS.overview);
    setAuthSuccessMessage("Signed in as platform administrator.");
  };

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", overflowX: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        body { background: ${LIGHT_BG}; }
        ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: rgba(27,40,87,0.25); border-radius: 3px; }
        .desktop-nav { display: flex !important; }
        .mobile-menu-btn { display: none !important; }
        .mobile-drawer { display: block; }
        @media (max-width: 860px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
          .split-grid { grid-template-columns: 1fr !important; }
          .showcase-grid { grid-template-columns: 1fr !important; }
          .footer-grid { grid-template-columns: 1fr 1fr !important; }
          .stats-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 540px) {
          .footer-grid { grid-template-columns: 1fr !important; }
          .stats-grid { grid-template-columns: 1fr !important; }
        }
        button:hover { opacity: 0.88; }
        a:hover { color: ${ORANGE} !important; }
      `}</style>
      {authSuccessMessage ? (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            zIndex: 1000,
            maxWidth: "calc(100vw - 40px)",
            borderRadius: 10,
            background: "#ECFDF5",
            border: "1px solid #A7F3D0",
            color: "#065F46",
            padding: "14px 18px",
            boxShadow: "0 8px 24px rgba(17,24,39,0.16)",
            fontSize: 14,
            fontWeight: 700,
          }}
        >
          {authSuccessMessage}
        </div>
      ) : null}
      <Navbar
        activeSection={activeSection}
        onNavigate={scrollToSection}
        user={user}
        onAuthOpen={(mode) => openAuth(mode)}
        onSignOut={() => void handleSignOut()}
        onManagerOpen={() => {
          setAuthAccountType("landlord");
          setAuthMode("landlord_login");
          setIsAuthOpen(true);
          setAuthMessage("");
        }}
      />
      {/* Page routing: each navbar entry renders its own page content.
          Shared chrome (hero + stats) stays on the home page only. */}
      {isHomeRoute ? (
        <Hero
          onSearch={(filters) => {
            setSearchFilters(filters);
            scrollToSection("listings");
          }}
          heroRef={heroRef}
        />
      ) : null}
      {isHomeRoute ? <Stats /> : null}
      {isHomeRoute || listingsPage ? (
        <Listings
          listingsRef={listingsRef}
          searchFilters={searchFilters}
          onRequestBooking={requestBooking}
        />
      ) : null}
      {isAuthOpen ? (
        <AuthModal
          mode={authMode}
          onModeChange={setAuthMode}
          onClose={() => setIsAuthOpen(false)}
          onAuthenticated={handleAuthenticated}
          onLandlordAuthenticated={() => {
            setIsAuthOpen(false);
            setShowDashboard(true);
          }}
          googleEnabled={googleEnabled}
          message={authMessage}
          accountType={authAccountType}
          onSwitchAccountType={(type) => {
            setAuthAccountType(type);
            setAuthMode(type === "landlord" ? "landlord_login" : "login");
          }}
          key={`${isAuthOpen}-${authMode}-${authAccountType}`}
        />
      ) : null}
      {bookingProperty && user ? (
        <BookingRequestModal
          listing={bookingProperty}
          user={user}
          onClose={() => setBookingProperty(null)}
          onUnauthorized={handleUnauthorizedBooking}
        />
      ) : null}
      {isHomeRoute || landlordsPage ? (
        <LandlordsDashboard
          landlordsRef={landlordsRef}
          onOpen={() => setShowDashboard(true)}
          onAuthOpen={() => {
            setAuthAccountType("landlord");
            setAuthMode("landlord_login");
            setIsAuthOpen(true);
            setAuthMessage("");
          }}
        />
      ) : null}
      {showAdminSignIn && !user ? (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 400,
            overflow: "auto",
          }}
        >
          <AdminSignIn onAuthenticated={handleAdminSignIn} />
        </div>
      ) : null}
      {showDashboard && user &&
        // Role-based routing: the signed-in account's role decides which
        // dashboard opens. Admins get the console, property staff get the
        // landlord dashboard (behind the access gate), tenants get theirs.
        (dashboardFor(user) === "admin" ? (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 300,
              overflow: "auto",
              background: "#F4F6FB",
            }}
          >
            <AdminDashboard user={user!} onSignOut={() => void handleSignOut()} />
          </div>
        ) : dashboardFor(user) === "tenant" ? (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 300,
              overflow: "auto",
              background: "#F4F6FB",
            }}
          >
            <TenantDashboard
              user={user!}
              onSignOut={() => void handleSignOut()}
            />
          </div>
        ) : (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 300,
              overflow: "auto",
              background: "#F4F6FB",
            }}
          >
            <LandlordAccessGate>
              <LandlordDashboard
                onSignOut={() => void handleSignOut()}
              />
            </LandlordAccessGate>
          </div>
        ))}
      {isHomeRoute ? <Features /> : null}
      {reviewsPage ? <Reviews reviewsRef={reviewsRef} /> : null}
      {isHomeRoute ? <SplitCTA /> : null}
      {aboutPage ? <About aboutRef={aboutRef} /> : null}
      {contactPage ? <Contact contactRef={contactRef} /> : null}
      {isHomeRoute ? <Showcase /> : null}
      <Footer />
    </div>
  );
}
