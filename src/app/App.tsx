import { useState, useRef, useId, useEffect } from "react";
import { motion, useInView } from "motion/react";
import {
  LayoutDashboard, Calendar, Users, Settings, LogOut, Activity,
  MapPin, X, Shield, Zap, Clock, Trophy, TrendingUp, Plus, Edit2,
  Trash2, BarChart3, UserPlus, CheckCircle, ArrowRight, RefreshCw,
  Ban, ChevronLeft, Layers, List, AlertCircle, User, Camera, Lock,
  Bell, Eye, EyeOff, Save,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = "player" | "admin" | "superadmin";
type SlotStatus = null | "mine" | "other";

// ─── Mock data ────────────────────────────────────────────────────────────────

// Courts keyed by locationId so each location's admin only sees their own courts
const COURTS_BY_LOCATION: Record<number, { id: number; name: string; status: "open" | "in_use" | "maintenance"; players: string[]; gamesPlayed: number; matchStart: string | null }[]> = {
  1: [ // Downtown
    { id: 101, name: "Court 1", status: "in_use",    players: ["Alex C.", "Sam K."],                          gamesPlayed: 3, matchStart: "6:42 PM" },
    { id: 102, name: "Court 2", status: "open",       players: [],                                             gamesPlayed: 0, matchStart: null },
    { id: 103, name: "Court 3", status: "in_use",    players: ["Mei L.", "Jordan R.", "Chris T.", "Pat W."],  gamesPlayed: 5, matchStart: "6:38 PM" },
    { id: 104, name: "Court 4", status: "maintenance",players: [],                                             gamesPlayed: 0, matchStart: null },
  ],
  2: [ // Westside
    { id: 201, name: "Court A", status: "open",       players: [],                                             gamesPlayed: 1, matchStart: null },
    { id: 202, name: "Court B", status: "in_use",    players: ["Dana W.", "River M."],                        gamesPlayed: 4, matchStart: "6:55 PM" },
    { id: 203, name: "Court C", status: "open",       players: [],                                             gamesPlayed: 2, matchStart: null },
  ],
  3: [ // Eastpark
    { id: 301, name: "Court 1", status: "in_use",    players: ["Priya S.", "Tom H."],                         gamesPlayed: 6, matchStart: "6:30 PM" },
    { id: 302, name: "Court 2", status: "open",       players: [],                                             gamesPlayed: 0, matchStart: null },
    { id: 303, name: "Court 3", status: "maintenance",players: [],                                             gamesPlayed: 0, matchStart: null },
    { id: 304, name: "Court 4", status: "open",       players: [],                                             gamesPlayed: 3, matchStart: null },
    { id: 305, name: "Court 5", status: "in_use",    players: ["Yuki T.", "Devon K.", "Aisha M.", "Chen W."], gamesPlayed: 2, matchStart: "7:01 PM" },
  ],
};

// Default courts for non-admin (player) queue view — Downtown
const COURTS_DATA = COURTS_BY_LOCATION[1];

const QUEUE_DATA = [
  { id: 1, name: "Marcus L.", skill: "Advanced", gamesPlayed: 2, waitTime: "~4 min", position: 1 },
  { id: 2, name: "Yuki T.", skill: "Intermediate", gamesPlayed: 1, waitTime: "~4 min", position: 2 },
  { id: 3, name: "Priya S.", skill: "Advanced", gamesPlayed: 3, waitTime: "~12 min", position: 3 },
  { id: 4, name: "Devon K.", skill: "Beginner", gamesPlayed: 0, waitTime: "~12 min", position: 4 },
  { id: 5, name: "Aisha M.", skill: "Intermediate", gamesPlayed: 2, waitTime: "~20 min", position: 5 },
  { id: 6, name: "Tom H.", skill: "Advanced", gamesPlayed: 4, waitTime: "~20 min", position: 6 },
  { id: 7, name: "Lena V.", skill: "Beginner", gamesPlayed: 1, waitTime: "~28 min", position: 7 },
];

const TIME_SLOTS = [
  "7:00 AM","8:00 AM","9:00 AM","10:00 AM","11:00 AM",
  "12:00 PM","1:00 PM","2:00 PM","3:00 PM","4:00 PM",
  "5:00 PM","6:00 PM","7:00 PM","8:00 PM","9:00 PM",
];

const BOOKINGS_GRID: Record<string, Record<number, SlotStatus>> = {
  "7:00 AM":  { 1: null, 2: null, 3: null, 4: null },
  "8:00 AM":  { 1: "mine", 2: null, 3: "other", 4: null },
  "9:00 AM":  { 1: "mine", 2: "other", 3: "other", 4: null },
  "10:00 AM": { 1: null, 2: "other", 3: null, 4: "other" },
  "11:00 AM": { 1: "other", 2: null, 3: null, 4: "other" },
  "12:00 PM": { 1: "other", 2: "other", 3: null, 4: null },
  "1:00 PM":  { 1: null, 2: "other", 3: "other", 4: null },
  "2:00 PM":  { 1: null, 2: null, 3: "other", 4: "other" },
  "3:00 PM":  { 1: "other", 2: null, 3: null, 4: null },
  "4:00 PM":  { 1: null, 2: "other", 3: "other", 4: null },
  "5:00 PM":  { 1: null, 2: null, 3: "other", 4: "other" },
  "6:00 PM":  { 1: "other", 2: null, 3: null, 4: null },
  "7:00 PM":  { 1: "mine", 2: "other", 3: null, 4: null },
  "8:00 PM":  { 1: null, 2: null, 3: "other", 4: null },
  "9:00 PM":  { 1: null, 2: null, 3: null, 4: null },
};

const ADMIN_SCHEDULE: Record<string, Record<number, string | null>> = {
  "8:00 AM":  { 1: "Marcus L.", 2: null, 3: "Priya S.", 4: null },
  "9:00 AM":  { 1: "Marcus L.", 2: "Devon K.", 3: "Priya S.", 4: null },
  "10:00 AM": { 1: null, 2: "Devon K.", 3: null, 4: "Yuki T." },
  "11:00 AM": { 1: "Tom H.", 2: null, 3: null, 4: "Yuki T." },
  "12:00 PM": { 1: "Aisha M.", 2: "Chen W.", 3: null, 4: null },
  "1:00 PM":  { 1: null, 2: "Chen W.", 3: "Lena V.", 4: null },
  "2:00 PM":  { 1: null, 2: null, 3: "Lena V.", 4: "Tom H." },
  "5:00 PM":  { 1: null, 2: null, 3: "Priya S.", 4: "Devon K." },
  "6:00 PM":  { 1: "Yuki T.", 2: null, 3: null, 4: null },
  "7:00 PM":  { 1: "Marcus L.", 2: "Aisha M.", 3: null, 4: null },
};

const MEMBERS_DATA = [
  { id: 1, name: "Marcus L.", email: "marcus@example.com", skill: "Advanced", joined: "Jan 12, 2024", status: "active", games: 142 },
  { id: 2, name: "Yuki T.", email: "yuki@example.com", skill: "Intermediate", joined: "Mar 5, 2024", status: "active", games: 87 },
  { id: 3, name: "Priya S.", email: "priya@example.com", skill: "Advanced", joined: "Nov 20, 2023", status: "active", games: 201 },
  { id: 4, name: "Devon K.", email: "devon@example.com", skill: "Beginner", joined: "Jun 1, 2024", status: "active", games: 23 },
  { id: 5, name: "Aisha M.", email: "aisha@example.com", skill: "Intermediate", joined: "Feb 14, 2024", status: "suspended", games: 65 },
  { id: 6, name: "Tom H.", email: "tom@example.com", skill: "Advanced", joined: "Oct 8, 2023", status: "active", games: 178 },
  { id: 7, name: "Lena V.", email: "lena@example.com", skill: "Beginner", joined: "May 30, 2024", status: "active", games: 19 },
  { id: 8, name: "Chen W.", email: "chen@example.com", skill: "Intermediate", joined: "Dec 15, 2023", status: "active", games: 94 },
];

const WEEKLY_CHART = [
  { day: "Mon", bookings: 18, games: 42 },
  { day: "Tue", bookings: 24, games: 58 },
  { day: "Wed", bookings: 21, games: 49 },
  { day: "Thu", bookings: 31, games: 74 },
  { day: "Fri", bookings: 38, games: 89 },
  { day: "Sat", bookings: 45, games: 102 },
  { day: "Sun", bookings: 29, games: 67 },
];

const COURT_UTIL = [
  { court: "Court 1", pct: 82 },
  { court: "Court 2", pct: 71 },
  { court: "Court 3", pct: 91 },
  { court: "Court 4", pct: 0 },
];

const LOCATIONS_DATA = [
  { id: 1, name: "Shuttlers — Downtown", courts: 6, members: 312, active: 47, status: "open" },
  { id: 2, name: "Shuttlers — Westside", courts: 4, members: 198, active: 31, status: "open" },
  { id: 3, name: "Shuttlers — Eastpark", courts: 8, members: 445, active: 62, status: "open" },
  { id: 4, name: "Shuttlers — North Hub", courts: 4, members: 127, active: 12, status: "closed" },
];

const LOCATION_CHART = [
  { month: "Jan", downtown: 1200, westside: 800, eastpark: 1500, north: 400 },
  { month: "Feb", downtown: 1350, westside: 850, eastpark: 1620, north: 420 },
  { month: "Mar", downtown: 1280, westside: 920, eastpark: 1740, north: 380 },
  { month: "Apr", downtown: 1480, westside: 960, eastpark: 1890, north: 410 },
  { month: "May", downtown: 1600, westside: 1020, eastpark: 2010, north: 450 },
  { month: "Jun", downtown: 1720, westside: 1080, eastpark: 2150, north: 390 },
  { month: "Jul", downtown: 1840, westside: 1140, eastpark: 2280, north: 0 },
];

const ADMINS_DATA = [
  { id: 1, name: "Diana Park",    email: "diana@shuttlehouse.com",  locationIds: [1, 2], locations: ["Downtown", "Westside"], status: "active" },
  { id: 2, name: "Kevin Osei",    email: "kevin@shuttlehouse.com",  locationIds: [3],    locations: ["Eastpark"],              status: "active" },
  { id: 3, name: "Sophie Turner", email: "sophie@shuttlehouse.com", locationIds: [1],    locations: ["Downtown"],              status: "active" },
  { id: 4, name: "Raj Patel",     email: "raj@shuttlehouse.com",    locationIds: [],     locations: ["North Hub"],             status: "inactive" },
];

// Demo admin profiles for the login switcher
const DEMO_ADMINS = [
  { id: 1, label: "Diana Park",    sub: "Downtown + Westside", primaryLocationId: 1 },
  { id: 2, label: "Kevin Osei",    sub: "Eastpark",            primaryLocationId: 3 },
  { id: 3, label: "Sophie Turner", sub: "Downtown only",       primaryLocationId: 1 },
];

const MY_BOOKINGS = [
  { id: 1, court: "Court 1", date: "Today, Jul 15", time: "8:00 AM – 9:00 AM", status: "confirmed" },
  { id: 2, court: "Court 1", date: "Today, Jul 15", time: "7:00 PM – 8:00 PM", status: "confirmed" },
  { id: 3, court: "Court 3", date: "Wed, Jul 17", time: "6:00 PM – 7:00 PM", status: "confirmed" },
  { id: 4, court: "Court 2", date: "Sat, Jul 19", time: "10:00 AM – 11:00 AM", status: "confirmed" },
];

// ─── UI Primitives ────────────────────────────────────────────────────────────

type BadgeVariant = "open" | "in_use" | "booked" | "maintenance" | "advanced" |
  "intermediate" | "beginner" | "active" | "suspended" | "success" | "warning" | "default";

function Badge({ children, variant = "default" }: { children: React.ReactNode; variant?: BadgeVariant }) {
  const s: Record<BadgeVariant, string> = {
    default:      "bg-slate-100 text-slate-600",
    open:         "bg-teal-50 text-teal-700 border border-teal-200",
    in_use:       "bg-amber-50 text-amber-700 border border-amber-200",
    booked:       "bg-slate-100 text-slate-500",
    maintenance:  "bg-red-50 text-red-600 border border-red-200",
    advanced:     "bg-indigo-50 text-indigo-700",
    intermediate: "bg-teal-50 text-teal-700",
    beginner:     "bg-slate-100 text-slate-600",
    active:       "bg-teal-50 text-teal-700",
    suspended:    "bg-red-50 text-red-600",
    success:      "bg-teal-50 text-teal-700",
    warning:      "bg-amber-50 text-amber-700",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${s[variant]}`}>
      {children}
    </span>
  );
}

type BtnVariant = "primary" | "secondary" | "accent" | "ghost" | "destructive" | "outline";
type BtnSize = "sm" | "md" | "lg";

function Btn({
  children, variant = "primary", size = "md",
  onClick, className = "", disabled = false,
}: {
  children: React.ReactNode; variant?: BtnVariant; size?: BtnSize;
  onClick?: () => void; className?: string; disabled?: boolean;
}) {
  const base = "inline-flex items-center gap-2 font-semibold rounded-lg transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes: Record<BtnSize, string> = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm", lg: "px-6 py-3 text-base" };
  const variants: Record<BtnVariant, string> = {
    primary:     "bg-teal-600 hover:bg-teal-700 text-white shadow-sm",
    secondary:   "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm",
    accent:      "bg-amber-400 hover:bg-amber-500 text-white shadow-sm",
    ghost:       "text-slate-600 hover:bg-slate-100",
    destructive: "bg-red-500 hover:bg-red-600 text-white",
    outline:     "border border-teal-600 text-teal-600 hover:bg-teal-50",
  };
  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

function Field({
  label, type = "text", placeholder, value, onChange, className = "",
}: { label?: string; type?: string; placeholder?: string; value?: string; onChange?: (v: string) => void; className?: string }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && <label className="text-sm font-semibold text-slate-700">{label}</label>}
      <input
        type={type} placeholder={placeholder} value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
      />
    </div>
  );
}

function SkillSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-slate-700">Skill Level</label>
      <select
        value={value} onChange={(e) => onChange(e.target.value)}
        className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
      >
        <option value="beginner">Beginner — just starting out</option>
        <option value="intermediate">Intermediate — play regularly</option>
        <option value="advanced">Advanced — competitive play</option>
      </select>
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon, accent = false }: {
  label: string; value: string | number; sub?: string;
  icon?: React.ElementType; accent?: boolean;
}) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
          <p className={`text-3xl font-bold mt-1.5 font-mono tracking-tight ${accent ? "text-amber-500" : "text-slate-900"}`}>
            {value}
          </p>
          {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${accent ? "bg-amber-50" : "bg-teal-50"}`}>
            <Icon className={`w-5 h-5 ${accent ? "text-amber-500" : "text-teal-600"}`} />
          </div>
        )}
      </div>
    </div>
  );
}

function CourtSVG({ players }: { players: string[] }) {
  const positions = [
    [24, 18], [56, 34], [56, 18], [24, 34],
  ];
  return (
    <svg width={80} height={52} viewBox="0 0 80 52" className="flex-shrink-0">
      <rect x={4} y={4} width={72} height={44} rx={1.5} fill="#f0fdfa" stroke="#0d9488" strokeWidth={1.5} />
      <line x1={40} y1={4} x2={40} y2={48} stroke="#0d9488" strokeWidth={1.5} strokeDasharray="3 2" />
      <line x1={18} y1={4} x2={18} y2={48} stroke="#0d9488" strokeWidth={0.6} opacity={0.35} />
      <line x1={62} y1={4} x2={62} y2={48} stroke="#0d9488" strokeWidth={0.6} opacity={0.35} />
      <line x1={4} y1={26} x2={76} y2={26} stroke="#0d9488" strokeWidth={0.6} opacity={0.35} />
      {players.map((_, i) => i < 4 && (
        <circle key={i} cx={positions[i][0]} cy={positions[i][1]} r={4}
          fill={i < 2 ? "#0d9488" : "#f59e0b"} opacity={0.9} />
      ))}
    </svg>
  );
}

// ─── Shared Layout ────────────────────────────────────────────────────────────

