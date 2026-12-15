"use client";

/**
 * HelpMakeTravel — interactive demo section (marketing showcase)
 * Sample data only, no API calls. Deps: react, lucide-react, Tailwind CSS.
 */

import { useState, type ReactNode } from "react";

import {
  LayoutGrid, Hotel, IdCard, Bus, Compass, Ticket, Route, Users, CalendarCheck, Plane,
  CreditCard, Wallet, UserCog, CalendarDays, Store, Landmark, ArrowLeftRight, FileText,
  Receipt, ListChecks, BadgeDollarSign, Search, Bell, X, Check, Eye, Send,
  ArrowRight, MessageCircle, BellRing, Star, MapPin, Plus, Phone,
  PlaneLanding, PlaneTakeoff, TrendingUp, TrendingDown, Upload,
} from "lucide-react";

// Content inside the demo window is view-only: no clicks, typing or keyboard focus.
const makeInert = (el: HTMLDivElement | null) => el?.setAttribute("inert", "");

/* ───────── Config ───────── */
const SIGNUP_URL = "/sign-up";
const WHATSAPP_URL =
  "https://wa.me/975XXXXXXXX?text=" + encodeURIComponent("Hi! I tried the Help Make Travel demo and want to know more.");

/* ───────── Types ───────── */
type View =
  | "overview" | "hotels" | "drivers" | "vehicles" | "guides" | "services" | "itineraries"
  | "customers" | "bookings" | "trips" | "flights" | "payments" | "accounts" | "team" | "festivals"
  | "agency" | "pricing" | "rates" | "quotes" | "terms" | "checklist" | "billing";
type Status = "quote" | "deposit" | "confirmed" | "departed";
type Booking = { ref: string; customer: string; country: string; trip: string; departs: string; pax: number; value: number; cost: number; paid: number; status: Status; packageId: string; guide: string; driver: string; flight: string };

/* ───────── Sample data ───────── */
const STATUS: Record<Status, { label: string; cls: string }> = {
  quote: { label: "Quote sent", cls: "bg-slate-100 text-slate-600" },
  deposit: { label: "Awaiting deposit", cls: "bg-amber-50 text-amber-700" },
  confirmed: { label: "Confirmed", cls: "bg-teal-50 text-teal-700" },
  departed: { label: "On trip", cls: "bg-violet-50 text-violet-700" },
};

const PACKAGES = [
  { id: "p1", name: "Bhutan Cultural Tour", nights: "6N / 7D", price: 93000, days: [
    ["Arrive Paro → Thimphu", "Buddha Dordenma · Memorial Chorten", "Thimphu Heritage Hotel"],
    ["Thimphu sightseeing", "Tashichho Dzong · Folk Heritage Museum", "Thimphu Heritage Hotel"],
    ["Over Dochula to Punakha", "108 chortens · Chimi Lhakhang", "Punakha River Lodge"],
    ["Punakha valley", "Punakha Dzong · Suspension bridge", "Punakha River Lodge"],
    ["Back to Paro", "Rinpung Dzong · National Museum", "Paro Valley Resort"],
    ["Tiger's Nest hike", "Taktsang · Farmhouse dinner", "Paro Valley Resort"],
    ["Departure", "Airport drop", ""],
  ] },
  { id: "p2", name: "Bangkok Holiday", nights: "4N / 5D", price: 23000, days: [
    ["Fly Paro → Bangkok", "Airport transfer · Check-in", "Riverside Hotel"],
    ["City temples", "Grand Palace · Wat Arun", "Riverside Hotel"],
    ["Floating market", "Damnoen Saduak · Evening cruise", "Riverside Hotel"],
    ["Free day", "Shopping at Pratunam", "Riverside Hotel"],
    ["Fly home", "Airport transfer", ""],
  ] },
  { id: "p3", name: "Maldives Honeymoon", nights: "5N / 6D", price: 122500, days: [
    ["Arrive Malé", "Speedboat to resort", "Water villa"],
    ["Island day", "Snorkelling · Sunset dinner", "Water villa"],
    ["Spa & leisure", "Couples spa", "Water villa"],
    ["Excursion", "Sandbank picnic", "Water villa"],
    ["Free day", "Dolphin cruise (optional)", "Water villa"],
    ["Departure", "Transfer to Malé", ""],
  ] },
  { id: "p4", name: "Himalayan Trek", nights: "8N / 9D", price: 53000, days: [
    ["Arrive Paro", "Gear check · Acclimatise", "Paro Valley Resort"],
    ["Trek to Jele Dzong", "~10 km", "Camp"],
    ["Trek to Jangchulakha", "Rhododendron forest", "Camp"],
    ["Trek to Jimilang Tsho", "Lakeside camp", "Camp"],
    ["Trek to Simkotra Tsho", "High lakes", "Camp"],
    ["Descend to Thimphu", "Via Phajoding", "Thimphu Heritage Hotel"],
    ["Rest day", "Thimphu sightseeing", "Thimphu Heritage Hotel"],
    ["Back to Paro", "Drive", "Paro Valley Resort"],
    ["Departure", "Airport drop", ""],
  ] },
];

const INITIAL: Booking[] = [
  { ref: "HMT-2041", customer: "Emma Wilson", country: "Australia", trip: "Bhutan Cultural Tour", departs: "14 Dec", pax: 2, value: 186000, cost: 132000, paid: 186000, status: "departed", packageId: "p1", guide: "Karma Wangchuk", driver: "Ugyen Tenzin", flight: "KB 151" },
  { ref: "HMT-2042", customer: "Tashi Dorji", country: "Bhutan", trip: "Bangkok Holiday", departs: "18 Dec", pax: 4, value: 92000, cost: 71000, paid: 0, status: "deposit", packageId: "p2", guide: "—", driver: "—", flight: "KB 150" },
  { ref: "HMT-2043", customer: "Priya Sharma", country: "India", trip: "Maldives Honeymoon", departs: "22 Dec", pax: 2, value: 245000, cost: 188000, paid: 122500, status: "confirmed", packageId: "p3", guide: "—", driver: "—", flight: "KB 120" },
  { ref: "HMT-2044", customer: "Daniel Miller", country: "United States", trip: "Himalayan Trek", departs: "09 Jan", pax: 6, value: 320000, cost: 236000, paid: 0, status: "quote", packageId: "p4", guide: "Sonam Dorji", driver: "Jigme Namgyel", flight: "B3 701" },
  { ref: "HMT-2045", customer: "Sonam Choden", country: "Bhutan", trip: "Singapore Getaway", departs: "21 Jan", pax: 2, value: 118000, cost: 90000, paid: 59000, status: "confirmed", packageId: "p2", guide: "—", driver: "—", flight: "KB 540" },
  { ref: "HMT-2046", customer: "Kenji Sato", country: "Japan", trip: "Bhutan Cultural Tour", departs: "28 Jan", pax: 3, value: 279000, cost: 199000, paid: 0, status: "deposit", packageId: "p1", guide: "Pema Choden", driver: "Kinley Dorji", flight: "KB 151" },
];