function CourtBg() {
  const uid = useId().replace(/:/g, "");
  const patId = `cp-${uid}`;
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id={patId} x="0" y="0" width="560" height="320" patternUnits="userSpaceOnUse">
          <rect x={40} y={30} width={480} height={260} fill="none" stroke="white" strokeWidth={2} opacity={0.07} />
          <line x1={280} y1={30} x2={280} y2={290} stroke="white" strokeWidth={2} opacity={0.07} />
          <line x1={40} y1={160} x2={520} y2={160} stroke="white" strokeWidth={1} opacity={0.04} />
          <line x1={136} y1={30} x2={136} y2={290} stroke="white" strokeWidth={1} opacity={0.04} />
          <line x1={424} y1={30} x2={424} y2={290} stroke="white" strokeWidth={1} opacity={0.04} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patId})`} />
    </svg>
  );
}

const PLAYER_NAV = [
  { id: "dashboard",       label: "Dashboard",       icon: LayoutDashboard },
  { id: "reservation",     label: "Book a Court",    icon: Calendar },
  { id: "queue",           label: "Live Queue",      icon: Activity },
  { id: "my-reservations", label: "My Reservations", icon: List },
  { id: "profile",         label: "My Profile",      icon: User },
];

const ADMIN_NAV = [
  { id: "overview",   label: "Overview",        icon: LayoutDashboard },
  { id: "queue-mgmt", label: "Queue",           icon: Activity },
  { id: "schedule",   label: "Reservations",    icon: Calendar },
  { id: "courts",     label: "Courts",          icon: Layers },
  { id: "members",    label: "Members",         icon: Users },
];

const SUPER_NAV = [
  { id: "overview",   label: "Overview",       icon: LayoutDashboard },
  { id: "locations",  label: "Locations",      icon: MapPin },
  { id: "analytics",  label: "Analytics",      icon: BarChart3 },
  { id: "admins",     label: "Admin Manager",  icon: Shield },
  { id: "settings",   label: "Settings",       icon: Settings },
];

function Sidebar({ role, view, setView, onLogout, adminName, adminLocations }: {
  role: Role; view: string; setView: (v: string) => void; onLogout: () => void;
  adminName?: string; adminLocations?: string[];
}) {
  const nav = role === "player" ? PLAYER_NAV : role === "admin" ? ADMIN_NAV : SUPER_NAV;
  const roleLabel = role === "player" ? "Player" : role === "admin" ? "Club Admin" : "Super Admin";
  const rolePillColor = role === "superadmin"
    ? "bg-amber-400/15 text-amber-300 border-amber-400/25"
    : role === "admin"
    ? "bg-indigo-400/15 text-indigo-300 border-indigo-400/25"
    : "bg-teal-400/15 text-teal-300 border-teal-400/25";

  return (
    <aside
      className="flex flex-col flex-shrink-0 min-h-screen relative overflow-hidden"
      style={{
        width: "240px",
        background: "linear-gradient(180deg, #060d18 0%, #0a1628 60%, #0c1e30 100%)",
      }}
    >
      {/* Subtle court-line watermark */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice" opacity="0.035">
        <rect x="20" y="60" width="200" height="320" rx="2" fill="none" stroke="#5eead4" strokeWidth="1.5" />
        <line x1="120" y1="60" x2="120" y2="380" stroke="#5eead4" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1="20" y1="220" x2="220" y2="220" stroke="#5eead4" strokeWidth="1" />
        <line x1="60" y1="60" x2="60" y2="380" stroke="#5eead4" strokeWidth="0.75" />
        <line x1="180" y1="60" x2="180" y2="380" stroke="#5eead4" strokeWidth="0.75" />
      </svg>

      {/* Teal glow orb top-right */}
      <div className="absolute -top-16 -right-12 w-40 h-40 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(13,148,136,0.18) 0%, transparent 70%)" }} />

      {/* Logo */}
      <div className="relative z-10 px-5 pt-6 pb-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 relative"
            style={{ background: "linear-gradient(135deg, #0d9488 0%, #0891b2 100%)", boxShadow: "0 0 18px rgba(13,148,136,0.45)" }}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <ellipse cx="9" cy="14.5" rx="2.2" ry="1.8" fill="white" opacity="0.95" />
              <line x1="9" y1="12.8" x2="4.2" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
              <line x1="9" y1="12.8" x2="6.4" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
              <line x1="9" y1="12.8" x2="9" y2="3.2" stroke="white" strokeWidth="1.1" strokeLinecap="round" />
              <line x1="9" y1="12.8" x2="11.6" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
              <line x1="9" y1="12.8" x2="13.8" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
              <path d="M4.2 4.8 Q9 2.4 13.8 4.8" fill="none" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
            </svg>
          </div>
          <div>
            <p className="text-white font-extrabold text-[15px] leading-none tracking-tight">Shuttlers</p>
            <p className="text-slate-500 text-xs mt-1">Club Platform</p>
          </div>
        </div>
        {/* Role pill */}
        <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${rolePillColor}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
          {roleLabel}
        </span>
      </div>

      {/* Separator */}
      <div className="relative z-10 mx-5 mb-3" style={{ height: "1px", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)" }} />

      {/* Nav */}
      <nav className="relative z-10 flex-1 px-3 py-2 flex flex-col gap-0.5 overflow-y-auto">
        {nav.map(({ id, label, icon: Icon }) => {
          const active = view === id;
          return (
            <button
              key={id}
              onClick={() => setView(id)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 text-left group relative"
              style={active ? {
                background: "linear-gradient(135deg, rgba(13,148,136,0.3) 0%, rgba(8,145,178,0.18) 100%)",
                boxShadow: "inset 0 0 0 1px rgba(94,234,212,0.2), 0 2px 12px rgba(13,148,136,0.15)",
                color: "#ffffff",
              } : {}}
            >
              {/* Left accent bar */}
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                  style={{ background: "linear-gradient(180deg, #5eead4, #0d9488)" }} />
              )}
              {/* Icon badge */}
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-150
                ${active
                  ? "bg-teal-400/20"
                  : "bg-white/[0.04] group-hover:bg-white/[0.08]"
                }`}>
                <Icon className={`w-3.5 h-3.5 transition-colors ${active ? "text-teal-300" : "text-slate-400 group-hover:text-slate-200"}`} />
              </span>
              <span className={`transition-colors ${active ? "text-white" : "text-slate-400 group-hover:text-slate-100"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom separator */}
      <div className="relative z-10 mx-5 mt-2" style={{ height: "1px", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)" }} />

      {/* User + logout */}
      <div className="relative z-10 px-3 py-4">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl mb-1.5"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
          {/* Avatar with teal ring */}
          <div className="relative flex-shrink-0">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black"
              style={{ background: "linear-gradient(135deg, #0d9488, #0891b2)", color: "white" }}>
              {adminName
                ? adminName.split(" ").map((n) => n[0]).join("").slice(0, 2)
                : "ML"}
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-teal-400 rounded-full border-2"
              style={{ borderColor: "#0a1628" }} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white text-xs font-bold truncate">{adminName ?? "Marcus L."}</p>
            {adminLocations && adminLocations.length > 0 ? (
              <p className="text-teal-400/70 text-[10px] truncate font-medium">{adminLocations.join(", ")}</p>
            ) : (
              <p className="text-slate-500 text-[11px] truncate">marcus@example.com</p>
            )}
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-white transition-all group"
          style={{ "--hover-bg": "rgba(255,255,255,0.06)" } as React.CSSProperties}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.06)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          <LogOut className="w-3.5 h-3.5" /> Log out
        </button>
      </div>
    </aside>
  );
}

function TopBar({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-8 py-5 bg-white border-b border-slate-100 flex-shrink-0">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}

// ─── Rally Background Animation ───────────────────────────────────────────────

// Shuttle follows two quadratic arcs: left→right then right→left, looping
// offset-path keeps the element on the curve with auto-rotation
const RALLY_PATH = "M 160,390 Q 700,60 1240,390 Q 700,60 160,390";
const RALLY_DUR  = "1.05s";

function RallyBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <style>{`
        /* Shuttle follows the arc path */
        @keyframes rallyMove {
          from { offset-distance: 0%; }
          to   { offset-distance: 100%; }
        }

        /* Court line glow breathe */
        @keyframes courtGlow {
          0%, 100% { opacity: 0.07; }
          50%       { opacity: 0.14; }
        }

        /* Hit ring expands and fades at each end */
        @keyframes hitRingLeft {
          0%   { r: 12; opacity: 0.9; }
          6%   { r: 32; opacity: 0; }
          100% { r: 32; opacity: 0; }
        }
        @keyframes hitRingRight {
          0%   { r: 32; opacity: 0; }
          49%  { r: 32; opacity: 0; }
          50%  { r: 12; opacity: 0.9; }
          56%  { r: 32; opacity: 0; }
          100% { r: 32; opacity: 0; }
        }

        /* Racket swing left — swings up on hit (t=0%) */
        @keyframes racketLeft {
          0%   { transform: rotate(-60deg); }
          6%   { transform: rotate(10deg);  }
          50%  { transform: rotate(10deg);  }
          54%  { transform: rotate(-60deg); }
          100% { transform: rotate(-60deg); }
        }
        /* Racket swing right — hits at t=50% */
        @keyframes racketRight {
          0%   { transform: rotate(60deg);  }
          49%  { transform: rotate(60deg);  }
          55%  { transform: rotate(-10deg); }
          100% { transform: rotate(60deg);  }
        }

        .rally-shuttle {
          offset-path: path('${RALLY_PATH}');
          offset-rotate: auto;
          animation: rallyMove ${RALLY_DUR} linear infinite;
        }
        .rally-trail-1 {
          offset-path: path('${RALLY_PATH}');
          offset-rotate: auto;
          animation: rallyMove ${RALLY_DUR} linear -0.055s infinite;
        }
        .rally-trail-2 {
          offset-path: path('${RALLY_PATH}');
          offset-rotate: auto;
          animation: rallyMove ${RALLY_DUR} linear -0.11s infinite;
        }
        .rally-trail-3 {
          offset-path: path('${RALLY_PATH}');
          offset-rotate: auto;
          animation: rallyMove ${RALLY_DUR} linear -0.165s infinite;
        }
        .hit-ring-left  { animation: hitRingLeft  ${RALLY_DUR} ease-out infinite; }
        .hit-ring-right { animation: hitRingRight ${RALLY_DUR} ease-out infinite; }
        .racket-left  { transform-origin: 160px 382px; animation: racketLeft  ${RALLY_DUR} ease-in-out infinite; }
        .racket-right { transform-origin: 1240px 382px; animation: racketRight ${RALLY_DUR} ease-in-out infinite; }
        .court-glow   { animation: courtGlow 3s ease-in-out infinite; }
      `}</style>

      <svg
        viewBox="0 0 1400 520"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
        style={{ opacity: 0.22 }}
      >
        {/* ── Court lines ── */}
        <g className="court-glow" stroke="#5eead4" fill="none">
          {/* Floor */}
          <line x1="100" y1="420" x2="1300" y2="420" strokeWidth="1.6"/>
          {/* Back tramlines */}
          <line x1="100" y1="310" x2="100"  y2="420" strokeWidth="1.6"/>
          <line x1="1300" y1="310" x2="1300" y2="420" strokeWidth="1.6"/>
          {/* Short service lines */}
          <line x1="290"  y1="365" x2="290"  y2="420" strokeWidth="0.9" opacity="0.6"/>
          <line x1="1110" y1="365" x2="1110" y2="420" strokeWidth="0.9" opacity="0.6"/>
          {/* Long service lines (doubles) */}
          <line x1="140"  y1="380" x2="140"  y2="420" strokeWidth="0.7" opacity="0.4"/>
          <line x1="1260" y1="380" x2="1260" y2="420" strokeWidth="0.7" opacity="0.4"/>
        </g>

        {/* ── Net ── */}
        <g stroke="white" opacity="0.18">
          {/* Net posts */}
          <line x1="700" y1="260" x2="700" y2="422" strokeWidth="2.5"/>
          {/* Net top cable */}
          <line x1="100" y1="262" x2="1300" y2="262" strokeWidth="1.2"/>
          {/* Net mesh lines — horizontal */}
          {[272,282,292,302,312,322].map((y) => (
            <line key={y} x1="100" y1={y} x2="1300" y2={y} strokeWidth="0.5" opacity="0.5"/>
          ))}
          {/* Net mesh lines — vertical */}
          {Array.from({ length: 24 }, (_, i) => 148 + i * 48).map((x) => (
            <line key={x} x1={x} y1="262" x2={x} y2="422" strokeWidth="0.5" opacity="0.4"/>
          ))}
        </g>

        {/* ── Players ── */}
        {/* Left player */}
        <g stroke="white" fill="white" opacity="0.55">
          {/* Body */}
          <circle cx="160" cy="355" r="11"/>
          <line x1="160" y1="366" x2="160" y2="408" strokeWidth="3.5"/>
          {/* Legs */}
          <line x1="160" y1="408" x2="140" y2="435" strokeWidth="2.5"/>
          <line x1="160" y1="408" x2="180" y2="430" strokeWidth="2.5"/>
          {/* Arm */}
          <line x1="160" y1="378" x2="130" y2="362" strokeWidth="2.5"/>
        </g>
        {/* Left racket (swings on hit) */}
        <g className="racket-left" stroke="#5eead4" fill="none" opacity="0.7">
          <ellipse cx="116" cy="348" rx="16" ry="12" strokeWidth="2"/>
          <line x1="128" y1="358" x2="138" y2="370" strokeWidth="2.5"/>
        </g>

        {/* Right player */}
        <g stroke="white" fill="white" opacity="0.55">
          <circle cx="1240" cy="355" r="11"/>
          <line x1="1240" y1="366" x2="1240" y2="408" strokeWidth="3.5"/>
          <line x1="1240" y1="408" x2="1220" y2="435" strokeWidth="2.5"/>
          <line x1="1240" y1="408" x2="1260" y2="430" strokeWidth="2.5"/>
          <line x1="1240" y1="378" x2="1270" y2="362" strokeWidth="2.5"/>
        </g>
        {/* Right racket */}
        <g className="racket-right" stroke="#5eead4" fill="none" opacity="0.7">
          <ellipse cx="1284" cy="348" rx="16" ry="12" strokeWidth="2"/>
          <line x1="1272" y1="358" x2="1262" y2="370" strokeWidth="2.5"/>
        </g>

        {/* ── Hit rings ── */}
        <circle className="hit-ring-left"  cx="160"  cy="368" r="12" fill="none" stroke="#5eead4" strokeWidth="2.5"/>
        <circle className="hit-ring-right" cx="1240" cy="368" r="12" fill="none" stroke="#5eead4" strokeWidth="2.5"/>

        {/* ── Shuttle trail copies (most faded first) ── */}
        <g className="rally-trail-3" opacity="0.08">
          <circle r="5" fill="white"/>
        </g>
        <g className="rally-trail-2" opacity="0.16">
          <circle r="5.5" fill="white"/>
        </g>
        <g className="rally-trail-1" opacity="0.32">
          <circle r="6" fill="white"/>
          <line x1="0" y1="-6" x2="-5" y2="-16" stroke="white" strokeWidth="1" opacity="0.6"/>
          <line x1="0" y1="-6" x2="0" y2="-17" stroke="white" strokeWidth="1.2"/>
          <line x1="0" y1="-6" x2="5" y2="-16" stroke="white" strokeWidth="1" opacity="0.6"/>
        </g>

        {/* ── Main shuttle ── */}
        <g className="rally-shuttle" opacity="0.95">
          {/* Cork */}
          <ellipse rx="4" ry="3" fill="white"/>
          {/* Feathers */}
          <line x1="0" y1="-3" x2="-9" y2="-18" stroke="white" strokeWidth="1.1" opacity="0.65"/>
          <line x1="0" y1="-3" x2="-5" y2="-19" stroke="white" strokeWidth="1.1" opacity="0.8"/>
          <line x1="0" y1="-3" x2="0"  y2="-20" stroke="white" strokeWidth="1.4"/>
          <line x1="0" y1="-3" x2="5"  y2="-19" stroke="white" strokeWidth="1.1" opacity="0.8"/>
          <line x1="0" y1="-3" x2="9"  y2="-18" stroke="white" strokeWidth="1.1" opacity="0.65"/>
          {/* Feather crown arc */}
          <path d="M -9,-18 Q 0,-23 9,-18" fill="none" stroke="white" strokeWidth="1" opacity="0.6"/>
          {/* Glow halo */}
          <circle r="10" fill="#5eead4" opacity="0.18"/>
        </g>

        {/* ── Speed streaks along the fast part of the arc ── */}
        {[-30,-18,-6,6,18,30].map((offset, i) => (
          <line
            key={i}
            x1={700 + offset} y1={130}
            x2={700 + offset + 20} y2={118}
            stroke="#5eead4" strokeWidth="0.8"
            opacity={0.09}
            style={{ animation: `courtGlow ${1.4 + i * 0.1}s ease-in-out ${i * 0.15}s infinite` }}
          />
        ))}
      </svg>
    </div>
  );
}

// ─── Landing Page ─────────────────────────────────────────────────────────────

const FEATURES = [
  { icon: Calendar, title: "Court Reservations", desc: "Visual grid booking across all courts. Players self-serve in under 30 seconds; staff never touch a spreadsheet." },
  { icon: Activity, title: "Live Queue System", desc: "Round-robin board with skill-aware priority. Courts fill automatically the moment a match ends." },
  { icon: TrendingUp, title: "Analytics & Insights", desc: "Hourly heatmaps, utilization rates, and member retention data across one or multiple venues." },
  { icon: Shield, title: "Role-Based Access", desc: "Players, club admins, and superadmins each get a tailored view. No accidental overrides." },
  { icon: MapPin, title: "Multi-Location Ready", desc: "One login to manage every venue. Superadmins see the full network; local admins see only their club." },
  { icon: Zap, title: "Real-Time Updates", desc: "Court status, queue positions, and bookings stay live across every device without a page refresh." },
];

// Floating shuttlecock used in hero background
const FLOAT_SHUTTLES = [
  { size: 28, x: "8%",  y: "18%", dur: 7,   delay: 0,    opacity: 0.10, rotate: -20 },
  { size: 42, x: "80%", y: "12%", dur: 9,   delay: 1.5,  opacity: 0.08, rotate: 30  },
  { size: 20, x: "55%", y: "70%", dur: 6,   delay: 3,    opacity: 0.07, rotate: 10  },
  { size: 34, x: "15%", y: "62%", dur: 11,  delay: 0.8,  opacity: 0.06, rotate: -45 },
  { size: 18, x: "90%", y: "55%", dur: 8,   delay: 2.2,  opacity: 0.09, rotate: 60  },
  { size: 50, x: "40%", y: "5%",  dur: 13,  delay: 4,    opacity: 0.05, rotate: -10 },
];

function FloatingShuttle({ size, x, y, dur, delay, opacity, rotate }: typeof FLOAT_SHUTTLES[0]) {
  return (
    <div
      className="absolute pointer-events-none"
      style={{
        left: x, top: y, opacity,
        animation: `floatShuttle ${dur}s ease-in-out ${delay}s infinite`,
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
        <ellipse cx="9" cy="14.5" rx="2.2" ry="1.8" fill="white" opacity="0.95" />
        <line x1="9" y1="12.8" x2="4.2" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
        <line x1="9" y1="12.8" x2="6.4" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
        <line x1="9" y1="12.8" x2="9" y2="3.2" stroke="white" strokeWidth="1.1" strokeLinecap="round" />
        <line x1="9" y1="12.8" x2="11.6" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
        <line x1="9" y1="12.8" x2="13.8" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
        <path d="M4.2 4.8 Q9 2.4 13.8 4.8" fill="none" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
      </svg>
    </div>
  );
}

// Animated stat counter
function AnimatedStat({ value, label }: { value: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 12 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5 }}
    >
      <p className="text-2xl font-bold text-white font-mono">{value}</p>
      <p className="text-teal-100 text-sm mt-0.5">{label}</p>
    </motion.div>
  );
}

function LandingPage({ onLogin, onSignup }: { onLogin: () => void; onSignup: () => void }) {
  const featuresRef = useRef<HTMLDivElement>(null);
  const featuresInView = useInView(featuresRef, { once: true, margin: "-80px" });

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* CSS keyframes injected once */}
      <style>{`
        @keyframes floatShuttle {
          0%   { transform: translateY(0px)   rotate(var(--r, 0deg)) scale(1); }
          33%  { transform: translateY(-18px)  rotate(calc(var(--r, 0deg) + 8deg)) scale(1.04); }
          66%  { transform: translateY(10px)   rotate(calc(var(--r, 0deg) - 5deg)) scale(0.97); }
          100% { transform: translateY(0px)   rotate(var(--r, 0deg)) scale(1); }
        }
        @keyframes courtDraw {
          from { stroke-dashoffset: 1200; }
          to   { stroke-dashoffset: 0; }
        }
        @keyframes glowPulse {
          0%, 100% { opacity: 0.18; }
          50%       { opacity: 0.36; }
        }
      `}</style>

      {/* Nav */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="border-b border-slate-100 px-8 py-4 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-sm z-30"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <ellipse cx="9" cy="14.5" rx="2.2" ry="1.8" fill="white" opacity="0.95" />
              <line x1="9" y1="12.8" x2="4.2" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
              <line x1="9" y1="12.8" x2="6.4" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
              <line x1="9" y1="12.8" x2="9" y2="3.2" stroke="white" strokeWidth="1.1" strokeLinecap="round" />
              <line x1="9" y1="12.8" x2="11.6" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
              <line x1="9" y1="12.8" x2="13.8" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
              <path d="M4.2 4.8 Q9 2.4 13.8 4.8" fill="none" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
            </svg>
          </div>
          <span className="font-bold text-slate-900 text-lg tracking-tight">Shuttlers</span>
        </div>
        <div className="flex items-center gap-3">
          <Btn variant="ghost" onClick={onLogin}>Log in</Btn>
          <Btn variant="accent" onClick={onSignup}>Get started free</Btn>
        </div>
      </motion.nav>

      {/* Hero */}
      <section className="relative bg-slate-900 overflow-hidden">
        <CourtBg />
        <RallyBackground />

        {/* Animated teal glow orb */}
        <div className="absolute inset-0 pointer-events-none" style={{ animation: "glowPulse 4s ease-in-out infinite" }}>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full"
            style={{ background: "radial-gradient(circle, rgba(13,148,136,0.12) 0%, transparent 70%)" }} />
        </div>

        {/* Floating shuttlecocks (reduced opacity — rally is the hero) */}
        {FLOAT_SHUTTLES.map((s, i) => <FloatingShuttle key={i} {...s} opacity={s.opacity * 0.5} />)}

        {/* Animated court outline that draws in */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice">
          <rect x="10%" y="8%" width="80%" height="84%" rx="2"
            fill="none" stroke="#5eead4" strokeWidth="1.5" opacity="0.06"
            strokeDasharray="1200" style={{ animation: "courtDraw 2.4s ease-out 0.3s forwards", strokeDashoffset: 1200 }} />
          <line x1="50%" y1="8%" x2="50%" y2="92%"
            stroke="#5eead4" strokeWidth="1" opacity="0.05"
            strokeDasharray="400" style={{ animation: "courtDraw 1.8s ease-out 0.8s forwards", strokeDashoffset: 400 }} />
        </svg>

        <div className="relative z-10 max-w-5xl mx-auto px-8 py-32 text-center">
          {/* Badge */}
          <motion.span
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="inline-flex items-center gap-2 bg-teal-500/15 text-teal-300 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-8 border border-teal-500/25"
          >
            <span className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-pulse" />
            Badminton Club Platform
          </motion.span>

          {/* Headline — each line staggers in */}
          <div className="overflow-hidden mb-6">
            <motion.h1
              className="text-5xl lg:text-[64px] font-extrabold text-white leading-[1.08] tracking-tight"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.1, delay: 0.4 }}
            >
              <motion.span
                className="block"
                initial={{ y: 60, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
              >
                Run your club.
              </motion.span>
              <motion.span
                className="block text-teal-400"
                initial={{ y: 60, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
              >
                Not a spreadsheet.
              </motion.span>
            </motion.h1>
          </div>

          {/* Subline */}
          <motion.p
            className="text-lg text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.78 }}
          >
            Shuttlers gives badminton clubs a professional platform to handle court reservations, manage live queues, and track performance — all in one clean dashboard.
          </motion.p>

          {/* CTAs */}
          <motion.div
            className="flex flex-wrap justify-center gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.92 }}
          >
            <Btn variant="accent" size="lg" onClick={onSignup}>
              Start for free <ArrowRight className="w-5 h-5" />
            </Btn>
            <button
              onClick={onLogin}
              className="inline-flex items-center gap-2 px-6 py-3 text-base font-semibold text-white border border-white/20 rounded-lg hover:bg-white/10 transition-all"
            >
              Log in to your club
            </button>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-teal-600 py-5">
        <div className="max-w-3xl mx-auto px-8 grid grid-cols-3 gap-6 text-center">
          {[["24+","Active Clubs"],["86,000+","Games Tracked"],["4.9 ★","Avg Club Rating"]].map(([v, l], i) => (
            <AnimatedStat key={l} value={v} label={l} />
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-8 py-24">
        <motion.div
          className="text-center mb-14"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55 }}
        >
          <h2 className="text-3xl font-extrabold text-slate-900 mb-3 tracking-tight">Everything a club needs</h2>
          <p className="text-slate-500 max-w-xl mx-auto">From first serve to final stats — Shuttlers covers the full operational stack so staff can focus on the game.</p>
        </motion.div>
        <div ref={featuresRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 32 }}
              animate={featuresInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group bg-white rounded-xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow duration-200 cursor-default"
            >
              <motion.div
                className="w-10 h-10 rounded-lg flex items-center justify-center mb-4 transition-colors duration-200 group-hover:bg-teal-100 bg-teal-50"
                whileHover={{ scale: 1.12 }}
                transition={{ duration: 0.2 }}
              >
                <Icon className="w-5 h-5 text-teal-600" />
              </motion.div>
              <h3 className="font-bold text-slate-900 mb-2">{title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-slate-900 py-20 text-center relative overflow-hidden">
        <CourtBg />
        {FLOAT_SHUTTLES.slice(0, 3).map((s, i) => <FloatingShuttle key={i} {...s} opacity={s.opacity * 0.7} />)}
        <motion.div
          className="relative z-10 max-w-xl mx-auto px-8"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 className="text-3xl font-extrabold text-white mb-4 tracking-tight">Ready to modernize your club?</h2>
          <p className="text-slate-400 mb-8 leading-relaxed">Join clubs that have moved off whiteboards and into a real platform. Free to get started.</p>
          <Btn variant="accent" size="lg" onClick={onSignup}>
            Create your free account <ArrowRight className="w-5 h-5" />
          </Btn>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 px-8 py-6 flex items-center justify-between text-sm text-slate-400">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-teal-600 rounded flex items-center justify-center">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <ellipse cx="5" cy="8.2" rx="1.3" ry="1.1" fill="white" opacity="0.95" />
              <line x1="5" y1="7.1" x2="2.3" y2="2.5" stroke="white" strokeWidth="0.65" strokeLinecap="round" opacity="0.7" />
              <line x1="5" y1="7.1" x2="3.6" y2="2" stroke="white" strokeWidth="0.65" strokeLinecap="round" opacity="0.85" />
              <line x1="5" y1="7.1" x2="5" y2="1.7" stroke="white" strokeWidth="0.75" strokeLinecap="round" />
              <line x1="5" y1="7.1" x2="6.4" y2="2" stroke="white" strokeWidth="0.65" strokeLinecap="round" opacity="0.85" />
              <line x1="5" y1="7.1" x2="7.7" y2="2.5" stroke="white" strokeWidth="0.65" strokeLinecap="round" opacity="0.7" />
              <path d="M2.3 2.5 Q5 1.3 7.7 2.5" fill="none" stroke="white" strokeWidth="0.65" strokeLinecap="round" opacity="0.7" />
            </svg>
          </div>
          <span className="font-semibold text-slate-600">Shuttlers</span>
        </div>
        <span>© 2025 Shuttlers. All rights reserved.</span>
      </footer>
    </div>
  );
}

// ─── Auth Pages ───────────────────────────────────────────────────────────────

function LoginPage({ onLogin, onSignup, onBack, role, setRole, adminId, setAdminId }: {
  onLogin: () => void; onSignup: () => void; onBack: () => void;
  role: Role; setRole: (r: Role) => void;
  adminId: number; setAdminId: (id: number) => void;
}) {
  const [email, setEmail] = useState("marcus@example.com");
  const [password, setPassword] = useState("••••••••");
  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      <div className="hidden lg:flex lg:w-[46%] bg-slate-900 flex-col relative overflow-hidden p-12">
        <CourtBg />
        <div className="relative z-10">
          <button onClick={onBack} className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm mb-12 transition-colors">
            <ChevronLeft className="w-4 h-4" /> Back to home
          </button>
          <div className="flex items-center gap-3 mb-12">
            <div className="w-9 h-9 bg-teal-500 rounded-lg flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 18 18" fill="none">
                <ellipse cx="9" cy="14.5" rx="2.2" ry="1.8" fill="white" opacity="0.95" />
                <line x1="9" y1="12.8" x2="4.2" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
                <line x1="9" y1="12.8" x2="6.4" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
                <line x1="9" y1="12.8" x2="9" y2="3.2" stroke="white" strokeWidth="1.1" strokeLinecap="round" />
                <line x1="9" y1="12.8" x2="11.6" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
                <line x1="9" y1="12.8" x2="13.8" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
                <path d="M4.2 4.8 Q9 2.4 13.8 4.8" fill="none" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
              </svg>
            </div>
            <span className="text-white font-bold text-lg">Shuttlers</span>
          </div>
          <h2 className="text-3xl font-extrabold text-white mb-3 tracking-tight">Welcome back to the court.</h2>
          <p className="text-slate-400 leading-relaxed">Your reservations, queue position, and stats are waiting for you.</p>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8">
            <button onClick={onBack} className="flex items-center gap-1 text-slate-400 hover:text-slate-700 text-sm">
              <ChevronLeft className="w-4 h-4" /> Home
            </button>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mb-1 tracking-tight">Sign in</h1>
          <p className="text-slate-500 text-sm mb-7">
            No account?{" "}
            <button onClick={onSignup} className="text-teal-600 hover:text-teal-700 font-semibold">Create one free</button>
          </p>
          {/* Demo switcher */}
          <div className="mb-4 p-3.5 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-xs font-bold text-amber-700 mb-2.5">Demo — select a role to preview</p>
            <div className="flex gap-1.5">
              {(["player","admin","superadmin"] as Role[]).map((r) => (
                <button
                  key={r} onClick={() => setRole(r)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all
                    ${role === r ? "bg-amber-400 text-white shadow-sm" : "bg-white text-amber-600 border border-amber-200 hover:bg-amber-50"}`}
                >
                  {r === "superadmin" ? "Super" : r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Admin identity picker — only shown when role = admin */}
          {role === "admin" && (
            <div className="mb-4 p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl">
              <p className="text-xs font-bold text-indigo-700 mb-2.5 flex items-center gap-1.5">
                <MapPin className="w-3 h-3" /> Select admin account
              </p>
              <div className="flex flex-col gap-1.5">
                {DEMO_ADMINS.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setAdminId(a.id)}
                    className={`flex items-center justify-between w-full px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left
                      ${adminId === a.id ? "bg-indigo-500 text-white shadow-sm" : "bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50"}`}
                  >
                    <span>{a.label}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${adminId === a.id ? "bg-white/20 text-white" : "bg-indigo-100 text-indigo-500"}`}>
                      {a.sub}
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-indigo-400 mt-2">Each admin only manages courts at their location(s).</p>
            </div>
          )}
          <div className="flex flex-col gap-4">
            <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
            <Field label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                <input type="checkbox" defaultChecked className="rounded border-slate-300 accent-teal-600" />
                Remember me
              </label>
              <button className="text-sm text-teal-600 hover:text-teal-700 font-medium">Forgot password?</button>
            </div>
            <Btn variant="primary" size="lg" onClick={onLogin} className="w-full justify-center mt-1">
              Sign in
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

function SignupPage({ onSignup, onLogin, onBack }: { onSignup: () => void; onLogin: () => void; onBack: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [skill, setSkill] = useState("intermediate");
  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      <div className="hidden lg:flex lg:w-[46%] bg-slate-900 flex-col relative overflow-hidden p-12">
        <CourtBg />
        <div className="relative z-10">
          <button onClick={onBack} className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm mb-12 transition-colors">
            <ChevronLeft className="w-4 h-4" /> Back to home
          </button>
          <div className="flex items-center gap-3 mb-12">
            <div className="w-9 h-9 bg-teal-500 rounded-lg flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 18 18" fill="none">
                <ellipse cx="9" cy="14.5" rx="2.2" ry="1.8" fill="white" opacity="0.95" />
                <line x1="9" y1="12.8" x2="4.2" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
                <line x1="9" y1="12.8" x2="6.4" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
                <line x1="9" y1="12.8" x2="9" y2="3.2" stroke="white" strokeWidth="1.1" strokeLinecap="round" />
                <line x1="9" y1="12.8" x2="11.6" y2="3.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />
                <line x1="9" y1="12.8" x2="13.8" y2="4.8" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
                <path d="M4.2 4.8 Q9 2.4 13.8 4.8" fill="none" stroke="white" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
              </svg>
            </div>
            <span className="text-white font-bold text-lg">Shuttlers</span>
          </div>
          <h2 className="text-3xl font-extrabold text-white mb-3 tracking-tight">Join your club online.</h2>
          <p className="text-slate-400 leading-relaxed mb-8">Book courts, join the queue, and track your game — all from one dashboard.</p>
          <div className="space-y-3.5">
            {["Court booking in under 30 seconds","Live queue with estimated wait times","Personal stats and session history"].map((f) => (
              <div key={f} className="flex items-center gap-2.5 text-sm text-slate-300">
                <CheckCircle className="w-4 h-4 text-teal-400 flex-shrink-0" />{f}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8">
            <button onClick={onBack} className="flex items-center gap-1 text-slate-400 hover:text-slate-700 text-sm">
              <ChevronLeft className="w-4 h-4" /> Home
            </button>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mb-1 tracking-tight">Create your account</h1>
          <p className="text-slate-500 text-sm mb-7">
            Already a member?{" "}
            <button onClick={onLogin} className="text-teal-600 hover:text-teal-700 font-semibold">Sign in</button>
          </p>
          <div className="flex flex-col gap-4">
            <Field label="Full Name" value={name} onChange={setName} placeholder="Your name" />
            <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
            <Field label="Password" type="password" value={password} onChange={setPassword} placeholder="Min. 8 characters" />
            <SkillSelect value={skill} onChange={setSkill} />
            <Btn variant="primary" size="lg" onClick={onSignup} className="w-full justify-center mt-1">
              Create account
            </Btn>
            <p className="text-xs text-slate-400 text-center leading-relaxed">
              By signing up, you agree to our Terms of Service and Privacy Policy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Player: Dashboard ────────────────────────────────────────────────────────

function PlayerDashboard({ setView }: { setView: (v: string) => void }) {
  return (
    <div className="flex-1 overflow-auto">
      <TopBar
        title="Good morning, Marcus"
        subtitle="Tuesday, July 15, 2025"
        actions={<Btn variant="primary" onClick={() => setView("reservation")}><Plus className="w-4 h-4" /> Book a Court</Btn>}
      />
      <div className="p-8 max-w-6xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Games This Month" value="24" sub="+3 from last month" icon={Activity} />
          <StatCard label="Club Ranking" value="#7" sub="Out of 89 members" icon={Trophy} accent />
          <StatCard label="Hours Played" value="18" sub="This month" icon={Clock} />
          <StatCard label="Win Rate" value="67%" sub="Last 30 games" icon={TrendingUp} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Upcoming */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-slate-900">Upcoming Reservations</h2>
              <button onClick={() => setView("my-reservations")} className="text-sm text-teal-600 hover:text-teal-700 font-semibold">View all</button>
            </div>
            <div className="space-y-2.5">
              {MY_BOOKINGS.slice(0, 3).map((r) => (
                <div key={r.id} className="flex items-center gap-4 p-3.5 bg-slate-50 rounded-xl hover:bg-teal-50/40 transition-colors">
                  <div className="w-10 h-10 bg-teal-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-teal-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{r.court}</p>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{r.date} · {r.time}</p>
                  </div>
                  <Badge variant="success">Confirmed</Badge>
                </div>
              ))}
            </div>
          </div>
          {/* Right column */}
          <div className="flex flex-col gap-4">
            {/* Queue status */}
            <div className="bg-teal-600 rounded-xl p-5 text-white relative overflow-hidden">
              <div className="absolute inset-0 opacity-10">
                <CourtBg />
              </div>
              <div className="relative z-10">
                <p className="text-teal-100 text-xs font-bold uppercase tracking-widest mb-1">Your Queue Position</p>
                <p className="text-6xl font-black font-mono mb-1">#3</p>
                <p className="text-teal-100 text-sm">Est. wait: ~12 min</p>
                <div className="mt-4 pt-4 border-t border-teal-500/50">
                  <div className="flex items-center gap-2 text-sm text-teal-100">
                    <span className="w-2 h-2 bg-teal-300 rounded-full animate-pulse flex-shrink-0" />
                    Checked in — Court 1 freeing soon
                  </div>
                </div>
              </div>
            </div>
            {/* Quick actions */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Quick Actions</p>
              <div className="flex flex-col gap-2">
                <Btn variant="outline" className="w-full justify-start" onClick={() => setView("reservation")}>
                  <Calendar className="w-4 h-4" /> Book a Court
                </Btn>
                <Btn variant="secondary" className="w-full justify-start" onClick={() => setView("queue")}>
                  <Activity className="w-4 h-4" /> View Live Queue
                </Btn>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Player: Court Reservation ────────────────────────────────────────────────

function CourtReservation() {
  const [selectedDate, setSelectedDate] = useState("Today, Jul 15");
  const [selected, setSelected] = useState<{ time: string; court: number } | null>(null);
  const [booked, setBooked] = useState<{ time: string; court: number }[]>([]);
  const dates = ["Today, Jul 15","Wed, Jul 16","Thu, Jul 17","Fri, Jul 18","Sat, Jul 19"];

  const getStatus = (time: string, court: number): SlotStatus => {
    if (booked.some((b) => b.time === time && b.court === court)) return "mine";
    return BOOKINGS_GRID[time]?.[court] ?? null;
  };

  const handleConfirm = () => {
    if (!selected) return;
    setBooked((b) => [...b, selected]);
    setSelected(null);
  };

  const slotStyle = (s: SlotStatus) => {
    if (s === "mine") return "bg-teal-50 border-teal-400 text-teal-700 font-semibold cursor-default";
    if (s === "other") return "bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed";
    return "bg-white border-slate-200 text-slate-600 hover:bg-teal-50 hover:border-teal-300 hover:text-teal-700 cursor-pointer";
  };

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Book a Court" subtitle="Select an available time slot to reserve" />
      <div className="p-8">
        {/* Date strip */}
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
          {dates.map((d) => (
            <button
              key={d} onClick={() => setSelectedDate(d)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all
                ${selectedDate === d ? "bg-teal-600 text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:border-teal-300 hover:text-teal-600"}`}
            >
              {d}
            </button>
          ))}
        </div>
        {/* Legend */}
        <div className="flex items-center gap-5 mb-5 text-xs text-slate-500">
          {[["bg-white border-slate-200","Available"],["bg-teal-50 border-teal-400","My Booking"],["bg-slate-50 border-slate-200 opacity-60","Booked"]].map(([cls,lbl]) => (
            <div key={lbl} className="flex items-center gap-1.5">
              <div className={`w-4 h-4 rounded border ${cls}`} />{lbl}
            </div>
          ))}
        </div>
        {/* Grid */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider w-28 sticky left-0 bg-slate-50/60">Time</th>
                  {[1,2,3,4].map((c) => (
                    <th key={c} className="px-4 py-3.5 text-center text-xs font-bold text-slate-600">Court {c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TIME_SLOTS.map((time, i) => (
                  <tr key={time} className={i % 2 === 0 ? "" : "bg-slate-50/30"}>
                    <td className="px-5 py-2 text-xs font-mono text-slate-400 sticky left-0 bg-inherit whitespace-nowrap border-r border-slate-50">
                      {time}
                    </td>
                    {[1,2,3,4].map((court) => {
                      const s = getStatus(time, court);
                      return (
                        <td key={court} className="px-3 py-2 text-center">
                          <button
                            onClick={() => s === null && setSelected({ time, court })}
                            disabled={s === "other"}
                            className={`w-full py-2 px-2 rounded-lg border text-xs transition-all ${slotStyle(s)}`}
                          >
                            {s === "mine" ? "My booking" : s === "other" ? "Booked" : "Open"}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900">Confirm Booking</h3>
              <button onClick={() => setSelected(null)} className="text-slate-300 hover:text-slate-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-teal-50 rounded-xl p-5 mb-6 border border-teal-100">
              <div className="grid grid-cols-2 gap-4">
                {[["Court",`Court ${selected.court}`],["Time",selected.time],["Date",selectedDate],["Duration","1 hour"]].map(([k,v]) => (
                  <div key={k}>
                    <p className="text-xs text-teal-600 font-semibold mb-1">{k}</p>
                    <p className="font-bold text-slate-900">{v}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <Btn variant="secondary" onClick={() => setSelected(null)} className="flex-1 justify-center">Cancel</Btn>
              <Btn variant="primary" onClick={handleConfirm} className="flex-1 justify-center">Confirm Booking</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Player: My Reservations ──────────────────────────────────────────────────

function MyReservations({ setView }: { setView: (v: string) => void }) {
  const [bookings, setBookings] = useState(MY_BOOKINGS);
  return (
    <div className="flex-1 overflow-auto">
      <TopBar
        title="My Reservations"
        subtitle="Manage your upcoming court bookings"
        actions={<Btn variant="primary" onClick={() => setView("reservation")}><Plus className="w-4 h-4" /> New Booking</Btn>}
      />
      <div className="p-8 max-w-3xl">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          {bookings.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Calendar className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-semibold">No reservations</p>
              <p className="text-sm mt-1">Book a court to get started</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {["Court","Date","Time","Status",""].map((h) => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {bookings.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-4 font-semibold text-slate-900">{r.court}</td>
                    <td className="px-5 py-4 text-slate-600">{r.date}</td>
                    <td className="px-5 py-4 text-slate-500 font-mono text-xs">{r.time}</td>
                    <td className="px-5 py-4"><Badge variant="success">Confirmed</Badge></td>
                    <td className="px-5 py-4 text-right">
                      <Btn variant="ghost" size="sm" onClick={() => setBookings((b) => b.filter((x) => x.id !== r.id))} className="text-red-400 hover:text-red-600 hover:bg-red-50">
                        <Trash2 className="w-3.5 h-3.5" /> Cancel
                      </Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Shared: Queue Board ──────────────────────────────────────────────────────

type RRMode = "auto" | "singles" | "doubles";

const RR_RULES_DEFAULT = {
  mode: "auto" as RRMode,
  returnToQueue: true,
  skillMatch: false,
  maxGamesPerSession: 4,
};

interface PlayerStat {
  name: string; skill: string;
  wins: number; losses: number; matchesPlayed: number;
  setsWon: number; setsLost: number;
  pointsFor: number; pointsAgainst: number;
}

const INITIAL_STATS: PlayerStat[] = [
  { name: "Alex C.",   skill: "Advanced",     wins: 5, losses: 2, matchesPlayed: 7,  setsWon: 11, setsLost: 6,  pointsFor: 231, pointsAgainst: 188 },
  { name: "Sam K.",    skill: "Intermediate", wins: 3, losses: 4, matchesPlayed: 7,  setsWon: 7,  setsLost: 9,  pointsFor: 198, pointsAgainst: 217 },
  { name: "Mei L.",    skill: "Advanced",     wins: 6, losses: 1, matchesPlayed: 7,  setsWon: 12, setsLost: 4,  pointsFor: 247, pointsAgainst: 173 },
  { name: "Jordan R.", skill: "Intermediate", wins: 4, losses: 3, matchesPlayed: 7,  setsWon: 9,  setsLost: 8,  pointsFor: 214, pointsAgainst: 205 },
  { name: "Chris T.",  skill: "Intermediate", wins: 2, losses: 5, matchesPlayed: 7,  setsWon: 6,  setsLost: 10, pointsFor: 189, pointsAgainst: 224 },
  { name: "Pat W.",    skill: "Beginner",     wins: 1, losses: 6, matchesPlayed: 7,  setsWon: 4,  setsLost: 12, pointsFor: 167, pointsAgainst: 241 },
  { name: "Marcus L.", skill: "Advanced",     wins: 4, losses: 1, matchesPlayed: 5,  setsWon: 9,  setsLost: 4,  pointsFor: 196, pointsAgainst: 152 },
  { name: "Yuki T.",   skill: "Intermediate", wins: 2, losses: 2, matchesPlayed: 4,  setsWon: 5,  setsLost: 5,  pointsFor: 148, pointsAgainst: 149 },
  { name: "Priya S.",  skill: "Advanced",     wins: 5, losses: 2, matchesPlayed: 7,  setsWon: 11, setsLost: 5,  pointsFor: 238, pointsAgainst: 182 },
  { name: "Devon K.",  skill: "Beginner",     wins: 1, losses: 3, matchesPlayed: 4,  setsWon: 3,  setsLost: 7,  pointsFor: 118, pointsAgainst: 160 },
  { name: "Tom H.",    skill: "Advanced",     wins: 6, losses: 1, matchesPlayed: 7,  setsWon: 13, setsLost: 4,  pointsFor: 252, pointsAgainst: 169 },
  { name: "Lena V.",   skill: "Beginner",     wins: 0, losses: 3, matchesPlayed: 3,  setsWon: 1,  setsLost: 6,  pointsFor: 79,  pointsAgainst: 126 },
];

interface SetScore { a: string; b: string; }

function QueueBoard({ isAdmin = false, adminLocationIds, adminName, locationNames }: {
  isAdmin?: boolean;
  adminLocationIds?: number[];
  adminName?: string;
  locationNames?: string[];
}) {
  // Build initial courts: admins only see their own location(s), players see Downtown
  const initialCourts = isAdmin && adminLocationIds && adminLocationIds.length > 0
    ? adminLocationIds.flatMap((lid) => COURTS_BY_LOCATION[lid] ?? [])
    : COURTS_DATA;
  const [courts, setCourts] = useState(initialCourts);
  const [queue, setQueue] = useState(QUEUE_DATA);
  const [playerStats, setPlayerStats] = useState<PlayerStat[]>(INITIAL_STATS);

  // Player-selection modal
  const [selectingFor, setSelectingFor] = useState<number | null>(null); // courtId
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Round-robin settings panel
  const [showSettings, setShowSettings] = useState(false);
  const [rrRules, setRrRules] = useState(RR_RULES_DEFAULT);

  // Score-entry modal
  const [scoringCourt, setScoringCourt] = useState<typeof COURTS_DATA[0] | null>(null);
  const [sets, setSets] = useState<SetScore[]>([{ a: "", b: "" }]);
  const [activeTab, setActiveTab] = useState<"queue" | "rankings">("queue");

  // Check-in modal
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [checkInName, setCheckInName] = useState("");
  const [checkInSkill, setCheckInSkill] = useState("Intermediate");

  // Add court modal
  const [showAddCourt, setShowAddCourt] = useState(false);
  const [newCourtName, setNewCourtName] = useState("");
  const [newCourtStatus, setNewCourtStatus] = useState<"open" | "maintenance">("open");

  const handleAddCourt = () => {
    if (!newCourtName.trim()) return;
    const newCourt = {
      id: Date.now(),
      name: newCourtName.trim(),
      status: newCourtStatus,
      players: [],
      gamesPlayed: 0,
      matchStart: null,
    };
    setCourts((cs) => [...cs, newCourt]);
    setNewCourtName("");
    setNewCourtStatus("open");
    setShowAddCourt(false);
    // Scroll to end after adding
    setTimeout(() => {
      courtScrollRef.current?.scrollTo({ left: courtScrollRef.current.scrollWidth, behavior: "smooth" });
    }, 50);
  };

  const requiredPlayers = rrRules.mode === "doubles" ? 4 : 2;
  const courtScrollRef = useRef<HTMLDivElement>(null);
  const scrollCourts = (dir: "left" | "right") => {
    if (!courtScrollRef.current) return;
    courtScrollRef.current.scrollBy({ left: dir === "left" ? -300 : 300, behavior: "smooth" });
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < requiredPlayers
        ? [...prev, id]
        : prev
    );
  };

  const openSelectModal = (courtId: number) => {
    setSelectingFor(courtId);
    // Pre-select top N by queue priority
    setSelectedIds(queue.slice(0, requiredPlayers).map((p) => p.id));
  };

  const confirmMatch = () => {
    if (!selectingFor || selectedIds.length !== requiredPlayers) return;
    const chosen = selectedIds.map((id) => queue.find((p) => p.id === id)!).filter(Boolean);
    const chosenNames = chosen.map((p) => p.name);
    setCourts((cs) => cs.map((c) => c.id === selectingFor
      ? { ...c, status: "in_use", players: chosenNames, matchStart: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }
      : c));
    const remaining = queue.filter((p) => !selectedIds.includes(p.id)).map((p, i) => ({ ...p, position: i + 1 }));
    setQueue(remaining);
    setSelectingFor(null);
    setSelectedIds([]);
  };

  const openScoreModal = (courtId: number) => {
    const court = courts.find((c) => c.id === courtId);
    if (!court) return;
    setScoringCourt(court);
    setSets([{ a: "", b: "" }]);
  };

  // Derive winner from sets entered so far
  const calcResult = (ss: SetScore[]) => {
    let winsA = 0, winsB = 0;
    const validSets = ss.filter((s) => s.a !== "" && s.b !== "" && !isNaN(+s.a) && !isNaN(+s.b));
    validSets.forEach((s) => { if (+s.a > +s.b) winsA++; else if (+s.b > +s.a) winsB++; });
    return { winsA, winsB, validSets };
  };

  const confirmScore = () => {
    if (!scoringCourt) return;
    const { winsA, winsB, validSets } = calcResult(sets);
    const isDoubles = scoringCourt.players.length === 4;
    const teamA = isDoubles ? scoringCourt.players.slice(0, 2) : [scoringCourt.players[0]];
    const teamB = isDoubles ? scoringCourt.players.slice(2)    : [scoringCourt.players[1]];
    const winnersA = winsA > winsB;
    const totalSets = winsA + winsB;

    // Update player stats
    setPlayerStats((prev) => {
      const next = prev.map((p) => ({ ...p }));
      const upsert = (name: string, won: boolean, pf: number, pa: number, sw: number, sl: number) => {
        const idx = next.findIndex((p) => p.name === name);
        const entry: PlayerStat = idx >= 0 ? next[idx] : {
          name, skill: "Intermediate", wins: 0, losses: 0, matchesPlayed: 0,
          setsWon: 0, setsLost: 0, pointsFor: 0, pointsAgainst: 0,
        };
        entry.matchesPlayed += 1;
        entry.wins   += won ? 1 : 0;
        entry.losses += won ? 0 : 1;
        entry.setsWon    += sw;
        entry.setsLost   += sl;
        entry.pointsFor      += pf;
        entry.pointsAgainst  += pa;
        if (idx >= 0) next[idx] = entry; else next.push(entry);
      };
      const pfA = validSets.reduce((s, x) => s + (+x.a || 0), 0);
      const pfB = validSets.reduce((s, x) => s + (+x.b || 0), 0);
      teamA.forEach((n) => upsert(n, winnersA,  pfA, pfB, winsA, winsB));
      teamB.forEach((n) => upsert(n, !winnersA, pfB, pfA, winsB, winsA));
      return next;
    });

    // Free the court
    setCourts((cs) => cs.map((c) => c.id === scoringCourt.id
      ? { ...c, status: "open", players: [], gamesPlayed: c.gamesPlayed + 1, matchStart: null }
      : c));

    // Re-queue
    if (rrRules.returnToQueue) {
      const newEntries = scoringCourt.players.map((name, i) => {
        const existing = [...queue, ...QUEUE_DATA].find((p) => p.name === name);
        return {
          id: Date.now() + i, name,
          skill: existing?.skill ?? "Intermediate",
          gamesPlayed: (existing?.gamesPlayed ?? 0) + 1,
          waitTime: `~${(queue.length + i + 1) * 4} min`,
          position: queue.length + i + 1,
        };
      });
      setQueue((q) => [...q, ...newEntries].sort((a, b) => a.gamesPlayed - b.gamesPlayed).map((p, i) => ({ ...p, position: i + 1 })));
    }
    setScoringCourt(null);
  };

  const removeFromQueue = (id: number) =>
    setQueue((q) => q.filter((p) => p.id !== id).map((p, i) => ({ ...p, position: i + 1 })));

  const moveUp = (id: number) => {
    setQueue((q) => {
      const idx = q.findIndex((p) => p.id === id);
      if (idx <= 0) return q;
      const next = [...q];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      return next.map((p, i) => ({ ...p, position: i + 1 }));
    });
  };

  const handleCheckIn = () => {
    if (!checkInName.trim()) return;
    const newPlayer = {
      id: Date.now(), name: checkInName.trim(), skill: checkInSkill,
      gamesPlayed: 0, waitTime: `~${(queue.length + 1) * 4} min`,
      position: queue.length + 1,
    };
    setQueue((q) => [...q, newPlayer]);
    setCheckInName("");
    setShowCheckIn(false);
  };

  const skillWarn = selectingFor !== null && rrRules.skillMatch && selectedIds.length === requiredPlayers && (() => {
    const skills = selectedIds.map((id) => queue.find((p) => p.id === id)?.skill);
    return new Set(skills).size > 1;
  })();

  return (
    <div className="flex-1 overflow-auto">
      <TopBar
        title={isAdmin ? "Queue Management" : "Live Queue Board"}
        subtitle={isAdmin && locationNames ? `Managing: ${locationNames.join(" · ")}` : "Real-time court and queue management"}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium">
              <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" /> Live
            </div>
            <Btn variant="secondary" size="sm" onClick={() => setShowSettings(true)}>
              <Settings className="w-3.5 h-3.5" /> Round-Robin Rules
            </Btn>
            <Btn variant="secondary" size="sm" onClick={() => setShowAddCourt(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Court
            </Btn>
            <Btn variant="primary" size="sm" onClick={() => setShowCheckIn(true)}>
              <UserPlus className="w-3.5 h-3.5" /> Check In Player
            </Btn>
          </div>
        }
      />

      <div className="p-8">
        {/* Admin location scope banner */}
        {isAdmin && locationNames && (
          <div className="flex items-center gap-3 mb-4 px-4 py-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs flex-wrap">
            <div className="flex items-center gap-2 text-indigo-700 font-bold">
              <Shield className="w-3.5 h-3.5" />
              {adminName}
              <span className="font-normal text-indigo-500">·</span>
              <span className="text-indigo-500 font-medium">Access restricted to:</span>
            </div>
            {locationNames.map((loc) => (
              <span key={loc} className="flex items-center gap-1 bg-indigo-100 border border-indigo-200 text-indigo-700 px-2.5 py-0.5 rounded-full font-semibold">
                <MapPin className="w-3 h-3" /> {loc}
              </span>
            ))}
            <span className="ml-auto text-indigo-400 text-[10px]">Other locations are not visible to this account.</span>
          </div>
        )}

        {/* Active rule strip */}
        <div className="flex items-center gap-3 mb-6 px-4 py-2.5 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-800 font-medium flex-wrap">
          <span className="font-bold text-teal-700">Active rules:</span>
          <span className="bg-white border border-teal-200 px-2 py-0.5 rounded-md">
            {rrRules.mode === "auto" ? "Auto (fewest games first)" : rrRules.mode === "singles" ? "Singles (2 players)" : "Doubles (4 players)"}
          </span>
          <span className="bg-white border border-teal-200 px-2 py-0.5 rounded-md">
            {rrRules.returnToQueue ? "Re-queue after match" : "Exit after match"}
          </span>
          <span className="bg-white border border-teal-200 px-2 py-0.5 rounded-md">
            Max {rrRules.maxGamesPerSession} games/session
          </span>
          {rrRules.skillMatch && (
            <span className="bg-white border border-teal-200 px-2 py-0.5 rounded-md">Skill matching on</span>
          )}
          <button onClick={() => setShowSettings(true)} className="ml-auto text-teal-600 hover:text-teal-800 underline underline-offset-2">
            Edit rules
          </button>
        </div>

        {/* ── Court Status — horizontal scroll carousel ── */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Court Status</p>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-teal-400" />Open</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400" />In Use</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-300" />Maintenance</span>
              </div>
            </div>
            {courts.length > 3 && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => scrollCourts("left")}
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:text-teal-600 hover:border-teal-300 transition-all shadow-sm"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M9 11L5 7l4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                <button
                  onClick={() => scrollCourts("right")}
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:text-teal-600 hover:border-teal-300 transition-all shadow-sm"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            )}
          </div>
          <div
            ref={courtScrollRef}
            className="flex gap-4 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" }}
          >
            {courts.map((court) => {
              const borderCol = court.status === "in_use" ? "border-amber-200" : court.status === "open" ? "border-teal-200" : "border-slate-200";
              const headBg   = court.status === "in_use" ? "bg-amber-50"  : court.status === "open" ? "bg-teal-50"  : "bg-slate-50";
              const canStart = court.status === "open" && queue.length >= requiredPlayers;
              return (
                <div key={court.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden flex-shrink-0 ${borderCol}`} style={{ width: "clamp(260px, 28vw, 320px)" }}>
                  <div className={`px-5 py-3 flex items-center justify-between ${headBg}`}>
                    <span className="font-bold text-slate-900 text-sm">{court.name}</span>
                    <Badge variant={court.status === "in_use" ? "in_use" : court.status === "open" ? "open" : "maintenance"}>
                      {court.status === "in_use" ? "In Use" : court.status === "open" ? "Open" : "Maintenance"}
                    </Badge>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start gap-4 mb-4">
                      <CourtSVG players={court.players} />
                      <div className="flex-1">
                        {court.status === "in_use" ? (
                          <>
                            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide mb-1.5">
                              {court.players.length === 4 ? "Doubles" : "Singles"} match
                            </p>
                            {court.players.length === 4 ? (
                              <>
                                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">Team A</p>
                                {court.players.slice(0, 2).map((p) => <p key={p} className="text-sm font-semibold text-slate-900 leading-snug">{p}</p>)}
                                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-1.5 mb-0.5">Team B</p>
                                {court.players.slice(2).map((p) => <p key={p} className="text-sm font-semibold text-slate-900 leading-snug">{p}</p>)}
                              </>
                            ) : (
                              court.players.map((p) => <p key={p} className="text-sm font-semibold text-slate-900 leading-snug">{p}</p>)
                            )}
                            {court.matchStart && <p className="text-xs text-slate-400 mt-2 font-mono">Since {court.matchStart}</p>}
                          </>
                        ) : court.status === "open" ? (
                          <p className="text-sm text-slate-400 mt-1">
                            {canStart ? `${requiredPlayers} players ready` : "Waiting for players"}
                          </p>
                        ) : (
                          <p className="text-sm text-red-500 mt-1">Under maintenance</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {court.status === "open" && canStart && (
                        <Btn variant="primary" size="sm" onClick={() => openSelectModal(court.id)} className="flex-1 justify-center">
                          <Zap className="w-3.5 h-3.5" /> Select Players
                        </Btn>
                      )}
                      {court.status === "open" && !canStart && (
                        <div className="flex-1 text-center text-xs text-slate-400 py-2">
                          Need {requiredPlayers} in queue
                        </div>
                      )}
                      {court.status === "in_use" && (
                        <Btn variant="secondary" size="sm" onClick={() => openScoreModal(court.id)} className="flex-1 justify-center">
                          <CheckCircle className="w-3.5 h-3.5" /> End Match
                        </Btn>
                      )}
                      {court.status === "maintenance" && (
                        <Btn variant="outline" size="sm" className="flex-1 justify-center opacity-50 cursor-default" disabled>
                          Unavailable
                        </Btn>
                      )}
                      {isAdmin && court.status !== "maintenance" && (
                        <Btn variant="ghost" size="sm" className="text-slate-400 hover:text-slate-600">
                          <Edit2 className="w-3.5 h-3.5" />
                        </Btn>
                      )}
                      <button
                        onClick={() => setCourts((cs) => cs.filter((c) => c.id !== court.id))}
                        title="Remove court"
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all flex-shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {/* Add Court card */}
            <button
              onClick={() => setShowAddCourt(true)}
              className="flex-shrink-0 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-200 bg-white hover:border-teal-300 hover:bg-teal-50/40 transition-all group cursor-pointer"
              style={{ width: "clamp(260px, 28vw, 320px)", minHeight: "180px" }}
            >
              <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-teal-100 flex items-center justify-center transition-colors">
                <Plus className="w-5 h-5 text-slate-400 group-hover:text-teal-600 transition-colors" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-slate-400 group-hover:text-teal-700 transition-colors">Add Court</p>
                <p className="text-xs text-slate-300 group-hover:text-teal-500 transition-colors mt-0.5">Click to add a new court</p>
              </div>
            </button>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 text-right">
            {courts.length} court{courts.length !== 1 ? "s" : ""}{courts.length > 3 ? " · scroll or use arrows to see all" : ""}
          </p>
        </div>

        {/* ── Queue / Session Rankings tabs (below courts) ── */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          {/* Tab bar */}
          <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-100">
            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab("queue")}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-all
                  ${activeTab === "queue" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                <Users className="w-4 h-4" />
                Queue
                <span className={`text-xs font-mono ml-0.5 ${activeTab === "queue" ? "text-teal-600" : "text-slate-400"}`}>
                  {queue.length}
                </span>
              </button>
              <button
                onClick={() => setActiveTab("rankings")}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-all
                  ${activeTab === "rankings" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                <Trophy className="w-4 h-4" />
                Session Rankings
                <span className={`text-xs font-mono ml-0.5 ${activeTab === "rankings" ? "text-amber-500" : "text-slate-400"}`}>
                  {playerStats.length}
                </span>
              </button>
            </div>
            {activeTab === "queue" && (
              <button
                onClick={() => setShowCheckIn(true)}
                className="flex items-center gap-1.5 text-sm font-bold text-teal-600 hover:text-teal-800 border border-teal-200 bg-teal-50 hover:bg-teal-100 px-3 py-2 rounded-lg transition-all"
              >
                <UserPlus className="w-4 h-4" /> Check In
              </button>
            )}
          </div>

          {/* ── Queue tab content ── */}
          {activeTab === "queue" && (
            <>
              {queue.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <Users className="w-10 h-10 mx-auto mb-3 opacity-25" />
                  <p className="text-sm font-medium">Queue is empty</p>
                  <p className="text-xs mt-1">Check in players to get started</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {queue.map((player) => {
                    const locked = player.gamesPlayed >= rrRules.maxGamesPerSession;
                    return (
                      <div key={player.id} className={`flex items-center gap-4 px-5 py-4 transition-colors
                        ${player.position <= requiredPlayers ? "bg-teal-50/30" : ""}
                        ${locked ? "opacity-50" : "hover:bg-slate-50/50"}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black flex-shrink-0 font-mono
                          ${player.position === 1 ? "bg-teal-600 text-white"
                            : player.position <= requiredPlayers ? "bg-teal-100 text-teal-700"
                            : "bg-slate-100 text-slate-500"}`}>
                          {player.position}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">{player.name}</p>
                            {player.position <= requiredPlayers && !locked && (
                              <span className="text-[10px] font-bold text-teal-600 bg-teal-50 px-1.5 py-0.5 rounded-full border border-teal-200">Next up</span>
                            )}
                            {locked && <span className="text-[10px] font-bold text-red-400 bg-red-50 px-1.5 py-0.5 rounded-full border border-red-200">Limit</span>}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant={player.skill.toLowerCase() as BadgeVariant}>{player.skill}</Badge>
                            <span className="text-xs text-slate-400 font-mono">{player.gamesPlayed} games played</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <div className="text-right hidden sm:block">
                            <p className="text-xs text-slate-500 font-semibold">Est. wait</p>
                            <p className="text-sm font-mono font-bold text-slate-700">{player.waitTime}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            {isAdmin && (
                              <button onClick={() => moveUp(player.id)} title="Move up"
                                className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-teal-500 hover:bg-teal-50 transition-all">
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                  <path d="M5 2L1 7h8L5 2z" fill="currentColor"/>
                                </svg>
                              </button>
                            )}
                            <button onClick={() => removeFromQueue(player.id)}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-400 hover:bg-red-50 transition-all">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {queue.length > 0 && (
                <div className="px-5 py-3 border-t border-slate-50 bg-slate-50/50 flex items-center justify-between">
                  <p className="text-xs text-slate-400">Sorted by fewest games · Top {requiredPlayers} highlighted</p>
                  <span className="text-xs font-bold text-slate-500">{queue.length} waiting</span>
                </div>
              )}
            </>
          )}

          {/* ── Session Rankings tab content ── */}
          {activeTab === "rankings" && (() => {
            const sorted = [...playerStats].sort((a, b) => {
              if (b.wins !== a.wins) return b.wins - a.wins;
              const aPct = a.matchesPlayed ? a.wins / a.matchesPlayed : 0;
              const bPct = b.matchesPlayed ? b.wins / b.matchesPlayed : 0;
              if (Math.abs(bPct - aPct) > 0.001) return bPct - aPct;
              return (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst);
            });
            return (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[640px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider w-12">#</th>
                      <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">Player</th>
                      <th className="text-center px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">MP</th>
                      <th className="text-center px-4 py-3.5 text-xs font-bold text-teal-600 uppercase tracking-wider">W</th>
                      <th className="text-center px-4 py-3.5 text-xs font-bold text-red-400 uppercase tracking-wider">L</th>
                      <th className="text-center px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">Win %</th>
                      <th className="text-center px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">Sets W/L</th>
                      <th className="text-center px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">Pts +/−</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {sorted.map((p, i) => {
                      const winPct = p.matchesPlayed ? Math.round((p.wins / p.matchesPlayed) * 100) : 0;
                      const ptsDiff = p.pointsFor - p.pointsAgainst;
                      const avatarBg = i === 0 ? "linear-gradient(135deg,#f59e0b,#d97706)"
                        : i === 1 ? "linear-gradient(135deg,#94a3b8,#64748b)"
                        : i === 2 ? "linear-gradient(135deg,#b45309,#92400e)"
                        : "linear-gradient(135deg,#0d9488,#0891b2)";
                      return (
                        <tr key={p.name} className={`hover:bg-slate-50/60 transition-colors ${i < 3 ? "bg-amber-50/25" : ""}`}>
                          <td className="px-5 py-4 text-center">
                            {i === 0 ? <span className="text-lg">🥇</span>
                              : i === 1 ? <span className="text-lg">🥈</span>
                              : i === 2 ? <span className="text-lg">🥉</span>
                              : <span className="text-sm font-bold text-slate-400 font-mono">{i + 1}</span>}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-white flex-shrink-0"
                                style={{ background: avatarBg }}>
                                {p.name.split(" ").map((n) => n[0]).join("")}
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900">{p.name}</p>
                                <Badge variant={p.skill.toLowerCase() as BadgeVariant}>{p.skill}</Badge>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-center font-mono text-slate-600">{p.matchesPlayed}</td>
                          <td className="px-4 py-4 text-center font-mono font-bold text-teal-600 text-base">{p.wins}</td>
                          <td className="px-4 py-4 text-center font-mono font-bold text-red-400 text-base">{p.losses}</td>
                          <td className="px-4 py-4 text-center">
                            <div className="flex flex-col items-center gap-1.5">
                              <span className="font-mono text-sm font-bold text-slate-900">{winPct}%</span>
                              <div className="h-1.5 w-16 bg-slate-100 rounded-full overflow-hidden">
                                <div className={`h-full rounded-full ${i === 0 ? "bg-amber-400" : "bg-teal-500"}`} style={{ width: `${winPct}%` }} />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-center font-mono">
                            <span className="text-teal-600 font-bold">{p.setsWon}</span>
                            <span className="text-slate-300 mx-1">/</span>
                            <span className="text-red-400 font-bold">{p.setsLost}</span>
                          </td>
                          <td className="px-4 py-4 text-center font-mono">
                            <span className={`font-bold text-base ${ptsDiff >= 0 ? "text-teal-600" : "text-red-400"}`}>
                              {ptsDiff >= 0 ? "+" : ""}{ptsDiff}
                            </span>
                            <p className="text-[10px] text-slate-400 mt-0.5">{p.pointsFor}–{p.pointsAgainst}</p>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="px-5 py-3 border-t border-slate-50 bg-slate-50/50 text-xs text-slate-400 text-center">
                  Sorted by wins · win % · point differential · updates live as matches end
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* ── Score Entry Modal ── */}
      {scoringCourt && (() => {
        const isDoubles = scoringCourt.players.length === 4;
        const teamA = isDoubles ? scoringCourt.players.slice(0, 2) : [scoringCourt.players[0]];
        const teamB = isDoubles ? scoringCourt.players.slice(2)    : [scoringCourt.players[1]];
        const { winsA, winsB, validSets } = calcResult(sets);
        const allFilled = sets.every((s) => s.a !== "" && s.b !== "" && !isNaN(+s.a) && !isNaN(+s.b));
        const totalSets = winsA + winsB;
        const winner = allFilled && totalSets > 0
          ? (winsA > winsB ? teamA.join(" & ") : winsB > winsA ? teamB.join(" & ") : null)
          : null;
        const canAddSet = sets.length < 3 && winsA < 2 && winsB < 2;
        const canSubmit = allFilled && totalSets >= 1;
        return (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setScoringCourt(null)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
              {/* Header */}
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Record Match Score</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{scoringCourt.name} · {isDoubles ? "Doubles" : "Singles"}</p>
                </div>
                <button onClick={() => setScoringCourt(null)} className="text-slate-300 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>

              <div className="px-6 py-5 space-y-5">
                {/* Teams */}
                <div className="grid grid-cols-2 gap-3">
                  {[{ label: "Side A", names: teamA, wins: winsA, color: "teal" },
                    { label: "Side B", names: teamB, wins: winsB, color: "indigo" }].map(({ label, names, wins, color }) => (
                    <div key={label} className={`rounded-xl p-3.5 border ${wins > winsB && color === "teal" ? "border-teal-300 bg-teal-50" : wins > winsA && color === "indigo" ? "border-indigo-300 bg-indigo-50" : "border-slate-100 bg-slate-50"}`}>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">{label}</p>
                      {names.map((n) => (
                        <div key={n} className="flex items-center gap-2 mb-1">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white flex-shrink-0`}
                            style={{ background: color === "teal" ? "linear-gradient(135deg,#0d9488,#0891b2)" : "linear-gradient(135deg,#6366f1,#4f46e5)" }}>
                            {n.split(" ").map((x) => x[0]).join("")}
                          </div>
                          <span className="text-sm font-semibold text-slate-900 truncate">{n}</span>
                        </div>
                      ))}
                      <div className="mt-2 pt-2 border-t border-slate-200/60">
                        <span className="text-xs text-slate-500">Sets won: </span>
                        <span className={`text-sm font-black font-mono ${color === "teal" ? "text-teal-600" : "text-indigo-600"}`}>{wins}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Set scores */}
                <div>
                  <p className="text-sm font-bold text-slate-900 mb-3">Set Scores <span className="text-slate-400 font-normal text-xs">(games to 21)</span></p>
                  <div className="space-y-2.5">
                    {sets.map((set, i) => {
                      const aNum = +set.a, bNum = +set.b;
                      const valid = set.a !== "" && set.b !== "" && !isNaN(aNum) && !isNaN(bNum);
                      const setWinner = valid ? (aNum > bNum ? "A" : bNum > aNum ? "B" : null) : null;
                      return (
                        <div key={i} className="flex items-center gap-3">
                          <span className="text-xs font-bold text-slate-400 w-10 flex-shrink-0">Set {i + 1}</span>
                          {/* Score A */}
                          <div className="flex items-center gap-2 flex-1">
                            <input
                              type="number" min={0} max={30} value={set.a}
                              onChange={(e) => setSets((ss) => ss.map((s, j) => j === i ? { ...s, a: e.target.value } : s))}
                              placeholder="0"
                              className={`w-16 text-center px-2 py-2 rounded-lg border text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all
                                ${setWinner === "A" ? "border-teal-400 bg-teal-50 text-teal-700" : "border-slate-200 bg-white text-slate-900"}`}
                            />
                            <span className="text-slate-300 font-bold">—</span>
                            <input
                              type="number" min={0} max={30} value={set.b}
                              onChange={(e) => setSets((ss) => ss.map((s, j) => j === i ? { ...s, b: e.target.value } : s))}
                              placeholder="0"
                              className={`w-16 text-center px-2 py-2 rounded-lg border text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all
                                ${setWinner === "B" ? "border-indigo-400 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-900"}`}
                            />
                          </div>
                          {/* Set result badge */}
                          <div className="flex-shrink-0">
                            {setWinner === "A" && <span className="text-xs font-bold text-teal-600 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full whitespace-nowrap">Side A wins</span>}
                            {setWinner === "B" && <span className="text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full whitespace-nowrap">Side B wins</span>}
                          </div>
                          {/* Remove set button */}
                          {sets.length > 1 && (
                            <button onClick={() => setSets((ss) => ss.filter((_, j) => j !== i))}
                              className="text-slate-200 hover:text-red-400 transition-colors flex-shrink-0">
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {canAddSet && (
                    <button
                      onClick={() => setSets((ss) => [...ss, { a: "", b: "" }])}
                      className="mt-3 text-xs font-semibold text-teal-600 hover:text-teal-800 flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Set {sets.length + 1}
                    </button>
                  )}
                </div>

                {/* Result summary */}
                {winner && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3">
                    <Trophy className="w-5 h-5 text-amber-500 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-amber-800">
                        {winner} {winsA > winsB ? "(Side A)" : "(Side B)"} wins the match
                      </p>
                      <p className="text-xs text-amber-600 mt-0.5">
                        {winsA}–{winsB} sets · {validSets.map((s) => `${s.a}–${s.b}`).join(", ")}
                      </p>
                    </div>
                  </div>
                )}
                {allFilled && !winner && totalSets > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-500 font-medium">
                    Tied {winsA}–{winsB} — add a deciding set
                  </div>
                )}
              </div>

              <div className="px-6 pb-5 flex gap-3 border-t border-slate-100 pt-4">
                <Btn variant="secondary" onClick={() => setScoringCourt(null)} className="flex-1 justify-center">Cancel</Btn>
                <Btn variant="primary" onClick={confirmScore} disabled={!canSubmit} className="flex-1 justify-center">
                  <CheckCircle className="w-4 h-4" /> Confirm & End Match
                </Btn>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Player Selection Modal ── */}
      {selectingFor !== null && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectingFor(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Select Players — {courts.find((c) => c.id === selectingFor)?.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Choose {requiredPlayers} players · {selectedIds.length}/{requiredPlayers} selected
                  </p>
                </div>
                <button onClick={() => setSelectingFor(null)} className="text-slate-300 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>
              {/* Mode toggle */}
              <div className="flex gap-1.5 mt-4">
                {(["singles","doubles"] as const).map((m) => (
                  <button
                    key={m} onClick={() => { setRrRules((r) => ({ ...r, mode: m })); setSelectedIds([]); }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg capitalize transition-all
                      ${rrRules.mode === m ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}
                  >
                    {m} ({m === "singles" ? "2p" : "4p"})
                  </button>
                ))}
              </div>
            </div>

            {skillWarn && (
              <div className="mx-4 mt-3 flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                Skill levels differ — mixed match
              </div>
            )}

            <div className="px-2 py-3 max-h-72 overflow-y-auto">
              {queue.map((player) => {
                const checked = selectedIds.includes(player.id);
                const disabled = !checked && selectedIds.length >= requiredPlayers;
                const locked = player.gamesPlayed >= rrRules.maxGamesPerSession;
                return (
                  <button
                    key={player.id}
                    onClick={() => !locked && toggleSelect(player.id)}
                    disabled={disabled || locked}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left mb-0.5
                      ${checked ? "bg-teal-50 border border-teal-200" : "hover:bg-slate-50 border border-transparent"}
                      ${(disabled || locked) ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    {/* Checkbox */}
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all
                      ${checked ? "bg-teal-600 border-teal-600" : "border-slate-300"}`}>
                      {checked && <CheckCircle className="w-3 h-3 text-white" />}
                    </div>
                    {/* Position badge */}
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black font-mono flex-shrink-0
                      ${player.position === 1 ? "bg-teal-600 text-white" : player.position <= requiredPlayers ? "bg-teal-100 text-teal-700" : "bg-slate-100 text-slate-500"}`}>
                      {player.position}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{player.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant={player.skill.toLowerCase() as BadgeVariant}>{player.skill}</Badge>
                        <span className="text-xs text-slate-400 font-mono">{player.gamesPlayed}g</span>
                        {locked && <span className="text-[10px] font-bold text-red-400">Session limit</span>}
                      </div>
                    </div>
                    {checked && (
                      <span className="text-xs font-bold text-teal-600 flex-shrink-0">
                        #{selectedIds.indexOf(player.id) + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex gap-3">
              <Btn variant="secondary" onClick={() => setSelectingFor(null)} className="flex-1 justify-center">Cancel</Btn>
              <Btn
                variant="primary"
                onClick={confirmMatch}
                disabled={selectedIds.length !== requiredPlayers}
                className="flex-1 justify-center"
              >
                <Zap className="w-4 h-4" /> Start Match
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* ── Round-Robin Settings Modal ── */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Round-Robin Rules</h3>
                <p className="text-xs text-slate-400 mt-0.5">Controls how the queue and matches work</p>
              </div>
              <button onClick={() => setShowSettings(false)} className="text-slate-300 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 py-5 space-y-5">
              {/* Match format */}
              <div>
                <p className="text-sm font-bold text-slate-900 mb-2">Match Format</p>
                <div className="flex gap-2">
                  {(["singles","doubles","auto"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setRrRules((r) => ({ ...r, mode: m }))}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg capitalize transition-all
                        ${rrRules.mode === m ? "bg-teal-600 text-white shadow-sm" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}
                    >
                      {m === "auto" ? "Auto" : m === "singles" ? "Singles\n2p" : "Doubles\n4p"}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-400 mt-1.5">
                  {rrRules.mode === "auto" ? "Assign fewest-games players automatically" : rrRules.mode === "singles" ? "2 players per court — choose from queue" : "4 players per court — choose from queue"}
                </p>
              </div>
              {/* Toggle rows */}
              {[
                { key: "returnToQueue", label: "Re-queue after match", desc: "Players return to the queue when their match ends (sorted by fewest games)" },
                { key: "skillMatch",    label: "Skill-level warning",  desc: "Show a warning when selected players have mismatched skill levels" },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{label}</p>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{desc}</p>
                  </div>
                  <button
                    onClick={() => setRrRules((r) => ({ ...r, [key]: !r[key as keyof typeof r] }))}
                    className={`relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0 mt-0.5 ${rrRules[key as keyof typeof rrRules] ? "bg-teal-500" : "bg-slate-200"}`}
                  >
                    <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-200 ${rrRules[key as keyof typeof rrRules] ? "left-5" : "left-1"}`} />
                  </button>
                </div>
              ))}
              {/* Max games */}
              <div>
                <p className="text-sm font-bold text-slate-900 mb-2">
                  Max games per session: <span className="text-teal-600 font-mono">{rrRules.maxGamesPerSession}</span>
                </p>
                <input
                  type="range" min={1} max={8} value={rrRules.maxGamesPerSession}
                  onChange={(e) => setRrRules((r) => ({ ...r, maxGamesPerSession: +e.target.value }))}
                  className="w-full accent-teal-600"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-0.5"><span>1</span><span>8</span></div>
              </div>
            </div>
            <div className="px-6 pb-5">
              <Btn variant="primary" onClick={() => setShowSettings(false)} className="w-full justify-center">
                <CheckCircle className="w-4 h-4" /> Apply Rules
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* ── Add Court Modal ── */}
      {showAddCourt && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowAddCourt(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Add Court</h3>
                <p className="text-xs text-slate-400 mt-0.5">Add a new court to this session</p>
              </div>
              <button onClick={() => setShowAddCourt(false)} className="text-slate-300 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <Field
                label="Court Name"
                value={newCourtName}
                onChange={setNewCourtName}
                placeholder={`e.g. Court ${courts.length + 1}`}
              />
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-slate-700">Initial Status</label>
                <div className="flex gap-3">
                  {(["open", "maintenance"] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setNewCourtStatus(s)}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-semibold transition-all
                        ${newCourtStatus === s
                          ? s === "open"
                            ? "border-teal-400 bg-teal-50 text-teal-700"
                            : "border-red-300 bg-red-50 text-red-600"
                          : "border-slate-200 text-slate-500 hover:border-slate-300"}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${s === "open" ? "bg-teal-400" : "bg-red-400"}`} />
                      {s === "open" ? "Open" : "Maintenance"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-3.5 text-xs text-slate-500 border border-slate-100">
                Will appear as <span className="font-bold text-slate-900">Court #{courts.length + 1}</span> in the carousel
              </div>
            </div>
            <div className="px-6 pb-5 flex gap-3">
              <Btn variant="secondary" onClick={() => setShowAddCourt(false)} className="flex-1 justify-center">Cancel</Btn>
              <Btn variant="primary" onClick={handleAddCourt} disabled={!newCourtName.trim()} className="flex-1 justify-center">
                <Plus className="w-4 h-4" /> Add Court
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* ── Check-In Modal ── */}
      {showCheckIn && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowCheckIn(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Check In Player</h3>
                <p className="text-xs text-slate-400 mt-0.5">Add a player to the queue</p>
              </div>
              <button onClick={() => setShowCheckIn(false)} className="text-slate-300 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <Field label="Player Name" value={checkInName} onChange={setCheckInName} placeholder="Search or enter name…" />
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-slate-700">Skill Level</label>
                <select value={checkInSkill} onChange={(e) => setCheckInSkill(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all">
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
              <div className="bg-slate-50 rounded-xl p-3.5 text-xs text-slate-500 border border-slate-100">
                Will join at position <span className="font-bold text-slate-900">#{queue.length + 1}</span> · Est. wait <span className="font-bold text-slate-900">~{(queue.length + 1) * 4} min</span>
              </div>
            </div>
            <div className="px-6 pb-5 flex gap-3">
              <Btn variant="secondary" onClick={() => setShowCheckIn(false)} className="flex-1 justify-center">Cancel</Btn>
              <Btn variant="primary" onClick={handleCheckIn} disabled={!checkInName.trim()} className="flex-1 justify-center">
                <UserPlus className="w-4 h-4" /> Add to Queue
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Admin: Overview ──────────────────────────────────────────────────────────

function AdminOverview({ adminName, locationNames }: { adminName?: string; locationNames?: string[] }) {
  return (
    <div className="flex-1 overflow-auto">
      <TopBar
        title="Admin Dashboard"
        subtitle={locationNames ? `Managing: ${locationNames.map((l) => `Shuttlers — ${l}`).join(" · ")}` : "Shuttlers — Downtown"}
        actions={
          <div className="flex gap-2">
            <Btn variant="secondary" size="sm"><RefreshCw className="w-3.5 h-3.5" /> Refresh</Btn>
            <Btn variant="primary" size="sm"><Plus className="w-3.5 h-3.5" /> Add Member</Btn>
          </div>
        }
      />
      <div className="p-8 max-w-6xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Today's Bookings" value="38" sub="6 cancelled" icon={Calendar} />
          <StatCard label="Active Queue" value="7" sub="Avg wait 12 min" icon={Activity} accent />
          <StatCard label="Courts In Use" value="3/4" sub="1 under maintenance" icon={Layers} />
          <StatCard label="Total Members" value="89" sub="12 new this month" icon={Users} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-900 mb-1">Weekly Activity</h3>
            <p className="text-xs text-slate-400 mb-5">Bookings vs games played</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart id="admin-weekly" data={WEEKLY_CHART} barSize={20} barGap={4}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis hide />
                <Tooltip contentStyle={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "12px" }} cursor={{ fill: "#f8fafc" }} />
                <Bar key="admin-bookings" dataKey="bookings" fill="#0d9488" radius={[3,3,0,0]} name="Bookings" />
                <Bar key="admin-games" dataKey="games" fill="#f59e0b" radius={[3,3,0,0]} name="Games" />
              </BarChart>
            </ResponsiveContainer>
            <div className="flex gap-5 mt-2">
              {[["#0d9488","Bookings"],["#f59e0b","Games"]].map(([c,l]) => (
                <div key={l} className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="w-3 h-3 rounded-sm inline-block" style={{ background: c }} />{l}
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-900 mb-5">Court Utilization</h3>
            <div className="space-y-4">
              {COURT_UTIL.map(({ court, pct }) => (
                <div key={court}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-slate-700 font-medium text-xs">{court}</span>
                    <span className="text-slate-500 font-mono text-xs">{pct === 0 ? "Maint." : `${pct}%`}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${pct === 0 ? "bg-red-300" : "bg-teal-500"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-5 border-t border-slate-50">
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide mb-3">Today at a glance</p>
              {[["Next open slot","7:00 PM, Court 2"],["Peak hour","5:00 – 7:00 PM"],["Avg session","52 min"]].map(([k,v]) => (
                <div key={k} className="flex justify-between items-center py-1.5">
                  <span className="text-xs text-slate-500">{k}</span>
                  <span className="text-xs font-semibold text-slate-900">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Admin: Schedule ──────────────────────────────────────────────────────────

function AdminSchedule() {
  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Today's Reservations" subtitle="Full schedule — Shuttlers Downtown, Jul 15" />
      <div className="p-8">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider w-28 sticky left-0 bg-slate-50">Time</th>
                  {[1,2,3,4].map((c) => (
                    <th key={c} className="px-4 py-3.5 text-center text-xs font-bold text-slate-600">Court {c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TIME_SLOTS.map((time, i) => {
                  const row = ADMIN_SCHEDULE[time];
                  return (
                    <tr key={time} className={i % 2 === 0 ? "" : "bg-slate-50/30"}>
                      <td className="px-5 py-2.5 text-xs font-mono text-slate-400 sticky left-0 bg-inherit border-r border-slate-50 whitespace-nowrap">
                        {time}
                      </td>
                      {[1,2,3,4].map((court) => {
                        const name = row?.[court] ?? null;
                        return (
                          <td key={court} className="px-3 py-2 text-center">
                            {name ? (
                              <div className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-teal-50 border border-teal-200 rounded-lg">
                                <span className="text-xs font-semibold text-teal-800 truncate max-w-[90px]">{name}</span>
                                <button className="text-teal-400 hover:text-red-400 transition-colors flex-shrink-0"><X className="w-3 h-3" /></button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-200">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Admin: Courts ────────────────────────────────────────────────────────────

function AdminCourts() {
  const [courts, setCourts] = useState(COURTS_DATA);
  const toggle = (id: number) => setCourts((cs) => cs.map((c) =>
    c.id === id ? { ...c, status: c.status === "maintenance" ? "open" : "maintenance" } : c
  ));
  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Courts" subtitle="Manage court availability" actions={<Btn variant="primary" size="sm"><Plus className="w-3.5 h-3.5" /> Add Court</Btn>} />
      <div className="p-8 max-w-4xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {courts.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-slate-900">{c.name}</span>
                <Badge variant={c.status === "in_use" ? "in_use" : c.status === "open" ? "open" : "maintenance"}>
                  {c.status === "in_use" ? "In Use" : c.status === "open" ? "Open" : "Maintenance"}
                </Badge>
              </div>
              <p className="text-sm text-slate-500 mb-4">
                {c.status === "in_use" ? c.players.join(" vs ") : c.status === "open" ? "Available for booking" : "Closed for maintenance"}
              </p>
              <div className="flex gap-2">
                <Btn variant="secondary" size="sm"><Edit2 className="w-3.5 h-3.5" /> Edit</Btn>
                <Btn
                  variant={c.status === "maintenance" ? "primary" : "ghost"}
                  size="sm"
                  className={c.status !== "maintenance" ? "text-red-500 hover:bg-red-50" : ""}
                  onClick={() => toggle(c.id)}
                  disabled={c.status === "in_use"}
                >
                  {c.status === "maintenance" ? "Reopen" : "Close"}
                </Btn>
              </div>
            </div>
          ))}
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-5 flex items-center justify-center min-h-[160px]">
            <button className="flex flex-col items-center gap-2 text-slate-400 hover:text-teal-600 transition-colors">
              <Plus className="w-6 h-6" />
              <span className="text-sm font-semibold">Add Court</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Admin: Members ───────────────────────────────────────────────────────────

function AdminMembers() {
  const [members, setMembers] = useState(MEMBERS_DATA);
  const [search, setSearch] = useState("");
  const filtered = members.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()) || m.email.toLowerCase().includes(search.toLowerCase())
  );
  const toggleStatus = (id: number) => setMembers((ms) => ms.map((m) =>
    m.id === id ? { ...m, status: m.status === "active" ? "suspended" : "active" } : m
  ));
  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Members" subtitle={`${members.length} total members`} actions={<Btn variant="primary" size="sm"><UserPlus className="w-3.5 h-3.5" /> Invite Member</Btn>} />
      <div className="p-8">
        <div className="mb-4">
          <Field placeholder="Search by name or email…" value={search} onChange={setSearch} className="max-w-sm" />
        </div>
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {["Member","Skill","Games","Joined","Status",""].map((h) => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-teal-50 rounded-full flex items-center justify-center text-xs font-bold text-teal-600 flex-shrink-0">
                          {m.name.split(" ").map((n) => n[0]).join("")}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{m.name}</p>
                          <p className="text-xs text-slate-400">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={m.skill.toLowerCase() as BadgeVariant}>{m.skill}</Badge>
                    </td>
                    <td className="px-5 py-4 font-mono text-slate-900 font-semibold">{m.games}</td>
                    <td className="px-5 py-4 text-slate-500 text-sm">{m.joined}</td>
                    <td className="px-5 py-4">
                      <Badge variant={m.status === "active" ? "active" : "suspended"}>
                        {m.status.charAt(0).toUpperCase() + m.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 justify-end">
                        <Btn variant="ghost" size="sm"><Edit2 className="w-3.5 h-3.5" /></Btn>
                        <Btn variant="ghost" size="sm" onClick={() => toggleStatus(m.id)}
                          className={m.status === "active" ? "text-red-400 hover:bg-red-50" : "text-teal-500 hover:bg-teal-50"}>
                          {m.status === "active" ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                        </Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Superadmin: Overview ─────────────────────────────────────────────────────

function SuperOverview() {
  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Network Overview" subtitle="All Locations — Superadmin"
        actions={
          <div className="flex gap-2">
            <Btn variant="secondary" size="sm"><MapPin className="w-3.5 h-3.5" /> Add Location</Btn>
            <Btn variant="primary" size="sm"><UserPlus className="w-3.5 h-3.5" /> Invite Admin</Btn>
          </div>
        }
      />
      <div className="p-8 max-w-6xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Locations" value="4" sub="3 active, 1 closed" icon={MapPin} />
          <StatCard label="Total Members" value="1,082" sub="+47 this month" icon={Users} accent />
          <StatCard label="Network Courts" value="22" sub="Across all venues" icon={Layers} />
          <StatCard label="Games Today" value="152" sub="All venues combined" icon={Activity} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {LOCATIONS_DATA.map((loc) => (
            <div key={loc.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-teal-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{loc.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{loc.courts} courts · {loc.members} members</p>
                  </div>
                </div>
                <Badge variant={loc.status === "open" ? "open" : "maintenance"}>{loc.status === "open" ? "Open" : "Closed"}</Badge>
              </div>
              <div className="flex items-center gap-3 pt-3.5 border-t border-slate-50">
                <span className="text-2xl font-black font-mono text-slate-900">{loc.active}</span>
                <span className="text-xs text-slate-400">players active today</span>
                <div className="ml-auto h-2 w-24 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-teal-400 rounded-full" style={{ width: `${Math.round((loc.active / loc.members) * 100)}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Superadmin: Locations ────────────────────────────────────────────────────

function SuperLocations() {
  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Locations" subtitle="Manage all venues" actions={<Btn variant="primary" size="sm"><Plus className="w-3.5 h-3.5" /> Add Location</Btn>} />
      <div className="p-8 max-w-3xl space-y-3">
        {LOCATIONS_DATA.map((loc) => (
          <div key={loc.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-teal-50 rounded-lg flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-teal-600" />
                </div>
                <div>
                  <p className="font-bold text-slate-900">{loc.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{loc.courts} courts · {loc.members} members</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={loc.status === "open" ? "open" : "maintenance"}>{loc.status === "open" ? "Open" : "Closed"}</Badge>
                <Btn variant="secondary" size="sm"><Edit2 className="w-3.5 h-3.5" /> Edit</Btn>
                <Btn variant="ghost" size="sm" className="text-red-400 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5" /></Btn>
              </div>
            </div>
          </div>
        ))}
        <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-6 flex items-center justify-center">
          <button className="flex items-center gap-2 text-slate-400 hover:text-teal-600 transition-colors text-sm font-semibold">
            <Plus className="w-4 h-4" /> Add New Location
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Superadmin: Analytics ────────────────────────────────────────────────────

function SuperAnalytics() {
  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Analytics" subtitle="Cross-location performance" />
      <div className="p-8 max-w-5xl space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[["Total Bookings (Jul)","2,847","+18% MoM",false],["Games Played (Jul)","6,412","+22% MoM",true],["Avg Utilization","74%","Across all courts",false],["Busiest Venue","Eastpark","62 players today",false]].map(([l,v,s,a]) => (
            <StatCard key={l as string} label={l as string} value={v as string} sub={s as string} accent={a as boolean} />
          ))}
        </div>
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-bold text-slate-900 mb-1">Monthly Games by Location</h3>
          <p className="text-xs text-slate-400 mb-6">Games tracked across all venues, Jan – Jul 2025</p>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart id="super-location-line" data={LOCATION_CHART}>
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip contentStyle={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "12px" }} />
              <Line key="line-downtown" type="monotone" dataKey="downtown" stroke="#0d9488" strokeWidth={2.5} dot={false} name="Downtown" />
              <Line key="line-westside" type="monotone" dataKey="westside" stroke="#6366f1" strokeWidth={2.5} dot={false} name="Westside" />
              <Line key="line-eastpark" type="monotone" dataKey="eastpark" stroke="#f59e0b" strokeWidth={2.5} dot={false} name="Eastpark" />
              <Line key="line-north" type="monotone" dataKey="north" stroke="#94a3b8" strokeWidth={2} dot={false} strokeDasharray="5 3" name="North Hub" />
            </LineChart>
          </ResponsiveContainer>
          <div className="flex gap-6 mt-3">
            {[["#0d9488","Downtown"],["#6366f1","Westside"],["#f59e0b","Eastpark"],["#94a3b8","North Hub"]].map(([c,l]) => (
              <div key={l} className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="w-4 h-0.5 inline-block rounded-full" style={{ background: c }} />{l}
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-bold text-slate-900 mb-1">Bookings by Day of Week</h3>
          <p className="text-xs text-slate-400 mb-6">Average across all venues — last 30 days</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart id="super-weekly" data={WEEKLY_CHART} barSize={32}>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis hide />
              <Tooltip contentStyle={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "12px" }} cursor={{ fill: "#f8fafc" }} />
              <Bar key="super-bookings" dataKey="bookings" fill="#0d9488" radius={[4,4,0,0]} name="Bookings" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ─── Superadmin: Admin Manager ────────────────────────────────────────────────

function SuperAdmins() {
  const [admins, setAdmins] = useState(ADMINS_DATA);
  const toggleStatus = (id: number) => setAdmins((as) => as.map((a) =>
    a.id === id ? { ...a, status: a.status === "active" ? "inactive" : "active" } : a
  ));
  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Admin Manager" subtitle="Invite and manage club admins" actions={<Btn variant="primary" size="sm"><UserPlus className="w-3.5 h-3.5" /> Invite Admin</Btn>} />
      <div className="p-8">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {["Admin","Assigned Locations","Status",""].map((h) => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {admins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-indigo-50 rounded-full flex items-center justify-center text-xs font-bold text-indigo-600 flex-shrink-0">
                          {admin.name.split(" ").map((n) => n[0]).join("")}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{admin.name}</p>
                          <p className="text-xs text-slate-400">{admin.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {admin.locations.map((l) => (
                          <span key={l} className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded-md font-medium">{l}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={admin.status === "active" ? "active" : "suspended"}>
                        {admin.status.charAt(0).toUpperCase() + admin.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 justify-end">
                        <Btn variant="ghost" size="sm"><Edit2 className="w-3.5 h-3.5" /></Btn>
                        <Btn variant="ghost" size="sm" onClick={() => toggleStatus(admin.id)}
                          className={admin.status === "active" ? "text-red-400 hover:bg-red-50" : "text-teal-500 hover:bg-teal-50"}>
                          {admin.status === "active" ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                        </Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Superadmin: Settings ─────────────────────────────────────────────────────

function SuperSettings() {
  const SETTINGS = [
    { label: "Session Rules", desc: "Default game duration and max games per session", value: "45 min per game · Max 4 games" },
    { label: "Cancellation Policy", desc: "Hours of advance notice required to cancel without penalty", value: "2 hours advance notice" },
    { label: "Queue Priority", desc: "How players are ranked in the waiting queue", value: "Fewest games this session" },
    { label: "Booking Window", desc: "How many days ahead players can reserve courts", value: "7 days in advance" },
    { label: "Session Check-In", desc: "When players can check in for the queue", value: "30 min before venue opens" },
    { label: "Skill Matching", desc: "Queue pairing preference for mixed skill levels", value: "Enabled — warn on mismatch" },
  ];
  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Global Settings" subtitle="Rules applied across all locations" />
      <div className="p-8 max-w-2xl space-y-3">
        {SETTINGS.map(({ label, desc, value }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 flex items-center justify-between gap-4">
            <div>
              <p className="font-bold text-slate-900">{label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
              <p className="text-sm text-teal-600 font-semibold mt-2">{value}</p>
            </div>
            <Btn variant="secondary" size="sm" className="flex-shrink-0"><Edit2 className="w-3.5 h-3.5" /> Edit</Btn>
          </div>
        ))}
        <div className="bg-red-50 border border-red-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-red-700">Danger Zone</p>
              <p className="text-xs text-red-500 mt-0.5 mb-3">These actions affect all locations and cannot be undone.</p>
              <div className="flex gap-2 flex-wrap">
                <Btn variant="destructive" size="sm">Reset All Queues</Btn>
                <Btn variant="ghost" size="sm" className="text-red-500 hover:bg-red-100">Export All Data</Btn>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Player: Profile ─────────────────────────────────────────────────────────

function PlayerProfile() {
  const [tab, setTab] = useState<"info" | "security" | "notifications">("info");
  const [saved, setSaved] = useState(false);

  // Info fields
  const [name, setName] = useState("Marcus L.");
  const [email, setEmail] = useState("marcus@example.com");
  const [phone, setPhone] = useState("+1 (555) 204-8821");
  const [skill, setSkill] = useState("advanced");
  const [bio, setBio] = useState("Playing badminton competitively for 6 years. Mostly doubles but enjoy mixed singles. Looking for strong intermediate/advanced partners.");

  // Security fields
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  // Notification prefs
  const [notifs, setNotifs] = useState({
    bookingConfirm: true,
    bookingReminder: true,
    queueReady: true,
    queuePosition: false,
    weeklyDigest: true,
    promos: false,
  });

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const toggleNotif = (key: keyof typeof notifs) =>
    setNotifs((n) => ({ ...n, [key]: !n[key] }));

  const NOTIF_OPTIONS = [
    { key: "bookingConfirm",    label: "Booking confirmations",      desc: "When a court reservation is confirmed or cancelled" },
    { key: "bookingReminder",   label: "Booking reminders",          desc: "1 hour before your reserved court time" },
    { key: "queueReady",        label: "Court ready alerts",         desc: "When it's your turn in the queue" },
    { key: "queuePosition",     label: "Queue position updates",     desc: "When your queue position changes" },
    { key: "weeklyDigest",      label: "Weekly stats digest",        desc: "A summary of your games and activity each week" },
    { key: "promos",            label: "Club news & events",         desc: "Announcements, tournaments, and club updates" },
  ] as const;

  return (
    <div className="flex-1 overflow-auto">
      <TopBar
        title="My Profile"
        subtitle="Manage your account details and preferences"
        actions={
          <Btn variant="primary" onClick={handleSave}>
            {saved ? <><CheckCircle className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> Save changes</>}
          </Btn>
        }
      />

      <div className="p-8 max-w-4xl">
        {/* Profile hero card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm mb-6 overflow-hidden">
          {/* Cover strip */}
          <div className="h-16 relative" style={{ background: "linear-gradient(135deg, #0f172a 0%, #0d9488 60%, #0891b2 100%)" }}>
            <svg className="absolute inset-0 w-full h-full opacity-10" preserveAspectRatio="xMidYMid slice">
              <defs>
                <pattern id="pc" x="0" y="0" width="300" height="120" patternUnits="userSpaceOnUse">
                  <rect x="20" y="10" width="260" height="100" rx="2" fill="none" stroke="white" strokeWidth="1.5" />
                  <line x1="150" y1="10" x2="150" y2="110" stroke="white" strokeWidth="1.5" strokeDasharray="4 3" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#pc)" />
            </svg>
          </div>

          <div className="px-7 pb-6">
            {/* Avatar row — only the avatar div pulls up into the banner */}
            <div className="flex items-start gap-5 mb-5">
              <div className="relative group flex-shrink-0 -mt-9">
                <div className="rounded-2xl border-4 border-white shadow-md flex items-center justify-center text-2xl font-black text-white"
                  style={{ background: "linear-gradient(135deg, #0d9488, #0891b2)", width: "72px", height: "72px" }}>
                  ML
                </div>
                <button className="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Camera className="w-5 h-5 text-white" />
                </button>
              </div>
              <div className="pt-2">
                <h2 className="text-lg font-extrabold text-slate-900 leading-none">{name}</h2>
                <div className="flex items-center gap-2 mt-1.5">
                  <Badge variant={skill as "advanced" | "intermediate" | "beginner"}>
                    {skill.charAt(0).toUpperCase() + skill.slice(1)}
                  </Badge>
                  <span className="text-xs text-slate-400">Member since Jan 2024</span>
                </div>
              </div>
              <div className="ml-auto pt-2 hidden sm:flex items-center gap-6">
                {[["142", "Games"], ["67%", "Win rate"], ["#7", "Ranking"]].map(([v, l]) => (
                  <div key={l} className="text-center">
                    <p className="text-xl font-bold font-mono text-slate-900">{v}</p>
                    <p className="text-xs text-slate-400">{l}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg w-fit">
              {(["info", "security", "notifications"] as const).map((t) => (
                <button
                  key={t} onClick={() => setTab(t)}
                  className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all capitalize
                    ${tab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  {t === "info" ? "Personal Info" : t === "security" ? "Security" : "Notifications"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tab content */}
        {tab === "info" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-5">
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
                <h3 className="font-bold text-slate-900 mb-5">Basic Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Full Name" value={name} onChange={setName} />
                  <Field label="Email Address" type="email" value={email} onChange={setEmail} />
                  <Field label="Phone Number" type="tel" value={phone} onChange={setPhone} />
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-slate-700">Skill Level</label>
                    <select
                      value={skill} onChange={(e) => setSkill(e.target.value)}
                      className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
                <h3 className="font-bold text-slate-900 mb-1">Bio</h3>
                <p className="text-xs text-slate-400 mb-4">Shown to other players when they view your profile</p>
                <textarea
                  value={bio} onChange={(e) => setBio(e.target.value)} rows={4}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all resize-none"
                  placeholder="Tell other players a bit about yourself…"
                />
                <p className="text-xs text-slate-400 mt-1.5 text-right">{bio.length}/280</p>
              </div>
            </div>

            {/* Right: stats + danger */}
            <div className="space-y-5">
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-900 mb-4">Session Stats</h3>
                <div className="space-y-3">
                  {[
                    ["Total Games", "142"],
                    ["This Month", "24"],
                    ["Win Rate", "67%"],
                    ["Avg. Games/Session", "4.2"],
                    ["Favourite Court", "Court 1"],
                    ["Member Since", "Jan 12, 2024"],
                  ].map(([l, v]) => (
                    <div key={l} className="flex items-center justify-between py-1 border-b border-slate-50 last:border-0">
                      <span className="text-xs text-slate-500">{l}</span>
                      <span className="text-xs font-bold text-slate-900 font-mono">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-900 mb-1">Club Membership</h3>
                <p className="text-xs text-slate-400 mb-4">Shuttlers — Downtown</p>
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-2 h-2 bg-teal-500 rounded-full" />
                  <span className="text-xs font-semibold text-teal-700">Active member</span>
                </div>
                <Btn variant="ghost" size="sm" className="w-full justify-start text-red-400 hover:bg-red-50 hover:text-red-600">
                  <AlertCircle className="w-3.5 h-3.5" /> Request account deletion
                </Btn>
              </div>
            </div>
          </div>
        )}

        {tab === "security" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-5">
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 bg-teal-50 rounded-lg flex items-center justify-center">
                    <Lock className="w-4 h-4 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Change Password</h3>
                    <p className="text-xs text-slate-400">Use a strong password you don't use elsewhere</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-slate-700">Current Password</label>
                    <div className="relative">
                      <input
                        type={showCurrent ? "text" : "password"} value={currentPw}
                        onChange={(e) => setCurrentPw(e.target.value)} placeholder="Enter current password"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                      />
                      <button onClick={() => setShowCurrent((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-slate-700">New Password</label>
                    <div className="relative">
                      <input
                        type={showNew ? "text" : "password"} value={newPw}
                        onChange={(e) => setNewPw(e.target.value)} placeholder="Min. 8 characters"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                      />
                      <button onClick={() => setShowNew((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {/* Password strength */}
                    {newPw.length > 0 && (
                      <div className="mt-1.5">
                        <div className="flex gap-1 mb-1">
                          {[1,2,3,4].map((i) => (
                            <div key={i} className={`flex-1 h-1 rounded-full transition-all ${
                              newPw.length >= i * 3
                                ? i <= 1 ? "bg-red-400" : i <= 2 ? "bg-amber-400" : i <= 3 ? "bg-teal-400" : "bg-teal-500"
                                : "bg-slate-200"
                            }`} />
                          ))}
                        </div>
                        <p className="text-xs text-slate-400">
                          {newPw.length < 4 ? "Too short" : newPw.length < 7 ? "Weak" : newPw.length < 10 ? "Fair" : "Strong"}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-slate-700">Confirm New Password</label>
                    <input
                      type="password" value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)} placeholder="Repeat new password"
                      className={`px-3.5 py-2.5 rounded-lg border text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all bg-white ${
                        confirmPw.length > 0 && confirmPw !== newPw ? "border-red-300 bg-red-50/30" : "border-slate-200"
                      }`}
                    />
                    {confirmPw.length > 0 && confirmPw !== newPw && (
                      <p className="text-xs text-red-500">Passwords don't match</p>
                    )}
                  </div>
                  <Btn
                    variant="primary" size="md"
                    disabled={!currentPw || !newPw || newPw !== confirmPw}
                    onClick={handleSave}
                  >
                    Update password
                  </Btn>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-900 mb-4">Active Sessions</h3>
                <div className="space-y-3">
                  {[
                    { device: "Chrome — MacBook Pro", location: "San Francisco, CA", time: "Now", current: true },
                    { device: "Safari — iPhone 15", location: "San Francisco, CA", time: "2 hours ago", current: false },
                    { device: "Chrome — Windows PC", location: "Oakland, CA", time: "Yesterday", current: false },
                  ].map(({ device, location, time, current }) => (
                    <div key={device} className="flex items-start gap-3 py-2.5 border-b border-slate-50 last:border-0">
                      <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5 text-slate-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{device}</p>
                        <p className="text-xs text-slate-400">{location} · {time}</p>
                      </div>
                      {current ? (
                        <span className="text-[10px] font-bold text-teal-600 bg-teal-50 px-1.5 py-0.5 rounded-full border border-teal-200 flex-shrink-0">
                          Current
                        </span>
                      ) : (
                        <button className="text-xs text-red-400 hover:text-red-600 font-medium flex-shrink-0">
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-xs font-bold text-amber-800 mb-1">Two-factor auth</p>
                <p className="text-xs text-amber-600 mb-3 leading-relaxed">Add an extra layer of security to your account.</p>
                <Btn variant="accent" size="sm" className="w-full justify-center">Enable 2FA</Btn>
              </div>
            </div>
          </div>
        )}

        {tab === "notifications" && (
          <div className="max-w-2xl">
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                <div className="w-9 h-9 bg-teal-50 rounded-lg flex items-center justify-center">
                  <Bell className="w-4 h-4 text-teal-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Email Notifications</h3>
                  <p className="text-xs text-slate-400">Choose what you hear about</p>
                </div>
              </div>
              <div className="divide-y divide-slate-50">
                {NOTIF_OPTIONS.map(({ key, label, desc }) => (
                  <div key={key} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50/50 transition-colors">
                    <div className="pr-6">
                      <p className="text-sm font-semibold text-slate-900">{label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                    </div>
                    {/* Toggle switch */}
                    <button
                      onClick={() => toggleNotif(key)}
                      className={`relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0 ${
                        notifs[key] ? "bg-teal-500" : "bg-slate-200"
                      }`}
                    >
                      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-200 ${
                        notifs[key] ? "left-5" : "left-1"
                      }`} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────

// ─── Custom Shuttle Cursor ────────────────────────────────────────────────────

interface CursorRipple { id: number; x: number; y: number; angle: number }

function CustomCursor() {
  const cursorRef  = useRef<HTMLDivElement>(null);
  const velRef     = useRef({ prevX: -300, prevY: -300, angle: -90 });
  const lastRipple = useRef(0);
  const rippleId   = useRef(0);
  const [ripples, setRipples] = useState<CursorRipple[]>([]);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const onMove = (e: MouseEvent) => {
      const { clientX: x, clientY: y } = e;
      const dx = x - velRef.current.prevX;
      const dy = y - velRef.current.prevY;
      const speed = Math.hypot(dx, dy);

      velRef.current.prevX = x;
      velRef.current.prevY = y;

      // Pure transform — only compositing, zero layout cost
      if (cursorRef.current) {
        cursorRef.current.style.transform =
          `translate(${x}px,${y}px) translate(-50%,-50%) rotate(135deg)`;
      }

      const now = performance.now();
      if (speed > 4 && now - lastRipple.current > 72) {
        lastRipple.current = now;
        const id = ++rippleId.current;
        const angle = velRef.current.angle;
        setRipples(prev => [...prev.slice(-10), { id, x, y, angle }]);
        setTimeout(() => setRipples(prev => prev.filter(r => r.id !== id)), 700);
      }
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 99999 }}>
      <style>{`
        *, *::before, *::after { cursor: none !important; }

        /* --rot is set per-element so each ring keeps its own angle while scaling */
        @keyframes airWake {
          0%   { transform: rotate(var(--rot)) scale(0.08); opacity: 0.82; }
          100% { transform: rotate(var(--rot)) scale(1);    opacity: 0;    }
        }
      `}</style>

      {/* Air-wake rings — each positioned precisely at (x,y) with pixel centering */}
      {ripples.flatMap(({ id, x, y, angle }) =>
        [1, 2].map((i) => {
          const w = (i + 1) * 32;
          const h = (i + 1) * 14;
          return (
            <div
              key={`${id}-${i}`}
              style={{
                position: "absolute",
                // Place top-left corner at cursor, then pull back by half size → center = cursor
                left: x - w / 2,
                top:  y - h / 2,
                width:  w,
                height: h,
                "--rot": `${angle + 90}deg`,
                border: `1.5px solid rgba(94,234,212,${0.64 - i * 0.14})`,
                borderRadius: "50%",
                animation: `airWake 0.56s cubic-bezier(0.1,0,0.82,1) ${i * 0.055}s forwards`,
              } as React.CSSProperties}
            />
          );
        })
      )}

      {/* Shuttle — positioned at (0,0), moved purely by transform */}
      <div
        ref={cursorRef}
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          transform: "translate(-300px,-300px) rotate(135deg)",
          pointerEvents: "none",
          willChange: "transform",
          filter: "drop-shadow(0 0 1.5px rgba(0,0,0,0.85)) drop-shadow(0 0 7px rgba(13,148,136,0.55))",
        }}
      >
        <svg width="36" height="36" viewBox="0 0 18 18" fill="none">
          <ellipse cx="9" cy="14.5" rx="2.2" ry="1.8" fill="white" stroke="#0d9488" strokeWidth="0.5" opacity="0.97"/>
          <line x1="9" y1="12.8" x2="4.2"  y2="4.8" stroke="white" strokeWidth="1.05" strokeLinecap="round" opacity="0.72"/>
          <line x1="9" y1="12.8" x2="6.4"  y2="3.8" stroke="white" strokeWidth="1.05" strokeLinecap="round" opacity="0.87"/>
          <line x1="9" y1="12.8" x2="9"    y2="3.2" stroke="white" strokeWidth="1.3"  strokeLinecap="round"/>
          <line x1="9" y1="12.8" x2="11.6" y2="3.8" stroke="white" strokeWidth="1.05" strokeLinecap="round" opacity="0.87"/>
          <line x1="9" y1="12.8" x2="13.8" y2="4.8" stroke="white" strokeWidth="1.05" strokeLinecap="round" opacity="0.72"/>
          <path d="M4.2 4.8 Q9 2.2 13.8 4.8" fill="none" stroke="#5eead4" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [page, setPage] = useState<"landing" | "login" | "signup" | "app">("landing");
  const [role, setRole] = useState<Role>("player");
  const [view, setView] = useState("dashboard");
  const [adminId, setAdminId] = useState<number>(1); // which demo admin is logged in

  const currentAdmin = ADMINS_DATA.find((a) => a.id === adminId) ?? ADMINS_DATA[0];

  const handleLogin = () => {
    setPage("app");
    setView(role === "player" ? "dashboard" : "overview");
  };
  const handleLogout = () => { setPage("landing"); setView("dashboard"); };

  const renderPage = () => {
    if (page === "landing") return <LandingPage onLogin={() => setPage("login")} onSignup={() => setPage("signup")} />;
    if (page === "login")   return <LoginPage onLogin={handleLogin} onSignup={() => setPage("signup")} onBack={() => setPage("landing")} role={role} setRole={setRole} adminId={adminId} setAdminId={setAdminId} />;
    if (page === "signup")  return <SignupPage onSignup={() => { setRole("player"); setPage("app"); setView("dashboard"); }} onLogin={() => setPage("login")} onBack={() => setPage("landing")} />;

    const content = (() => {
      if (role === "player") {
        if (view === "dashboard")       return <PlayerDashboard setView={setView} />;
        if (view === "reservation")     return <CourtReservation />;
        if (view === "queue")           return <QueueBoard />;
        if (view === "my-reservations") return <MyReservations setView={setView} />;
        if (view === "profile")         return <PlayerProfile />;
      }
      if (role === "admin") {
        if (view === "overview")   return <AdminOverview adminName={currentAdmin.name} locationNames={currentAdmin.locations} />;
        if (view === "queue-mgmt") return <QueueBoard isAdmin adminLocationIds={currentAdmin.locationIds} adminName={currentAdmin.name} locationNames={currentAdmin.locations} />;
        if (view === "schedule")   return <AdminSchedule />;
        if (view === "courts")     return <AdminCourts />;
        if (view === "members")    return <AdminMembers />;
      }
      if (role === "superadmin") {
        if (view === "overview")  return <SuperOverview />;
        if (view === "locations") return <SuperLocations />;
        if (view === "analytics") return <SuperAnalytics />;
        if (view === "admins")    return <SuperAdmins />;
        if (view === "settings")  return <SuperSettings />;
      }
      return null;
    })();

    return (
      <div className="flex min-h-screen bg-slate-50" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
        <Sidebar role={role} view={view} setView={setView} onLogout={handleLogout} adminName={role === "admin" ? currentAdmin.name : undefined} adminLocations={role === "admin" ? currentAdmin.locations : undefined} />
        {content}
      </div>
    );
  };

  return (
    <>
      <CustomCursor />
      {renderPage()}
    </>
  );
}