const HOTELS = [
  { name: "Paro Valley Resort", town: "Paro", stars: 4, rate: 9500, rooms: 32, contract: "Valid till Dec 2027" },
  { name: "Thimphu Heritage Hotel", town: "Thimphu", stars: 4, rate: 8800, rooms: 45, contract: "Valid till Jun 2027" },
  { name: "Punakha River Lodge", town: "Punakha", stars: 3, rate: 6200, rooms: 20, contract: "Valid till Dec 2027" },
  { name: "Bumthang Pine Retreat", town: "Bumthang", stars: 3, rate: 5800, rooms: 18, contract: "Renewal due Jan 2027" },
  { name: "Gangtey Crane View", town: "Phobjikha", stars: 4, rate: 11200, rooms: 14, contract: "Valid till Mar 2027" },
  { name: "Haa Valley Homestay", town: "Haa", stars: 2, rate: 3500, rooms: 6, contract: "Seasonal" },
];
const DRIVERS = [
  { name: "Ugyen Tenzin", license: "Heavy · valid till 2028", phone: "+975 77 11 2233", trips: 48 },
  { name: "Kinley Dorji", license: "Light · valid till 2027", phone: "+975 77 22 3344", trips: 31 },
  { name: "Jigme Namgyel", license: "Heavy · valid till 2029", phone: "+975 77 33 4455", trips: 57 },
  { name: "Phurba Wangdi", license: "Light · renew Feb 2027", phone: "+975 77 44 5566", trips: 12 },
];
const VEHICLES = [
  { name: "Toyota Hiace", plate: "BP-1-A2345", seats: 12, status: "Available", service: "Next service: Mar 2027" },
  { name: "Hyundai Santa Fe", plate: "BP-1-B6789", seats: 5, status: "On trip", service: "Next service: Feb 2027" },
  { name: "Toyota Coaster", plate: "BP-2-C1122", seats: 22, status: "In service", service: "Back on 20 Dec" },
  { name: "Toyota Prado", plate: "BP-1-D3344", seats: 5, status: "Available", service: "Next service: Apr 2027" },
];
const GUIDES = [
  { name: "Karma Wangchuk", languages: "English, Hindi", type: "Cultural", license: "Valid till 2028", rating: 4.9 },
  { name: "Pema Choden", languages: "English, Japanese", type: "Cultural", license: "Valid till 2027", rating: 4.8 },
  { name: "Sonam Dorji", languages: "English, German", type: "Trekking", license: "Valid till 2028", rating: 4.9 },
  { name: "Tshering Yangzom", languages: "English, French", type: "Cultural", license: "Renew Feb 2027", rating: 4.7 },
];
const SERVICES = [
  { name: "Sustainable Development Fee", unit: "per guest / night", cost: 8500, sell: 8500 },
  { name: "Airport transfer (Paro)", unit: "per vehicle", cost: 1500, sell: 2500 },
  { name: "Hot stone bath", unit: "per guest", cost: 1200, sell: 2000 },
  { name: "River rafting, Punakha", unit: "per guest", cost: 2800, sell: 4200 },
  { name: "Cultural show & dinner", unit: "per group", cost: 6000, sell: 9500 },
  { name: "Archery experience", unit: "per group", cost: 2500, sell: 4000 },
];
const FLIGHTS = [
  { ref: "HMT-2041", guest: "Emma Wilson", flight: "KB 151", route: "Bangkok → Paro", date: "14 Dec · 09:40", dir: "in" as const },
  { ref: "HMT-2042", guest: "Tashi Dorji", flight: "KB 150", route: "Paro → Bangkok", date: "18 Dec · 10:30", dir: "out" as const },
  { ref: "HMT-2041", guest: "Emma Wilson", flight: "KB 152", route: "Paro → Bangkok", date: "20 Dec · 10:30", dir: "out" as const },
  { ref: "HMT-2043", guest: "Priya Sharma", flight: "KB 120", route: "Paro → Delhi", date: "22 Dec · 11:45", dir: "out" as const },
  { ref: "HMT-2044", guest: "Daniel Miller", flight: "B3 701", route: "Bangkok → Paro", date: "09 Jan · 10:05", dir: "in" as const },
  { ref: "HMT-2046", guest: "Kenji Sato", flight: "KB 151", route: "Bangkok → Paro", date: "28 Jan · 09:40", dir: "in" as const },
];
const FESTIVALS = [
  { name: "Punakha Drubchen & Tshechu", place: "Punakha Dzong", when: "Feb 2027", booked: 1 },
  { name: "Paro Tshechu", place: "Rinpung Dzong, Paro", when: "Mar–Apr 2027", booked: 3 },
  { name: "Ura Yakchoe", place: "Ura, Bumthang", when: "May 2027", booked: 0 },
  { name: "Haa Summer Festival", place: "Haa", when: "Jul 2027", booked: 0 },
  { name: "Thimphu Tshechu", place: "Tashichho Dzong", when: "Sep–Oct 2027", booked: 2 },
  { name: "Black-necked Crane Festival", place: "Gangtey, Phobjikha", when: "Nov 2027", booked: 0 },
];
const TEAM = [
  { name: "Sonam (you)", role: "Owner", email: "owner@drukpeaks.bt", access: "Everything" },
  { name: "Dechen Wangmo", role: "Sales", email: "dechen@drukpeaks.bt", access: "Customers, bookings, quotes" },
  { name: "Tashi Phuntsho", role: "Operations", email: "tashi@drukpeaks.bt", access: "Trips, guides, drivers, vehicles" },
  { name: "Ngawang Lhamo", role: "Accounts", email: "ngawang@drukpeaks.bt", access: "Payments, accounts" },
];
const EXPENSES = [
  { date: "12 Dec", party: "Paro Valley Resort", note: "HMT-2041 · 2 nights", amount: 38000 },
  { date: "11 Dec", party: "Tourism Council (SDF)", note: "HMT-2041 · 2 guests × 6 nights", amount: 102000 },
  { date: "10 Dec", party: "Karma Wangchuk", note: "Guide fee · HMT-2041", amount: 14000 },
  { date: "08 Dec", party: "Bhutan Oil Distributor", note: "Fuel · Santa Fe", amount: 6500 },
];
const DEFAULT_CHECKLIST = [
  { item: "Visa clearance received", done: true },
  { item: "Passport copies uploaded", done: true },
  { item: "SDF paid", done: true },
  { item: "Hotels confirmed", done: true },
  { item: "Guide & driver briefed", done: false },
  { item: "Flight tickets issued", done: false },
  { item: "Welcome kit & SIM card", done: false },
];

const nu = (n: number) => `Nu. ${Math.round(n).toLocaleString("en-IN")}`;

/* ───────── Navigation ───────── */
type NavItem = { id: View; label: string; icon: typeof LayoutGrid; hint: string };
const MAIN_NAV: NavItem[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid, hint: "Who is departing, who owes a balance and which quotes are waiting on you" },
  { id: "hotels", label: "Hotels", icon: Hotel, hint: "Your hotel partners with contracted rates and renewal dates" },
  { id: "drivers", label: "Drivers", icon: IdCard, hint: "Driver licences, contacts and availability" },
  { id: "vehicles", label: "Vehicles", icon: Bus, hint: "See which vehicles are free, on a trip or in service" },
  { id: "guides", label: "Guides", icon: Compass, hint: "Licences, languages and ratings in one place" },
  { id: "services", label: "Services", icon: Ticket, hint: "Every add-on with its cost, selling price and margin" },
  { id: "itineraries", label: "Itineraries", icon: Route, hint: "Reusable day-by-day itineraries with hotels and activities" },
  { id: "customers", label: "Customers", icon: Users, hint: "Every guest and where their booking stands" },
  { id: "bookings", label: "Bookings", icon: CalendarCheck, hint: "Every booking from quote to departure, with status and value" },
  { id: "trips", label: "Trips", icon: Plane, hint: "Follow a trip day by day, with its checklist" },
  { id: "flights", label: "Flights", icon: PlaneLanding, hint: "Every guest arrival and departure, in date order" },
  { id: "payments", label: "Payments", icon: CreditCard, hint: "Track deposits and balances, and send payment reminders" },
  { id: "accounts", label: "Accounts", icon: Wallet, hint: "Income, supplier costs and profit per booking" },
  { id: "team", label: "Team", icon: UserCog, hint: "Invite staff and control what each role can see" },
  { id: "festivals", label: "Festivals", icon: CalendarDays, hint: "Plan tshechu tours ahead of time" },
];
const SETTINGS_NAV: NavItem[] = [
  { id: "agency", label: "Agency", icon: Store, hint: "Your agency details, shown on every quote and invoice" },
  { id: "pricing", label: "Pricing", icon: Landmark, hint: "Set markups once and every price is worked out for you" },
  { id: "rates", label: "Exchange rates", icon: ArrowLeftRight, hint: "Show guests prices in their own currency" },
  { id: "quotes", label: "Quotes", icon: FileText, hint: "Choose what your guests see on a quote" },
  { id: "terms", label: "Payment terms", icon: Receipt, hint: "Set your deposit and cancellation rules" },
  { id: "checklist", label: "Trip checklist", icon: ListChecks, hint: "The checklist every new trip starts with" },
  { id: "billing", label: "Billing", icon: BadgeDollarSign, hint: "Your Help Make Travel plan" },
];
const ALL_NAV = [...MAIN_NAV, ...SETTINGS_NAV];

/* ───────── Small UI ───────── */
function Kpi({ label, value, tone, sub }: { label: string; value: ReactNode; tone?: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tabular-nums ${tone ?? "text-slate-900"}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}
function Panel({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        {right}
      </div>
      {children}
    </div>
  );
}
function DataTable({ head, rows, align }: { head: string[]; rows: ReactNode[][]; align?: ("l" | "r")[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead className="text-xs text-slate-500">
          <tr className="border-b border-slate-100">{head.map((h, i) => <th key={h} className={`px-4 py-2.5 font-medium ${align?.[i] === "r" ? "text-right" : ""}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0">
              {r.map((c, j) => <td key={j} className={`px-4 py-3 ${align?.[j] === "r" ? "text-right" : ""}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Pill({ s }: { s: Status }) {
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${STATUS[s].cls}`}>{STATUS[s].label}</span>;
}
function Chip({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "teal" | "amber" | "violet" }) {
  const c = { slate: "bg-slate-100 text-slate-600", teal: "bg-teal-50 text-teal-700", amber: "bg-amber-50 text-amber-700", violet: "bg-violet-50 text-violet-700" }[tone];
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${c}`}>{children}</span>;
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-xs font-medium text-slate-500">{label}<div className="mt-1">{children}</div></label>;
}
const inputCls = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";
function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`relative h-5 w-9 shrink-0 rounded-full transition ${on ? "bg-teal-600" : "bg-slate-300"}`} aria-pressed={on}>
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}
function TealButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800">{children}</button>;
}

/* ───────── Component ───────── */
export default function Demo() {
  const [view, setView] = useState<View>("overview");
  const [bookings, setBookings] = useState<Booking[]>(INITIAL);
  const [openRef, setOpenRef] = useState<string | null>(null);
  const [pkg, setPkg] = useState(PACKAGES[0].id);
  const [reminded, setReminded] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [town, setTown] = useState("All");
  const [driverOff, setDriverOff] = useState<string[]>(["Phurba Wangdi"]);
  const [tripChecks, setTripChecks] = useState<boolean[]>(DEFAULT_CHECKLIST.map((c) => c.done));
  const [markup, setMarkup] = useState(25);
  const [rates, setRates] = useState({ USD: 85.2, INR: 1, EUR: 92.4 });
  const [quoteOpts, setQuoteOpts] = useState({ logo: true, itinerary: true, hotels: true, perPerson: false, payButton: true });
  const [terms, setTerms] = useState({ deposit: 30, balanceDays: 30 });
  const [checklist, setChecklist] = useState(DEFAULT_CHECKLIST.map((c) => c.item));
  const [newItem, setNewItem] = useState("");
  const [plan, setPlan] = useState<"monthly" | "yearly">("yearly");

  const notify = (m: string) => { setToast(m); window.setTimeout(() => setToast(null), 2400); };
  const update = (ref: string, patch: Partial<Booking>) => setBookings((p) => p.map((b) => (b.ref === ref ? { ...b, ...patch } : b)));
  const go = (v: View) => { setView(v); setOpenRef(null); };
  const reset = () => {
    setBookings(INITIAL); setOpenRef(null); setReminded([]); setPkg(PACKAGES[0].id); setTown("All");
    setDriverOff(["Phurba Wangdi"]); setTripChecks(DEFAULT_CHECKLIST.map((c) => c.done)); setMarkup(25);
    setRates({ USD: 85.2, INR: 1, EUR: 92.4 }); setTerms({ deposit: 30, balanceDays: 30 });
    setChecklist(DEFAULT_CHECKLIST.map((c) => c.item)); setPlan("yearly"); setView("bookings"); notify("Demo reset");
  };

  const open = bookings.find((b) => b.ref === openRef) ?? null;
  const awaiting = bookings.filter((b) => b.status === "deposit");
  const quotes = bookings.filter((b) => b.status === "quote");
  const outstanding = bookings.filter((b) => b.status !== "quote").reduce((s, b) => s + (b.value - b.paid), 0);
  const received = bookings.reduce((s, b) => s + b.paid, 0);
  const current = ALL_NAV.find((n) => n.id === view)!;

  /* ───── Views ───── */
  const overview = () => (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Departures this week" value={bookings.filter((b) => b.status === "confirmed" || b.status === "departed").length} />
        <Kpi label="Awaiting deposit" value={awaiting.length} />
        <Kpi label="Quotes to follow up" value={quotes.length} />
        <Kpi label="Still to collect" value={nu(outstanding)} tone="text-amber-600" />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="Departing soon">
          {bookings.filter((b) => b.status === "confirmed" || b.status === "departed").map((b) => (
            <button key={b.ref} onClick={() => setOpenRef(b.ref)} className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm last:border-0 hover:bg-slate-50">
              <Plane size={15} className="text-teal-700" />
              <span className="flex-1"><span className="font-medium text-slate-900">{b.customer}</span><span className="block text-xs text-slate-500">{b.trip} · {b.departs}</span></span>
              <Pill s={b.status} />
            </button>
          ))}
        </Panel>
        <Panel title="Waiting on you">
          {[...quotes, ...awaiting].length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-500">All caught up</p>}
          {[...quotes, ...awaiting].map((b) => (
            <button key={b.ref} onClick={() => setOpenRef(b.ref)} className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm last:border-0 hover:bg-slate-50">
              {b.status === "quote" ? <Send size={15} className="text-slate-500" /> : <Wallet size={15} className="text-amber-600" />}
              <span className="flex-1"><span className="font-medium text-slate-900">{b.customer}</span><span className="block text-xs text-slate-500">{b.status === "quote" ? "Follow up on quote" : "Deposit not received"} · {b.ref}</span></span>
              <span className="text-xs font-medium tabular-nums text-slate-700">{nu(b.value)}</span>
            </button>
          ))}
        </Panel>
      </div>
    </>
  );

  const hotels = () => {
    const towns = ["All", ...Array.from(new Set(HOTELS.map((h) => h.town)))];
    const list = HOTELS.filter((h) => town === "All" || h.town === town);
    return (
      <>
        <div className="mb-3 flex flex-wrap gap-2">
          {towns.map((t) => (
            <button key={t} onClick={() => setTown(t)} className={`rounded-full border px-3 py-1 text-xs font-medium transition ${town === t ? "border-teal-700 bg-teal-700 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{t}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((h) => (
            <div key={h.name} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-teal-50 text-teal-700"><Hotel size={17} /></span>
                <span className="flex">{Array.from({ length: h.stars }).map((_, i) => <Star key={i} size={12} className="fill-amber-400 text-amber-400" />)}</span>
              </div>
              <p className="mt-3 font-semibold text-slate-900">{h.name}</p>
              <p className="text-xs text-slate-500"><MapPin size={11} className="mr-0.5 inline" />{h.town} · {h.rooms} rooms</p>
              <div className="mt-3 flex items-end justify-between border-t border-slate-100 pt-3">
                <span className="text-sm font-semibold tabular-nums text-slate-900">{nu(h.rate)}<span className="text-xs font-normal text-slate-500"> / night</span></span>
                <span className={`text-[11px] ${h.contract.startsWith("Renewal") ? "font-medium text-amber-600" : "text-slate-500"}`}>{h.contract}</span>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  const drivers = () => (
    <Panel title="Drivers" right={<span className="text-xs text-slate-500">{DRIVERS.length - driverOff.length} available</span>}>
      <DataTable head={["Name", "Licence", "Phone", "Trips done", "Available"]} rows={DRIVERS.map((d) => [
        <span key="n" className="font-semibold text-slate-900">{d.name}</span>,
        <span key="l" className={d.license.includes("renew") ? "text-amber-600" : "text-slate-600"}>{d.license}</span>,
        <span key="p" className="text-slate-600"><Phone size={12} className="mr-1 inline" />{d.phone}</span>,
        <span key="t" className="tabular-nums text-slate-600">{d.trips}</span>,
        <Toggle key="a" on={!driverOff.includes(d.name)} onClick={() => setDriverOff((o) => (o.includes(d.name) ? o.filter((x) => x !== d.name) : [...o, d.name]))} />,
      ])} />
    </Panel>
  );

  const vehicles = () => (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {VEHICLES.map((v) => (
        <div key={v.plate} className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-teal-50 text-teal-700"><Bus size={17} /></span>
          <p className="mt-3 font-semibold text-slate-900">{v.name}</p>
          <p className="text-xs text-slate-500">{v.plate} · {v.seats} seats</p>
          <div className="mt-3"><Chip tone={v.status === "Available" ? "teal" : v.status === "On trip" ? "violet" : "amber"}>{v.status}</Chip></div>
          <p className="mt-2 text-[11px] text-slate-500">{v.service}</p>
        </div>
      ))}
    </div>
  );

  const guides = () => (
    <Panel title="Licensed guides">
      <DataTable head={["Name", "Type", "Languages", "Licence", "Rating", "Next trip"]} rows={GUIDES.map((g) => [
        <span key="n" className="font-semibold text-slate-900">{g.name}</span>,
        <Chip key="t" tone={g.type === "Trekking" ? "violet" : "teal"}>{g.type}</Chip>,
        <span key="l" className="text-slate-600">{g.languages}</span>,
        <span key="c" className={g.license.startsWith("Renew") ? "font-medium text-amber-600" : "text-slate-600"}>{g.license}</span>,
        <span key="r" className="tabular-nums text-slate-700"><Star size={12} className="mr-1 inline fill-amber-400 text-amber-400" />{g.rating}</span>,
        <span key="x" className="text-slate-600">{bookings.find((b) => b.guide === g.name)?.ref ?? "—"}</span>,
      ])} />
    </Panel>
  );

  const services = () => (
    <Panel title="Services & add-ons" right={<TealButton onClick={() => notify("You can add your own services in the full app")}><Plus size={13} /> Add service</TealButton>}>
      <DataTable head={["Service", "Charged", "Cost", "Sell", "Margin"]} align={["l", "l", "r", "r", "r"]} rows={SERVICES.map((s) => {
        const m = s.sell - s.cost;
        return [
          <span key="n" className="font-semibold text-slate-900">{s.name}</span>,
          <span key="u" className="text-slate-500">{s.unit}</span>,
          <span key="c" className="tabular-nums text-slate-600">{nu(s.cost)}</span>,
          <span key="s" className="tabular-nums text-slate-900">{nu(s.sell)}</span>,
          m === 0 ? <span key="m" className="text-xs text-slate-400">Pass-through</span> : <span key="m" className="tabular-nums font-medium text-teal-700">{nu(m)} · {Math.round((m / s.sell) * 100)}%</span>,
        ];
      })} />
    </Panel>
  );

  const itineraries = () => {
    const p = PACKAGES.find((x) => x.id === pkg)!;
    return (
      <div className="grid gap-3 lg:grid-cols-[230px_1fr]">
        <div className="space-y-2">
          {PACKAGES.map((x) => (
            <button key={x.id} onClick={() => setPkg(x.id)} className={`w-full rounded-xl border p-3 text-left transition ${pkg === x.id ? "border-teal-600 bg-teal-50/60 ring-1 ring-teal-600" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
              <span className="block text-sm font-semibold text-slate-900">{x.name}</span>
              <span className="text-xs text-slate-500">{x.nights} · from {nu(x.price)} pp</span>
            </button>
          ))}
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="font-serif text-xl text-slate-900">{p.name}</p>
          <p className="text-xs text-slate-500">{p.nights} · {nu(p.price)} per person</p>
          <ol className="mt-4">
            {p.days.map(([title, acts, hotel], i) => (
              <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                {i < p.days.length - 1 && <span className="absolute left-[13px] top-7 h-full w-px bg-slate-200" />}
                <span className="z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal-700 text-[11px] font-semibold text-white">{i + 1}</span>
                <span className="text-sm">
                  <span className="block font-medium text-slate-900">{title}</span>
                  <span className="block text-xs text-slate-500">{acts}</span>
                  {hotel && <span className="mt-0.5 block text-xs text-teal-700"><Hotel size={11} className="mr-1 inline" />{hotel}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  };

  const customers = () => (
    <Panel title="Customers" right={<span className="text-xs text-slate-500">{bookings.length} guests</span>}>
      <div>
        {bookings.map((b) => (
          <button key={b.ref} onClick={() => setOpenRef(b.ref)} className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm last:border-0 hover:bg-slate-50">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal-50 text-xs font-semibold text-teal-700">{b.customer.split(" ").map((x) => x[0]).join("")}</span>
            <span className="flex-1"><span className="font-semibold text-slate-900">{b.customer}</span><span className="block text-xs text-slate-500">{b.country} · {b.pax} traveller{b.pax > 1 ? "s" : ""}</span></span>
            <span className="hidden text-xs text-slate-500 sm:block">{b.trip}</span>
            <Pill s={b.status} />
          </button>
        ))}
      </div>
    </Panel>
  );

  const bookingsView = () => (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Departures this week" value={bookings.filter((b) => b.status === "confirmed" || b.status === "departed").length} />
        <Kpi label="Awaiting deposit" value={awaiting.length} />
        <Kpi label="Quotes to follow up" value={quotes.length} />
        <Kpi label="Bookings this month" value={24} />
      </div>
      <div className="mt-3">
        <Panel title="Upcoming bookings" right={<span className="text-xs text-slate-500">December to January</span>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr className="border-b border-slate-100">
                  {["Ref", "Customer", "Trip", "Departs", "Travellers", "Status", "Value"].map((h, i) => <th key={h} className={`px-4 py-2.5 font-medium ${i === 6 ? "text-right" : ""}`}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.ref} onClick={() => setOpenRef(b.ref)} className={`cursor-pointer border-b border-slate-100 transition last:border-0 hover:bg-teal-50/40 ${openRef === b.ref ? "bg-teal-50/60" : ""}`}>
                    <td className="px-4 py-3 text-slate-500">{b.ref}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{b.customer}</td>
                    <td className="px-4 py-3 text-slate-700">{b.trip}</td>
                    <td className="px-4 py-3 text-slate-700">{b.departs}</td>
                    <td className="px-4 py-3 text-slate-700">{b.pax}</td>
                    <td className="px-4 py-3"><Pill s={b.status} /></td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{nu(b.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );

  const trips = () => {
    const live = bookings.find((b) => b.status === "departed") ?? bookings[0];
    const p = PACKAGES.find((x) => x.id === live.packageId)!;
    const today = 2;
    const done = tripChecks.filter(Boolean).length;
    return (
      <div className="grid gap-3 lg:grid-cols-[1fr_300px]">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <div>
              <Chip tone="violet">In Bhutan now</Chip>
              <p className="mt-2 font-serif text-xl text-slate-900">{live.customer} · {live.trip}</p>
              <p className="text-xs text-slate-500">{live.ref} · {live.pax} travellers · Guide {live.guide} · Driver {live.driver}</p>
            </div>
            <span className="text-right text-xs text-slate-500">Day<span className="block text-2xl font-semibold text-slate-900">{today + 1}<span className="text-sm text-slate-400">/{p.days.length}</span></span></span>
          </div>
          <div className="mt-4 flex gap-1">{p.days.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= today ? "bg-violet-500" : "bg-slate-200"}`} />)}</div>
          <ol className="mt-4 space-y-2">
            {p.days.map(([title, acts], i) => (
              <li key={i} className={`flex gap-3 rounded-lg px-3 py-2 text-sm ${i === today ? "bg-violet-50 ring-1 ring-violet-200" : ""}`}>
                <span className={`w-12 shrink-0 text-xs ${i < today ? "text-slate-400 line-through" : "text-slate-500"}`}>Day {i + 1}</span>
                <span className={i < today ? "text-slate-400" : "text-slate-800"}>{title}<span className="block text-xs text-slate-500">{acts}</span></span>
                {i === today && <span className="ml-auto self-center text-[11px] font-semibold text-violet-700">TODAY</span>}
              </li>
            ))}
          </ol>
        </div>
        <Panel title="Trip checklist" right={<span className="text-xs tabular-nums text-slate-500">{done}/{tripChecks.length}</span>}>
          {DEFAULT_CHECKLIST.map((c, i) => (
            <label key={c.item} className="flex cursor-pointer items-center gap-3 border-b border-slate-100 px-4 py-2.5 text-sm last:border-0 hover:bg-slate-50">
              <input type="checkbox" checked={tripChecks[i]} onChange={() => setTripChecks((t) => t.map((x, j) => (j === i ? !x : x)))} className="h-4 w-4 accent-teal-700" />
              <span className={tripChecks[i] ? "text-slate-400 line-through" : "text-slate-800"}>{c.item}</span>
            </label>
          ))}
        </Panel>
      </div>
    );
  };

  const flights = () => (
    <Panel title="Guest flights" right={<span className="text-xs text-slate-500">Next 60 days</span>}>
      {FLIGHTS.map((f, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-slate-100 px-4 py-3 text-sm last:border-0">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${f.dir === "in" ? "bg-teal-50 text-teal-700" : "bg-slate-100 text-slate-600"}`}>{f.dir === "in" ? <PlaneLanding size={16} /> : <PlaneTakeoff size={16} />}</span>
          <span className="flex-1"><span className="font-semibold text-slate-900">{f.guest}</span><span className="block text-xs text-slate-500">{f.ref} · {f.dir === "in" ? "Arrival — airport pickup needed" : "Departure — airport drop"}</span></span>
          <span className="hidden text-slate-600 sm:block">{f.route}</span>
          <span className="w-16 font-mono text-xs font-semibold text-slate-700">{f.flight}</span>
          <span className="w-28 text-right text-xs text-slate-600">{f.date}</span>
        </div>
      ))}
    </Panel>
  );

  const payments = () => (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi label="Received this month" value={nu(received)} tone="text-teal-700" />
        <Kpi label="Still to collect" value={nu(outstanding)} tone="text-amber-600" />
        <Kpi label="Paid online" value="68%" sub="Guests pay by card from the quote link" />
      </div>
      <div className="mt-3">
        <Panel title="Balances by booking">
          {bookings.map((b) => {
            const pct = Math.round((b.paid / b.value) * 100);
            const due = b.value - b.paid;
            const sent = reminded.includes(b.ref);
            return (
              <div key={b.ref} className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-4 py-3 text-sm last:border-0">
                <span className="w-40"><span className="block font-semibold text-slate-900">{b.customer}</span><span className="text-xs text-slate-500">{b.ref}</span></span>
                <span className="min-w-[140px] flex-1">
                  <span className="block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full bg-teal-600 transition-all duration-500" style={{ width: `${pct}%` }} /></span>
                  <span className="mt-1 block text-xs text-slate-500">{nu(b.paid)} of {nu(b.value)}</span>
                </span>
                {due === 0 ? (
                  <span className="w-36 text-right text-xs font-medium text-teal-700"><Check size={13} className="mr-1 inline" />Paid in full</span>
                ) : (
                  <button disabled={sent} onClick={() => { setReminded((r) => [...r, b.ref]); notify(`Reminder sent to ${b.customer}`); }}
                    className="w-36 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:border-teal-200 disabled:bg-teal-50 disabled:text-teal-700">
                    {sent ? "Reminder sent" : <><BellRing size={12} className="mr-1 inline" />Remind · {nu(due)}</>}
                  </button>
                )}
              </div>
            );
          })}
        </Panel>
      </div>
    </>
  );

  const accounts = () => {
    const confirmed = bookings.filter((b) => b.status !== "quote");
    const income = confirmed.reduce((s, b) => s + b.value, 0);
    const costs = confirmed.reduce((s, b) => s + b.cost, 0);
    return (
      <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Kpi label="Booked revenue" value={nu(income)} />
          <Kpi label="Supplier costs" value={nu(costs)} />
          <Kpi label="Gross profit" value={nu(income - costs)} tone="text-teal-700" sub={`${Math.round(((income - costs) / income) * 100)}% margin`} />
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <Panel title="Profit by booking">
            {confirmed.map((b) => (
              <div key={b.ref} className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-sm last:border-0">
                <span><span className="font-medium text-slate-900">{b.ref}</span> <span className="text-slate-500">· {b.customer}</span></span>
                <span className="tabular-nums font-medium text-teal-700"><TrendingUp size={12} className="mr-1 inline" />{nu(b.value - b.cost)}</span>
              </div>
            ))}
          </Panel>
          <Panel title="Recent expenses">
            {EXPENSES.map((e, i) => (
              <div key={i} className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-sm last:border-0">
                <span><span className="font-medium text-slate-900">{e.party}</span><span className="block text-xs text-slate-500">{e.date} · {e.note}</span></span>
                <span className="tabular-nums text-slate-700"><TrendingDown size={12} className="mr-1 inline text-rose-500" />{nu(e.amount)}</span>
              </div>
            ))}
          </Panel>
        </div>
      </>
    );
  };

  const team = () => (
    <Panel title="Team" right={<TealButton onClick={() => notify("Invite sent (demo)")}><Plus size={13} /> Invite member</TealButton>}>
      <DataTable head={["Name", "Role", "Email", "Can see"]} rows={TEAM.map((t) => [
        <span key="n" className="font-semibold text-slate-900">{t.name}</span>,
        <Chip key="r" tone={t.role === "Owner" ? "teal" : "slate"}>{t.role}</Chip>,
        <span key="e" className="text-slate-600">{t.email}</span>,
        <span key="a" className="text-xs text-slate-500">{t.access}</span>,
      ])} />
    </Panel>
  );

  const festivals = () => (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {FESTIVALS.map((f) => (
        <div key={f.name} className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">{f.when}</p>
          <p className="mt-1 font-serif text-lg leading-snug text-slate-900">{f.name}</p>
          <p className="text-xs text-slate-500">{f.place}</p>
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600">{f.booked ? `${f.booked} booking${f.booked > 1 ? "s" : ""} so far` : "No bookings yet"}</p>
        </div>
      ))}
      <p className="text-[11px] text-slate-400 sm:col-span-2 xl:col-span-3">Festival dates are indicative for the demo.</p>
    </div>
  );

  /* ── Settings ── */
  const agency = () => (
    <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-xl bg-slate-900 text-xl font-bold text-white">D</span>
        <button onClick={() => notify("Logo upload is in the full app")} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"><Upload size={13} /> Change logo</button>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Agency name"><input className={inputCls} defaultValue="Druk Peaks Travels" /></Field>
        <Field label="Tour operator licence no."><input className={inputCls} defaultValue="TO-2019-0421" /></Field>
        <Field label="Email"><input className={inputCls} defaultValue="hello@drukpeaks.bt" /></Field>
        <Field label="Phone / WhatsApp"><input className={inputCls} defaultValue="+975 17 00 1234" /></Field>
        <div className="sm:col-span-2"><Field label="Address"><input className={inputCls} defaultValue="Norzin Lam, Thimphu, Bhutan" /></Field></div>
      </div>
      <div className="mt-5"><TealButton onClick={() => notify("Saved (demo — nothing is stored)")}><Check size={13} /> Save changes</TealButton></div>
    </div>
  );

  const pricing = () => {
    const cost = 74400;
    const sell = cost * (1 + markup / 100);
    return (
      <div className="grid max-w-3xl gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-900">Default markup</p>
          <p className="text-xs text-slate-500">Added on top of hotel, transport and guide costs</p>
          <div className="mt-4 flex items-center gap-3">
            <input type="range" min={0} max={60} value={markup} onChange={(e) => setMarkup(Number(e.target.value))} className="flex-1 accent-teal-700" />
            <span className="w-12 text-right text-lg font-semibold tabular-nums text-slate-900">{markup}%</span>
          </div>
          <div className="mt-5 space-y-2 text-sm">
            {[["Hotels", "15%"], ["Transport", "20%"], ["Guides", "10%"], ["SDF", "0% (pass-through)"]].map(([k, v]) => (
              <div key={k} className="flex justify-between border-t border-slate-100 pt-2"><span className="text-slate-600">{k}</span><span className="text-slate-900">{v}</span></div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Live example</p>
          <p className="mt-1 text-sm text-slate-600">Bhutan Cultural Tour, per person</p>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-600">Your cost</span><span className="tabular-nums">{nu(cost)}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">Markup ({markup}%)</span><span className="tabular-nums text-teal-700">+ {nu(sell - cost)}</span></div>
            <div className="flex justify-between border-t border-teal-200 pt-2 font-semibold"><span>Guest pays</span><span className="tabular-nums text-lg">{nu(sell)}</span></div>
          </div>
        </div>
      </div>
    );
  };

  const ratesView = () => {
    const base = 93000;
    return (
      <div className="max-w-2xl">
        <Panel title="Exchange rates" right={<span className="text-xs text-slate-500">Sample rates · update anytime</span>}>
          {(Object.keys(rates) as (keyof typeof rates)[]).map((k) => (
            <div key={k} className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-4 py-3 text-sm last:border-0">
              <span className="w-24 font-semibold text-slate-900">1 {k} =</span>
              <span className="flex items-center gap-2"><span className="text-slate-500">Nu.</span><input type="number" step="0.1" value={rates[k]} onChange={(e) => setRates((r) => ({ ...r, [k]: Number(e.target.value) || 0 }))} className={`${inputCls} w-28`} /></span>
              <span className="ml-auto text-xs text-slate-500">Cultural Tour shows as <span className="font-semibold tabular-nums text-slate-900">{k} {rates[k] ? Math.round(base / rates[k]).toLocaleString("en-IN") : "—"}</span></span>
            </div>
          ))}
        </Panel>
      </div>
    );
  };

  const quotesView = () => {
    const opts: [keyof typeof quoteOpts, string][] = [["logo", "Show agency logo"], ["itinerary", "Day-by-day itinerary"], ["hotels", "Hotel names"], ["perPerson", "Show price per person"], ["payButton", "\"Pay deposit\" button"]];
    return (
      <div className="grid gap-3 lg:grid-cols-[260px_1fr]">
        <Panel title="Quote settings">
          {opts.map(([k, label]) => (
            <div key={k} className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-sm last:border-0">
              <span className="text-slate-700">{label}</span>
              <Toggle on={quoteOpts[k]} onClick={() => setQuoteOpts((o) => ({ ...o, [k]: !o[k] }))} />
            </div>
          ))}
        </Panel>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Preview · what your guest sees</p>
          <div className="mt-4 flex items-center justify-between">
            {quoteOpts.logo ? <span className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-sm font-bold text-white">D</span><span className="font-semibold">Druk Peaks Travels</span></span> : <span className="font-semibold">Druk Peaks Travels</span>}
            <span className="text-xs text-slate-500">Quote v1 · HMT-2044</span>
          </div>
          <p className="mt-5 font-serif text-2xl text-slate-900">Himalayan Trek for Daniel Miller</p>
          <p className="text-sm text-slate-500">6 travellers · 9 January · 8 nights</p>
          {quoteOpts.itinerary && (
            <ol className="mt-4 space-y-1 text-sm">
              {PACKAGES[3].days.slice(0, 4).map(([t, , h], i) => <li key={i} className="flex gap-3"><span className="w-12 text-xs text-slate-400">Day {i + 1}</span><span className="text-slate-700">{t}{quoteOpts.hotels && h && <span className="text-xs text-teal-700"> · {h}</span>}</span></li>)}
              <li className="pl-[60px] text-xs text-slate-400">+ 5 more days</li>
            </ol>
          )}
          <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-4">
            <span className="text-sm text-slate-500">{quoteOpts.perPerson ? "Per person" : "Total for 6 travellers"}</span>
            <span className="text-2xl font-semibold tabular-nums">{nu(quoteOpts.perPerson ? 53333 : 320000)}</span>
          </div>
          {quoteOpts.payButton && <button onClick={() => notify("Guests pay securely online from this link")} className="mt-4 w-full rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white">Pay {terms.deposit}% deposit · {nu(320000 * terms.deposit / 100)}</button>}
        </div>
      </div>
    );
  };

  const termsView = () => (
    <div className="grid max-w-3xl gap-3 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-semibold text-slate-900">Deposit</p>
        <div className="mt-3 flex items-center gap-3">
          <input type="range" min={10} max={100} step={5} value={terms.deposit} onChange={(e) => setTerms((t) => ({ ...t, deposit: Number(e.target.value) }))} className="flex-1 accent-teal-700" />
          <span className="w-12 text-right text-lg font-semibold tabular-nums">{terms.deposit}%</span>
        </div>
        <p className="mt-5 text-sm font-semibold text-slate-900">Balance due</p>
        <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">
          <input type="number" min={0} value={terms.balanceDays} onChange={(e) => setTerms((t) => ({ ...t, balanceDays: Number(e.target.value) || 0 }))} className={`${inputCls} w-20`} /> days before arrival
        </div>
        <p className="mt-5 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
          On a Nu. 320,000 trip the guest pays <b className="text-slate-900">{nu(320000 * terms.deposit / 100)}</b> to confirm and <b className="text-slate-900">{nu(320000 * (100 - terms.deposit) / 100)}</b> {terms.balanceDays} days before arrival.
        </p>
      </div>
      <Panel title="Cancellation policy">
        {[["60+ days before", "Full refund minus deposit"], ["30–59 days", "50% refund"], ["15–29 days", "25% refund"], ["Under 15 days", "No refund"]].map(([w, r]) => (
          <div key={w} className="flex justify-between border-b border-slate-100 px-4 py-3 text-sm last:border-0"><span className="text-slate-600">{w}</span><span className="font-medium text-slate-900">{r}</span></div>
        ))}
      </Panel>
    </div>
  );

  const checklistView = () => (
    <div className="max-w-xl">
      <Panel title="Default trip checklist" right={<span className="text-xs text-slate-500">Copied onto every new trip</span>}>
        {checklist.map((c, i) => (
          <div key={c + i} className="group flex items-center gap-3 border-b border-slate-100 px-4 py-2.5 text-sm last:border-0">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-500">{i + 1}</span>
            <span className="flex-1 text-slate-800">{c}</span>
            <button onClick={() => setChecklist((l) => l.filter((_, j) => j !== i))} className="text-slate-300 opacity-0 transition hover:text-rose-500 group-hover:opacity-100" aria-label="Remove"><X size={14} /></button>
          </div>
        ))}
        <form onSubmit={(e) => { e.preventDefault(); if (newItem.trim()) { setChecklist((l) => [...l, newItem.trim()]); setNewItem(""); } }} className="flex gap-2 border-t border-slate-100 p-3">
          <input value={newItem} onChange={(e) => setNewItem(e.target.value)} placeholder="Add an item, e.g. Route permit" className={inputCls} />
          <button type="submit" className="rounded-lg bg-teal-700 px-3 text-white hover:bg-teal-800" aria-label="Add"><Plus size={16} /></button>
        </form>
      </Panel>
    </div>
  );

  const billing = () => (
    <div className="max-w-3xl">
      <div className="mb-3 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
        <span className="text-amber-800"><b>Free trial</b> · 9 of 14 days left</span>
        <a href={SIGNUP_URL} className="text-xs font-semibold text-amber-800 underline underline-offset-2">Start your own trial</a>
      </div>
      <div className="mb-3 inline-flex rounded-full bg-slate-100 p-1 text-xs">
        {(["monthly", "yearly"] as const).map((p) => (
          <button key={p} onClick={() => setPlan(p)} className={`rounded-full px-4 py-1.5 font-medium capitalize ${plan === p ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>{p}</button>
        ))}
      </div>
      <div className="rounded-xl border border-teal-600 bg-white p-5 ring-1 ring-teal-600">
        <p className="text-sm font-semibold text-slate-900">Agency plan</p>
        <p className="mt-1 text-xs text-slate-500">Unlimited bookings, quotes, team members and online payments</p>
        <p className="mt-3 text-sm text-slate-600">{plan === "yearly" ? "Billed yearly — best value" : "Billed monthly — cancel anytime"}</p>
        <button onClick={() => window.open(WHATSAPP_URL, "_blank")} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"><MessageCircle size={15} /> Choose plan via WhatsApp</button>
      </div>
    </div>
  );

  const VIEWS: Record<View, () => ReactNode> = {
    overview, hotels, drivers, vehicles, guides, services, itineraries, customers, bookings: bookingsView,
    trips, flights, payments, accounts, team, festivals, agency, pricing, rates: ratesView, quotes: quotesView,
    terms: termsView, checklist: checklistView, billing,
  };

  const NavButton = ({ n }: { n: NavItem }) => {
    const Icon = n.icon;
    const active = n.id === view;
    return (
      <button onClick={() => go(n.id)} className={`mb-0.5 flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition ${active ? "bg-teal-50 font-medium text-teal-800" : "text-slate-600 hover:bg-slate-50"}`}>
        <Icon size={15} /> {n.label}
      </button>
    );
  };

  /* ───── Layout ───── */
  return (
    <section className="relative overflow-hidden bg-[#0f2233] px-4 py-12 text-white md:px-8 md:py-20">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[1000px] -translate-x-1/2 rounded-full bg-teal-500/10 blur-3xl" />

      <div className="relative mx-auto max-w-6xl">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-teal-200">
              Demo preview · sample data
            </span>
            <h2 className="mt-4 font-serif text-3xl leading-tight md:text-5xl">A dashboard that reads like your day.</h2>
            <p className="mt-4 text-base text-slate-300 md:text-lg">This is a quick preview of Help Make Travel. Here&apos;s how to look around:</p>
            <ol className="mt-4 space-y-3 text-sm text-slate-300 md:text-base">
              <li className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teal-400/20 text-xs font-semibold text-teal-200">1</span>
                <span>
                  <span className="md:hidden"><b className="text-white">Tap a feature</b> in the row at the top of the demo window. Swipe the row sideways to see all {ALL_NAV.length} features.</span>
                  <span className="hidden md:inline"><b className="text-white">Pick a feature</b> from the sidebar on the left of the demo window. There are {ALL_NAV.length} of them, including Settings.</span>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teal-400/20 text-xs font-semibold text-teal-200">2</span>
                <span><b className="text-white">Scroll inside the window</b> to see the whole screen. It&apos;s a preview with sample data, so nothing inside it can be clicked.</span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teal-400/20 text-xs font-semibold text-teal-200">3</span>
                <span><b className="text-white">Want to try it for real?</b> <a href={SIGNUP_URL} className="font-medium text-teal-300 underline underline-offset-4 hover:text-teal-200">Start a free 14-day trial</a> with your own agency — no payment needed.</span>
              </li>
            </ol>
          </div>
        </div>

        <p className="mt-10 hidden items-center gap-2 text-sm text-teal-200 md:flex">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-300 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-teal-300" /></span>
          <Eye size={15} /> {current.hint}
          <span className="ml-auto hidden text-xs text-slate-400 md:inline">Preview only · pick any of the {ALL_NAV.length} features from the sidebar</span>
        </p>

        {/* App window */}
        <div className="relative mt-8 overflow-hidden rounded-2xl md:mt-3 md:rounded-3xl bg-white text-slate-800 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
          <div className="flex items-center gap-4 border-b border-slate-200 px-4 py-3 md:px-5">
            <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="h-3 w-3 rounded-full bg-slate-200" />)}</span>
            <span className="relative hidden w-80 sm:block">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <span className="block rounded-lg bg-slate-100 py-2 pl-9 text-xs text-slate-500">Search customers, bookings, documents</span>
            </span>
            <span className="ml-auto rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700">Demo</span>
            <Bell size={17} className="text-slate-500" />
            <span className="grid h-8 w-8 place-items-center rounded-full bg-amber-400 text-xs font-bold text-slate-900">S</span>
          </div>

          {/* Demo notice */}
          <div className="flex flex-col items-start gap-3 border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900 sm:flex-row sm:items-center">
            <p className="flex-1">
              <b>This is a demo with sample data.</b> To try every feature with your own agency, hotels and guests, start a free trial.
            </p>
            <a href={SIGNUP_URL} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800">
              Start 14-day free trial <ArrowRight size={13} />
            </a>
          </div>

          {/* Mobile feature picker */}
          <div className="border-b border-slate-200 bg-white md:hidden">
            <p className="flex items-center justify-between px-4 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Choose a feature <span className="flex items-center gap-1 normal-case tracking-normal text-slate-400">swipe <ArrowRight size={12} /></span>
            </p>
            <div className="flex gap-2 overflow-x-auto px-4 pb-3 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {ALL_NAV.map((n) => {
                const Icon = n.icon;
                const active = n.id === view;
                return (
                  <button key={n.id} onClick={() => go(n.id)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${active ? "border-teal-700 bg-teal-700 text-white" : "border-slate-200 bg-white text-slate-700"}`}>
                    <Icon size={13} /> {n.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex h-[520px] md:h-[600px]">
            <aside className="hidden w-52 shrink-0 overflow-y-auto border-r border-slate-200 p-3 md:block">
              {MAIN_NAV.map((n) => <NavButton key={n.id} n={n} />)}
              <p className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Settings</p>
              {SETTINGS_NAV.map((n) => <NavButton key={n.id} n={n} />)}
            </aside>

            <div className="relative flex-1 overflow-y-auto bg-slate-50/60 p-4 md:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-lg font-semibold text-slate-900">{current.label}</p>
                <span className="shrink-0 rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">Preview · sample data</span>
              </div>
              <p className="-mt-1 mb-3 text-xs text-slate-500 md:hidden">{current.hint}</p>
              <div key={view} ref={makeInert} aria-label={`${current.label} preview`} className="pointer-events-none select-none animate-[fadeIn_.25s_ease-out]">{VIEWS[view]()}</div>

              {open && (
                <div className="absolute inset-0 z-10 flex justify-end bg-slate-900/10" onClick={() => setOpenRef(null)}>
                  <div onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-sm overflow-y-auto border-l border-slate-200 bg-white p-5 shadow-xl">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-semibold text-teal-700">{open.ref}</p>
                        <p className="mt-0.5 font-serif text-2xl text-slate-900">{open.customer}</p>
                        <p className="text-sm text-slate-500">{open.trip} · {open.pax} travellers · departs {open.departs}</p>
                      </div>
                      <button onClick={() => setOpenRef(null)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Close"><X size={17} /></button>
                    </div>

                    <div className="mt-5 flex gap-1">
                      {(["quote", "deposit", "confirmed", "departed"] as Status[]).map((s, i, arr) => (
                        <span key={s} className="flex-1">
                          <span className={`block h-1.5 rounded-full ${i <= arr.indexOf(open.status) ? "bg-teal-600" : "bg-slate-200"}`} />
                          <span className={`mt-1 block text-[10px] ${s === open.status ? "font-semibold text-teal-800" : "text-slate-400"}`}>{STATUS[s].label}</span>
                        </span>
                      ))}
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Value</p><p className="font-semibold tabular-nums">{nu(open.value)}</p></div>
                      <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Paid</p><p className="font-semibold tabular-nums text-teal-700">{nu(open.paid)}</p></div>
                      <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Guide</p><p className="truncate text-sm font-medium">{open.guide}</p></div>
                      <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Flight</p><p className="text-sm font-medium">{open.flight}</p></div>
                    </div>

                    <div className="mt-5 space-y-2">
                      {open.status === "quote" && (
                        <button onClick={() => { update(open.ref, { status: "deposit" }); notify(`${open.customer} accepted the quote`); }} className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800"><Check size={15} /> Mark quote accepted</button>
                      )}
                      {open.status === "deposit" && (
                        <button onClick={() => { update(open.ref, { status: "confirmed", paid: Math.round(open.value * terms.deposit / 100) }); notify(`${terms.deposit}% deposit received from ${open.customer}`); }} className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800"><Wallet size={15} /> Record {terms.deposit}% deposit</button>
                      )}
                      {open.status === "confirmed" && open.paid < open.value && (
                        <button onClick={() => { update(open.ref, { paid: open.value }); notify(`Balance received — ${open.ref} fully paid`); }} className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800"><Wallet size={15} /> Record balance payment</button>
                      )}
                      <button onClick={() => { setPkg(open.packageId); go("itineraries"); }} className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><Route size={15} /> View itinerary</button>
                      <button onClick={() => go("quotes")} className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><FileText size={15} /> Preview quote</button>
                    </div>
                  </div>
                </div>
              )}

              {toast && (
                <div className="pointer-events-none sticky bottom-2 z-20 mx-auto mt-4 w-fit whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg">
                  <Check size={14} className="mr-1.5 inline text-teal-300" />{toast}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="flex items-center gap-3 text-sm text-slate-400">
            All names and figures are sample data. Your agency&apos;s setup may look different.
          </p>
          <div className="flex gap-3">
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10"><MessageCircle size={15} /> Talk to us</a>
            <a href={SIGNUP_URL} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-teal-50">Start 14-day free trial <ArrowRight size={15} /></a>
          </div>
        </div>
      </div>

      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}`}</style>
    </section>
  );
}
