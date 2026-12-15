import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Building2,
  CalendarDays,
  CheckSquare,
  Archive,
  BarChart3,
  Bell,
  ShieldCheck,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  Search,
  Download,
  Printer,
  Edit3,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Upload,
  QrCode,
  Calendar,
  List,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  RefreshCw,
  Info,
  Sparkles,
  Home,
  UserCircle,
  CalendarCheck,
  MessageSquarePlus,
  MessageSquare,
  MessageCircle,
  FileSpreadsheet,
  FileText,
  Smartphone,
  Award,
  KeyRound,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from 'recharts';
import { hashPassword, verifyPassword } from './utils/auth';
import {
  parseMembersFile,
  downloadMembersExcelTemplate,
  exportMembersWorkbook,
  exportDepartmentMembersToPdf,
} from './utils/importMembers';
import type { ImportedMemberRow } from './utils/importMembers';
import {
  MemberHomeModule,
  MemberProfileModule,
  MemberActivitiesModule,
  MemberFeedbackModule,
  AdminFeedbackModule,
  PwaInstallModal,
} from './components/MemberPortal';
import { ChatModule, GENERAL_CHAT_ID, EDIT_DELETE_WINDOW_MS } from './components/ChatModule';
import QRCode from 'qrcode';
import { ReportsModule } from './components/ReportsModule';
import { AttendanceModal } from './components/AttendanceModal';
import {
  getActivityStatus,
  getMemberParticipationMap,
  getMostActiveMember,
} from './utils/activityHelpers';
import {
  generateMemberPassword,
  printMembershipCards,
} from './utils/printCards';

// ============================================================================
// FIREBASE INITIALIZATION (OUTSIDE COMPONENT - MANDATORY PATTERN)
// ============================================================================
const firebaseConfig = {
  apiKey: "AIzaSyBJIW0jpdiqwu2DSD58zh1-l8Oj5rN9Omk",
  authDomain: "zhyar-os-raparin.firebaseapp.com",
  projectId: "zhyar-os-raparin",
  storageBucket: "zhyar-os-raparin.firebasestorage.app",
  messagingSenderId: "717753083249",
  appId: "1:717753083249:web:c17a2250a03071a03242d0"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'zhyar-os-raparin';
const SESSION_KEY = 'zhyar_os_session_uid';
const SESSION_USER_KEY = 'zhyar_os_session_user';
const ACTIVE_MODULE_KEY = 'zhyar_os_active_module';

function readCookie(name: string): string | null {
  try {
    const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, maxAgeSec = 31536000) {
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAgeSec}; path=/; SameSite=Lax`;
  } catch {
    // ignore
  }
}

function clearCookie(name: string) {
  try {
    document.cookie = `${name}=; max-age=0; path=/; SameSite=Lax`;
  } catch {
    // ignore
  }
}

function sanitizeUserForCache(u: any) {
  if (!u) return null;
  return {
    id: u.id,
    fullName: u.fullName || '',
    membershipNumber: u.membershipNumber || '',
    loginPassword: u.loginPassword || '',
    email: u.email || '',
    phone: u.phone || '',
    role: u.role || 'ئەندام',
    active: u.active !== false,
    allowedModules: Array.isArray(u.allowedModules) ? u.allowedModules : undefined,
    permissions: u.permissions || undefined,
  };
}

function readSavedSessionUser(): any {
  try {
    const raw = localStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id ? parsed : null;
  } catch {
    return null;
  }
}

function readSavedSessionUid(): string | null {
  try {
    const uid = localStorage.getItem(SESSION_KEY);
    if (uid) return uid;
  } catch {
    // ignore
  }
  const fromCookie = readCookie(SESSION_KEY);
  if (fromCookie) return fromCookie;
  const cached = readSavedSessionUser();
  return cached?.id || null;
}

function persistSession(u: any) {
  const safe = sanitizeUserForCache(u);
  if (!safe || !safe.id) return;
  try {
    localStorage.setItem(SESSION_KEY, safe.id);
    localStorage.setItem(SESSION_USER_KEY, JSON.stringify(safe));
  } catch {
    // ignore
  }
  writeCookie(SESSION_KEY, safe.id);
}

function clearPersistedSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_USER_KEY);
    localStorage.removeItem(ACTIVE_MODULE_KEY);
  } catch {
    // ignore
  }
  clearCookie(SESSION_KEY);
}

const getPublicCol = (name: string) =>
  collection(db, 'artifacts', appId, 'public', 'data', name);
const getPublicDoc = (name: string, id: string) =>
  doc(db, 'artifacts', appId, 'public', 'data', name, id);

// ============================================================================
// CONSTANTS & KURDISH SORANI DEFINITIONS
// ============================================================================
const ROLES = [
  'بەڕێوەبەری سیستەم',
  'بەرپرسی لق',
  'جێگری بەرپرس',
  'کارگێڕی',
  'بەرپرسی چالاکی',
  'ئەندام',
];

const MEMBER_NAV_ITEMS = [
  { id: 'member_home', label: 'سەرەتا', icon: Home },
  { id: 'member_profile', label: 'پڕۆفایلی من', icon: UserCircle },
  { id: 'member_activities', label: 'ڕاپۆرتی چالاکییەکان', icon: CalendarCheck },
  { id: 'chat', label: 'گفتوگۆ', icon: MessageCircle },
  { id: 'member_feedback', label: 'فیدباک و پێشنیار', icon: MessageSquarePlus },
];

const ADMIN_NAV_ITEMS = [
  { id: 'dashboard', label: 'داشبۆرد', icon: LayoutDashboard, group: 'بەڕێوەبردن' },
  { id: 'member_profile', label: 'پڕۆفایلی من', icon: UserCircle, group: 'بەڕێوەبردن' },
  { id: 'members', label: 'ئەندامان', icon: Users, group: 'ئەندامان و بەشەکان' },
  { id: 'departments', label: 'بەشەکان', icon: Building2, group: 'ئەندامان و بەشەکان' },
  { id: 'activities', label: 'چالاکی و بۆنەکان', icon: CalendarDays, group: 'چالاکی و ئەرکەکان' },
  { id: 'tasks_meetings', label: 'ئەرک و کۆبوونەوەکان', icon: CheckSquare, group: 'چالاکی و ئەرکەکان' },
  { id: 'archive', label: 'ئەرشیفی دیجیتاڵی', icon: Archive, group: 'ئەرشیف و شیکاری' },
  { id: 'reports', label: 'ڕاپۆرت و شیکارییەکان', icon: BarChart3, group: 'ئەرشیف و شیکاری' },
  { id: 'chat', label: 'گفتوگۆ', icon: MessageCircle, group: 'پەیوەندی و ئاگادارکردنەوە' },
  { id: 'feedback_admin', label: 'فیدباک', icon: MessageSquare, group: 'پەیوەندی و ئاگادارکردنەوە' },
  { id: 'notifications', label: 'ئاگادارکردنەوەکان', icon: Bell, group: 'پەیوەندی و ئاگادارکردنەوە' },
  { id: 'users', label: 'بەکارهێنەران و دەسەڵاتەکان', icon: ShieldCheck, group: 'کارگێڕی سیستەم' },
  { id: 'settings', label: 'ڕێکخستنەکانی سیستەم', icon: Settings, group: 'کارگێڕی سیستەم' },
];

const ALL_ADMIN_MODULE_IDS = ADMIN_NAV_ITEMS.map((i: any) => i.id);

const ADMIN_NAV_GROUPS = [
  'بەڕێوەبردن',
  'ئەندامان و بەشەکان',
  'چالاکی و ئەرکەکان',
  'ئەرشیف و شیکاری',
  'پەیوەندی و ئاگادارکردنەوە',
  'کارگێڕی سیستەم',
];

const DEFAULT_ROLE_MODULES: Record<string, string[]> = {
  'بەڕێوەبەری سیستەم': ALL_ADMIN_MODULE_IDS,
  'بەرپرسی لق': ALL_ADMIN_MODULE_IDS,
  'جێگری بەرپرس': [
    'dashboard',
    'members',
    'departments',
    'activities',
    'tasks_meetings',
    'archive',
    'reports',
    'chat',
    'feedback_admin',
    'notifications',
  ],
  'کارگێڕی': [
    'dashboard',
    'members',
    'departments',
    'tasks_meetings',
    'archive',
    'chat',
    'feedback_admin',
    'notifications',
  ],
  'بەرپرسی چالاکی': [
    'dashboard',
    'activities',
    'tasks_meetings',
    'reports',
    'chat',
    'notifications',
  ],
  'ئەندام': [],
  'ئەندام / کارمەند': [],
};

const DEFAULT_ROLE_PERMISSIONS: Record<string, any> = {
  'بەڕێوەبەری سیستەم': {
    canCreate: true,
    canEdit: true,
    canDelete: true,
    canManageUsers: true,
    canManageSettings: true,
    canExport: true,
    canViewConfidential: true,
  },
  'بەرپرسی لق': {
    canCreate: true,
    canEdit: true,
    canDelete: true,
    canManageUsers: true,
    canManageSettings: true,
    canExport: true,
    canViewConfidential: true,
  },
  'جێگری بەرپرس': {
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canManageUsers: false,
    canManageSettings: false,
    canExport: true,
    canViewConfidential: true,
  },
  'کارگێڕی': {
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canManageUsers: false,
    canManageSettings: false,
    canExport: true,
    canViewConfidential: false,
  },
  'بەرپرسی چالاکی': {
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canManageUsers: false,
    canManageSettings: false,
    canExport: true,
    canViewConfidential: false,
  },
  'ئەندام': {
    canCreate: false,
    canEdit: false,
    canDelete: false,
    canManageUsers: false,
    canManageSettings: false,
    canExport: false,
    canViewConfidential: false,
  },
  'ئەندام / کارمەند': {
    canCreate: false,
    canEdit: false,
    canDelete: false,
    canManageUsers: false,
    canManageSettings: false,
    canExport: false,
    canViewConfidential: false,
  },
};

const PERMISSION_LABELS: { key: string; label: string }[] = [
  { key: 'canCreate', label: 'زیادکردنی تۆمار، هاوردەکردن و دروستکردنی گرووپی گفتوگۆ' },
  { key: 'canEdit', label: 'دەستکاریکردن و وەڵامدانەوە' },
  { key: 'canDelete', label: 'سڕینەوەی تۆمارەکان' },
  { key: 'canExport', label: 'هەناردەکردنی Excel و PDF و چاپکردن' },
  { key: 'canManageUsers', label: 'بەڕێوەبردنی بەکارهێنەران و دەسەڵاتەکان' },
  { key: 'canManageSettings', label: 'دەستکاری ڕێکخستنەکانی سیستەم' },
  { key: 'canViewConfidential', label: 'بینینی بەڵگەنامە زۆر نهێنییەکان' },
];

const MEMBER_STATUSES = ['چالاک', 'ناچالاک', 'هەڵپەسێردراو'];

const DOCUMENT_CATEGORIES = [
  'نووسراوی هاتوو',
  'نووسراوی دەرچوو',
  'بڕیاری کارگێڕی',
  'کۆنووسی کۆبوونەوە',
  'ڕێککەوتننامە',
  'ڕاپۆرتی چالاکی',
  'وێنە و ڤیدیۆ',
  'هی تر',
];

const CONFIDENTIALITY_LEVELS = ['ئاسایی', 'نهێنی', 'زۆر نهێنی'];
const TASK_PRIORITIES = ['بەرز', 'مامناوەند', 'نزم'];
const TASK_STATUSES = ['چاوەڕوان', 'لە جێبەجێکردن', 'تەواوبوو'];

const KURDISH_MONTHS = [
  'کانوونی دووەم',
  'شوبات',
  'ئازار',
  'نیسان',
  'ئایار',
  'حوزەیران',
  'تەمموز',
  'ئاب',
  'ئەیلوول',
  'تشرینی یەکەم',
  'تشرینی دووەم',
  'کانوونی یەکەم',
];

const KURDISH_DAYS = [
  'شەممە',
  'یەکشەممە',
  'دووشەممە',
  'سێشەممە',
  'چوارشەممە',
  'پێنجشەممە',
  'هەینی',
];

function getUserAllowedModules(user: any): string[] {
  if (!user) return [];
  if (user.role === 'بەڕێوەبەری سیستەم') return ALL_ADMIN_MODULE_IDS;
  if (Array.isArray(user.allowedModules)) return user.allowedModules;
  return DEFAULT_ROLE_MODULES[user.role] || [];
}

function getUserPermissions(user: any) {
  if (!user) return DEFAULT_ROLE_PERMISSIONS['ئەندام'];
  if (user.role === 'بەڕێوەبەری سیستەم') return DEFAULT_ROLE_PERMISSIONS['بەڕێوەبەری سیستەم'];
  const base = DEFAULT_ROLE_PERMISSIONS[user.role] || DEFAULT_ROLE_PERMISSIONS['ئەندام'];
  return { ...base, ...(user.permissions || {}) };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================
function generateMembershipNumber(existingMembers: any[], offset = 0) {
  const nums = existingMembers
    .map((m: any) => {
      const match = String(m.membershipNumber || '').match(/ZHY-RPR-(\d+)/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n: number) => !isNaN(n));
  const next = (nums.length > 0 ? Math.max(...nums) : 1000) + 1 + offset;
  return `ZHY-RPR-${String(next).padStart(4, '0')}`;
}

function isOverdue(deadline: string, status: string) {
  if (!deadline || status === 'تەواوبوو') return false;
  const today = new Date().toISOString().split('T')[0];
  return deadline < today;
}

function formatDate(dateStr?: string) {
  if (!dateStr) return '—';
  return dateStr;
}

function QRCodeSVG({ value, size = 96 }: { value: string; size?: number }) {
  const qrData = useMemo(() => {
    const payload = String(value || 'ZHYAR-OS').trim() || 'ZHYAR-OS';
    try {
      const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
      const count = qr.modules.size;
      const matrix: boolean[][] = [];
      for (let r = 0; r < count; r++) {
        const row: boolean[] = [];
        for (let c = 0; c < count; c++) {
          row.push(Boolean(qr.modules.get(r, c)));
        }
        matrix.push(row);
      }
      return { count, matrix };
    } catch {
      return { count: 21, matrix: [] as boolean[][] };
    }
  }, [value]);

  const quiet = 2;
  const total = qrData.count + quiet * 2;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className="bg-white rounded-lg border border-[#E2ECE7] shrink-0"
      aria-label="کۆدی کیوئاڕ"
    >
      <rect width={total} height={total} fill="#FFFFFF" />
      {qrData.matrix.map((row: boolean[], r: number) =>
        row.map((filled: boolean, c: number) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1.02}
              height={1.02}
              fill="#064E3B"
            />
          ) : null
        )
      )}
    </svg>
  );
}

// ============================================================================
// REUSABLE UI COMPONENTS
// ============================================================================
function OrgLogo({ logoUrl, size = 'md' }: { logoUrl?: string; size?: string; showLabel?: boolean }) {
  const dims =
    size === 'sm'
      ? 'w-10 h-10 rounded-xl p-1'
      : size === 'lg'
      ? 'w-20 h-20 rounded-2xl p-1.5'
      : 'w-12 h-12 rounded-2xl p-1.5';

  const src = logoUrl || '/zhyar-logo.png';

  return (
    <div
      className={`${dims} bg-gradient-to-br from-white via-[#F6FBF9] to-[#ECFDF5] border border-[#6EE7B7]/80 shadow-sm flex items-center justify-center shrink-0 overflow-hidden`}
      title="لۆگۆی فەرمی ڕێکخراوی ژیار — لقی ڕاپەڕین"
    >
      <img
        src={src}
        alt="لۆگۆی فەرمی ڕێکخراوی ژیار"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, { badge: string; dot: string }> = {
    چالاک: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' },
    ناچالاک: { badge: 'bg-slate-100 text-slate-600 border-slate-200/80', dot: 'bg-slate-400' },
    هەڵپەسێردراو: { badge: 'bg-amber-50 text-amber-700 border-amber-200/80', dot: 'bg-amber-500' },
    پلانداڕێژراو: { badge: 'bg-sky-50 text-sky-700 border-sky-200/80', dot: 'bg-sky-500' },
    'لە جێبەجێکردندایە': { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' },
    وەستاوە: { badge: 'bg-amber-50 text-amber-700 border-amber-200/80', dot: 'bg-amber-500' },
    تەواوبووە: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-600' },
    هەڵوەشاوەتەوە: { badge: 'bg-rose-50 text-rose-700 border-rose-200/80', dot: 'bg-rose-500' },
    بەرز: { badge: 'bg-rose-50 text-rose-700 border-rose-200/80', dot: 'bg-rose-500' },
    مامناوەند: { badge: 'bg-amber-50 text-amber-700 border-amber-200/80', dot: 'bg-amber-500' },
    نزم: { badge: 'bg-sky-50 text-sky-700 border-sky-200/80', dot: 'bg-sky-500' },
    چاوەڕوان: { badge: 'bg-slate-100 text-slate-700 border-slate-200/80', dot: 'bg-slate-400' },
    'لە جێبەجێکردن': { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' },
    تەواوبوو: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' },
    دواکەوتوو: { badge: 'bg-rose-100 text-rose-800 border-rose-300', dot: 'bg-rose-600' },
    ئاسایی: { badge: 'bg-slate-100 text-slate-700 border-slate-200/80', dot: 'bg-slate-400' },
    نهێنی: { badge: 'bg-amber-50 text-amber-800 border-amber-200/80', dot: 'bg-amber-500' },
    'زۆر نهێنی': { badge: 'bg-rose-50 text-rose-800 border-rose-200/80', dot: 'bg-rose-600' },
    ئەنجامدراوە: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' },
    ئەنجامنەدراوە: { badge: 'bg-rose-50 text-rose-700 border-rose-200/80', dot: 'bg-rose-500' },
    داهاتوو: { badge: 'bg-sky-50 text-sky-700 border-sky-200/80', dot: 'bg-sky-500' },
    نوێ: { badge: 'bg-amber-50 text-amber-800 border-amber-200/80', dot: 'bg-amber-500' },
    'لە ژێر پێداچوونەوە': { badge: 'bg-sky-50 text-sky-700 border-sky-200/80', dot: 'bg-sky-500' },
    وەڵامدراوەتەوە: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' },
  };
  const cfg = styles[status] || {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${cfg.badge}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {status}
    </span>
  );
}

function EmptyState({ title = 'هیچ تۆمارێک نەدۆزرایەوە', subtitle, actionLabel, onAction }: any) {
  return (
    <div className="bg-white rounded-3xl border border-[#E2ECE7] p-12 text-center flex flex-col items-center justify-center shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#ECFDF5] to-[#F3FBF8] ring-1 ring-emerald-200/70 flex items-center justify-center mb-4 text-[#059669]">
        <Info className="w-7 h-7" />
      </div>
      <h3 className="text-base font-extrabold text-[#0F2620]">{title}</h3>
      {subtitle && <p className="text-sm text-slate-500 mt-1.5 max-w-md leading-relaxed">{subtitle}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] text-white text-sm font-bold shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-2xl' }: any) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061A15]/50 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto no-print animate-fade-in">
      <div
        className={`bg-white rounded-3xl border border-[#D9E7E0] shadow-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6F0EB] bg-gradient-to-l from-[#F0FAF6] to-white">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-6 rounded-full bg-gradient-to-b from-[#059669] to-[#14B8A6]" />
            <h3 className="text-base sm:text-lg font-extrabold text-[#0F2620]">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-emerald-100/70 text-slate-500 hover:text-[#0F2620] transition-colors cursor-pointer"
            aria-label="داخستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

function ConfirmDialog({ isOpen, title, message, onConfirm, onCancel }: any) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#061A15]/55 backdrop-blur-sm p-4 no-print animate-fade-in">
      <div className="bg-white rounded-3xl border border-[#D9E7E0] shadow-2xl max-w-md w-full p-6 animate-modal-pop">
        <div className="flex items-center gap-3.5 mb-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-extrabold text-[#0F2620]">{title}</h3>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">{message}</p>
        <div className="flex items-center justify-end gap-2.5">
          <button
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-[#D9E7E0] text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-colors cursor-pointer"
          >
            پاشگەزبوونەوە
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            بەڵێ، بیسڕەوە
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, accent = 'purple', badgeText, subtitle }: any) {
  const accentMap: Record<string, { iconBg: string; pill: string; barSoft: string; barActive: string }> = {
    purple: {
      iconBg: 'bg-[#ECFDF5] text-[#059669]',
      pill: 'bg-emerald-50 text-emerald-600',
      barSoft: 'bg-[#D1FAE5]',
      barActive: 'bg-[#059669]',
    },
    emerald: {
      iconBg: 'bg-[#DCFCE7] text-[#10B981]',
      pill: 'bg-emerald-50 text-emerald-600',
      barSoft: 'bg-[#D1FAE5]',
      barActive: 'bg-[#10B981]',
    },
    teal: {
      iconBg: 'bg-[#DCFCE7] text-[#10B981]',
      pill: 'bg-emerald-50 text-emerald-600',
      barSoft: 'bg-[#D1FAE5]',
      barActive: 'bg-[#10B981]',
    },
    amber: {
      iconBg: 'bg-[#FEF3C7] text-[#F59E0B]',
      pill: 'bg-amber-50 text-amber-700',
      barSoft: 'bg-[#FEF3C7]',
      barActive: 'bg-[#F59E0B]',
    },
    gold: {
      iconBg: 'bg-[#FEF3C7] text-[#F59E0B]',
      pill: 'bg-amber-50 text-amber-700',
      barSoft: 'bg-[#FEF3C7]',
      barActive: 'bg-[#F59E0B]',
    },
    cyan: {
      iconBg: 'bg-[#E0F2FE] text-[#0EA5E9]',
      pill: 'bg-sky-50 text-sky-600',
      barSoft: 'bg-[#E0F2FE]',
      barActive: 'bg-[#0EA5E9]',
    },
    green: {
      iconBg: 'bg-[#ECFDF5] text-[#059669]',
      pill: 'bg-emerald-50 text-[#059669]',
      barSoft: 'bg-[#D1FAE5]',
      barActive: 'bg-[#059669]',
    },
  };
  const cfg = accentMap[accent] || accentMap.purple;
  const sparkHeights = [10, 14, 11, 16, 13, 18, 22];

  return (
    <div className="group bg-white rounded-3xl border border-[#E2ECE7] p-5 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)] hover:shadow-[0_14px_30px_-14px_rgba(5,150,105,0.18)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${cfg.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${cfg.pill}`}>
          {badgeText || 'زیندوو'}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-3xl font-extrabold text-[#0F2620] tracking-tight tabular-nums">
          {value}
        </p>
        <p className="text-xs font-semibold text-slate-500 mt-1">{title}</p>
        {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
      </div>

      {/* Signature TrendyAdmin Mini Pill Sparkline Row */}
      <div className="mt-4 flex items-end gap-1.5 h-6">
        {sparkHeights.map((h: number, idx: number) => (
          <span
            key={idx}
            className={`flex-1 rounded-full transition-all ${
              idx === sparkHeights.length - 1 ? cfg.barActive : cfg.barSoft
            }`}
            style={{ height: `${h}px` }}
          />
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// FULL-SCREEN LOGIN / EMAIL REGISTRATION SCREEN (پڕ بە شاشەی کۆمپیوتەر)
// ============================================================================
function LoginScreen({
  orgSettings,
  users,
  members,
  departments,
  onLogin,
  onRegisterMember,
  loadingAuth,
  isInstalled,
  onOpenInstall,
}: any) {
  const isFirstSetup = users.length === 0;
  const [mode, setMode] = useState(isFirstSetup ? 'register' : 'login');
  const [identifier, setIdentifier] = useState('');
  const [membershipNumber, setMembershipNumber] = useState(() =>
    isFirstSetup ? 'ZHY-RPR-1001' : ''
  );
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (users.length === 0) {
      setMode('register');
      setMembershipNumber((prev: string) => prev || 'ZHY-RPR-1001');
    }
  }, [users.length]);

  // If member enters a membershipNumber already created by admin, auto-preview their name/department!
  const matchedPreMember = useMemo(() => {
    const clean = membershipNumber.trim().toLowerCase();
    if (!clean) return null;
    return (
      members.find((m: any) => (m.membershipNumber || '').toLowerCase() === clean) || null
    );
  }, [membershipNumber, members]);

  useEffect(() => {
    if (matchedPreMember && mode === 'register') {
      if (!fullName && matchedPreMember.fullName) setFullName(matchedPreMember.fullName);
      if (!phone && matchedPreMember.phone) setPhone(matchedPreMember.phone);
      if (!departmentId && matchedPreMember.departmentId) setDepartmentId(matchedPreMember.departmentId);
    }
  }, [matchedPreMember, mode]);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        const cleanMemNum = membershipNumber.trim().toUpperCase();
        if (!cleanMemNum) {
          setError('تکایە ژمارەی ئەندامێتی بنووسە.');
          setSubmitting(false);
          return;
        }
        if (!fullName.trim()) {
          setError('تکایە ناوی سیانی بنووسە.');
          setSubmitting(false);
          return;
        }
        if (password.trim().length < 4) {
          setError('پاسوۆرد دەبێت لانیکەم ٤ پیت یان ژمارە بێت.');
          setSubmitting(false);
          return;
        }
        if (password.trim() !== confirmPassword.trim()) {
          setError('پاسوۆرد و دووبارەکردنەوەکەی یەکسان نین.');
          setSubmitting(false);
          return;
        }
        const exists = users.some(
          (u: any) => (u.membershipNumber || '').toLowerCase() === cleanMemNum.toLowerCase()
        );
        if (exists) {
          setError('ئەم ژمارەی ئەندامێتییە پێشتر هەژماری بۆ دروستکراوە، تکایە لە بەشی چوونەژوورەوە بچۆ ژوورەوە.');
          setSubmitting(false);
          return;
        }
        await onRegisterMember({
          fullName: fullName.trim(),
          membershipNumber: cleanMemNum,
          email: isFirstSetup ? adminEmail.trim().toLowerCase() : '',
          phone: phone.trim(),
          departmentId,
          password: password.trim(),
        });
      } else {
        const cleanId = identifier.trim();
        if (!cleanId || !password.trim()) {
          setError('تکایە ژمارەی ئەندامێتی و پاسوۆرد بە تەواوی بنووسە.');
          setSubmitting(false);
          return;
        }
        const res = await onLogin(cleanId, password.trim());
        if (!res.ok) {
          setError(res.error || 'ژمارەی ئەندامێتی یان پاسوۆرد هەڵەیە، یان هەژمارەکەت ناچالاک کراوە.');
        }
      }
    } catch {
      setError('هەڵەیەک ڕوویدا، تکایە دووبارە هەوڵبدەرەوە.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      lang="ckb"
      className="min-h-screen w-full bg-white grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Right Full-Height Brand Panel */}
      <div className="lg:col-span-6 bg-gradient-to-br from-[#06241C] via-[#065F46] to-[#10B981] text-white p-8 sm:p-12 xl:p-16 flex flex-col justify-between relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-12"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#34D399]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -right-24 w-96 h-96 rounded-full bg-[#059669]/30 blur-3xl" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/20 backdrop-blur-sm text-xs font-semibold text-emerald-100">
            <Sparkles className="w-3.5 h-3.5" />
            سیستەمی کارگێڕی دیجیتاڵی • لقی ڕاپەڕین
          </div>
          {!isInstalled && (
            <button
              type="button"
              onClick={onOpenInstall}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-emerald-50 text-[#047857] text-xs font-extrabold transition-colors shadow-sm cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              دابەزاندنی ئەپ
            </button>
          )}
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-xl">
          <div className="flex items-center gap-5 mb-7">
            <div className="p-2 rounded-3xl bg-white/15 backdrop-blur-md ring-1 ring-white/25 shadow-lg">
              <OrgLogo logoUrl={orgSettings.logoUrl} size="lg" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight leading-tight">
                {orgSettings.orgName || 'ڕێکخراوی ژیار'}
              </h1>
              <p className="text-base sm:text-lg text-emerald-100 font-semibold mt-1.5">
                {orgSettings.branchName || 'لقی ڕاپەڕین'}
              </p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-emerald-50/90 leading-relaxed">
            پلاتفۆرمێکی سەردەمیانە و یەکگرتوو بۆ ئەندامان و کارگێڕی ڕێکخراو؛ چوونەژوورەوە و خۆتۆمارکردن لە ڕێگەی ژمارەی ئەندامێتی، هەڵبژاردنی بەش، ڕاپۆرتی چالاکییەکان، گفتوگۆی ڕاستەوخۆ و فیدباک.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-3.5 pt-6 border-t border-white/18">
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
            <p className="text-base sm:text-lg font-extrabold text-white">بەش و ئەندام</p>
            <p className="text-xs text-emerald-100/85 mt-0.5">بەڕێوەبردنی تەواو</p>
          </div>
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
            <p className="text-base sm:text-lg font-extrabold text-white">گفتوگۆ</p>
            <p className="text-xs text-emerald-100/85 mt-0.5">گشتی و گرووپ</p>
          </div>
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
            <p className="text-base sm:text-lg font-extrabold text-white">PWA ئەپ</p>
            <p className="text-xs text-emerald-100/85 mt-0.5">مۆبایل و کۆمپیوتەر</p>
          </div>
        </div>
      </div>

      {/* Left Full-Height Form Panel */}
      <div className="lg:col-span-6 bg-[#F8FBF9] p-6 sm:p-12 xl:p-16 flex items-center justify-center overflow-y-auto">
        <div className="w-full max-w-lg">
          <div className="mb-7">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2620]">
              {mode === 'register'
                ? 'خۆتۆمارکردن بە ژمارەی ئەندامێتی'
                : 'چوونەژوورەوە بۆ سیستەم'}
            </h2>
            <p className="text-sm text-slate-500 mt-1.5">
              {mode === 'register'
                ? 'ژمارەی ئەندامێتی و زانیارییەکانت بنووسە بۆ دروستکردنی هەژمار'
                : 'ژمارەی ئەندامێتی و پاسوۆردی سەر کارتەکەت بنووسە'}
            </p>
          </div>

          <div className="flex rounded-2xl bg-[#E8F2ED] p-1.5 border border-[#D9E7E0] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#059669] shadow-sm ring-1 ring-black/5'
                  : 'text-slate-500 hover:text-[#0F2620]'
              }`}
            >
              چوونەژوورەوە
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#059669] shadow-sm ring-1 ring-black/5'
                  : 'text-slate-500 hover:text-[#0F2620]'
              }`}
            >
              خۆتۆمارکردن (هەژماری نوێ)
            </button>
          </div>

          {error && (
            <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' ? (
              <div>
                <label className="block text-xs font-bold text-[#1D3B32] mb-1.5">
                  ژمارەی ئەندامێتی *
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e: any) => setIdentifier(e.target.value)}
                  placeholder="ZHY-RPR-1001"
                  className="w-full px-4 py-3 rounded-2xl border border-[#D9E7E0] bg-white text-sm text-left font-mono"
                  dir="ltr"
                  required
                />
                <p className="text-[11px] text-slate-400 mt-1.5">
                  بەڕێوەبەری سیستەم دەتوانێت بە ژمارەی ئەندامێتی یان ئیمەیڵ بچێتە ژوورەوە.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#1D3B32] mb-1.5">
                    ژمارەی ئەندامێتی *
                  </label>
                  <input
                    type="text"
                    value={membershipNumber}
                    onChange={(e: any) => setMembershipNumber(e.target.value)}
                    placeholder="بۆ نموونە: ZHY-RPR-1001"
                    className="w-full px-4 py-3 rounded-2xl border border-[#D9E7E0] bg-white text-sm text-left font-mono uppercase"
                    dir="ltr"
                    required
                  />
                  {matchedPreMember && (
                    <p className="text-[11px] text-emerald-700 font-bold mt-1">
                      ✓ تۆماری ئەندامێتی دۆزرایەوە: {matchedPreMember.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1D3B32] mb-1.5">
                    ناوی سیانی *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e: any) => setFullName(e.target.value)}
                    placeholder="بۆ نموونە: ئارام محەمەد عەلی"
                    className="w-full px-4 py-3 rounded-2xl border border-[#D9E7E0] bg-white text-sm"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#1D3B32] mb-1.5">
                      ژ.مۆبایل
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e: any) => setPhone(e.target.value)}
                      placeholder="0750xxxxxxx"
                      className="w-full px-4 py-3 rounded-2xl border border-[#D9E7E0] bg-white text-sm text-left"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1D3B32] mb-1.5">
                      ئەندامی بەش
                    </label>
                    <select
                      value={departmentId}
                      onChange={(e: any) => setDepartmentId(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-[#D9E7E0] bg-white text-sm"
                    >
                      <option value="">هەڵبژاردنی بەش...</option>
                      {departments.map((d: any) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {isFirstSetup && (
                  <div>
                    <label className="block text-xs font-bold text-[#1D3B32] mb-1.5">
                      ئیمەیڵ (ئارەزوومەندانە بۆ چوونەژوورەوەی بەڕێوەبەر)
                    </label>
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={(e: any) => setAdminEmail(e.target.value)}
                      placeholder="admin@zhyar.org"
                      className="w-full px-4 py-3 rounded-2xl border border-[#D9E7E0] bg-white text-sm text-left"
                      dir="ltr"
                    />
                  </div>
                )}
              </>
            )}

            <div className={mode === 'register' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3.5' : ''}>
              <div>
                <label className="block text-xs font-bold text-[#1D3B32] mb-1.5">
                  پاسوۆردی داخڵبوون *
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e: any) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-2xl border border-[#D9E7E0] bg-white text-sm text-left"
                  dir="ltr"
                  required
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-bold text-[#1D3B32] mb-1.5">
                    دووبارەکردنەوەی پاسوۆرد *
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e: any) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-2xl border border-[#D9E7E0] bg-white text-sm text-left"
                    dir="ltr"
                    required
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || loadingAuth}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 disabled:opacity-60 text-white font-bold text-sm transition-all shadow-md hover:shadow-lg cursor-pointer mt-2"
            >
              {submitting
                ? 'تکایە چاوەڕوان بە...'
                : mode === 'register'
                ? 'دروستکردنی هەژمار و چوونەژوورەوە'
                : 'چوونەژوورەوە بۆ سیستەم'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODULE 1: ADMIN DASHBOARD (داشبۆردی بەڕێوەبەر)
// ============================================================================
function DashboardModule({
  members,
  departments,
  activities,
  documents,
  tasks,
  feedbacks,
  notifications,
  unreadChatCount,
  currentUser,
  orgSettings,
  onNavigate,
}: any) {
  const activeMembers = members.filter((m: any) => m.status === 'چالاک').length;
  const openTasksCount = tasks.filter((t: any) => t.status !== 'تەواوبوو').length;
  const newFeedbackCount = feedbacks.filter((f: any) => f.status === 'نوێ' || !f.status).length;
  const activeRate = members.length > 0 ? Math.round((activeMembers / members.length) * 100) : 100;

  const deptMembersChartData = useMemo(() => {
    const rows = departments.map((d: any) => ({
      بەش: d.name?.length > 14 ? d.name.slice(0, 14) + '...' : d.name || 'بەش',
      ئەندامان: members.filter((m: any) => m.departmentId === d.id).length,
    }));
    const unassigned = members.filter((m: any) => !m.departmentId).length;
    if (unassigned > 0 || rows.length === 0) {
      rows.push({ بەش: 'دیارینەکراو', ئەندامان: unassigned });
    }
    return rows;
  }, [departments, members]);

  const monthlyActivitiesData = useMemo(() => {
    const counts = Array(12).fill(0);
    const participants = Array(12).fill(0);
    activities.forEach((a: any) => {
      if (a.date) {
        const m = new Date(a.date).getMonth();
        if (!isNaN(m) && m >= 0 && m < 12) {
          counts[m] += 1;
          participants[m] += Number(a.actualParticipants || 0);
        }
      }
    });
    return KURDISH_MONTHS.map((month: string, idx: number) => ({
      مانگ: month,
      چالاکییەکان: counts[idx],
      ئامادەبووان: participants[idx],
    }));
  }, [activities]);

  const today = new Date().toISOString().split('T')[0];
  const upcomingEvents = useMemo(
    () =>
      activities
        .filter((a: any) => (a.date || '') >= today)
        .sort((a: any, b: any) => (a.date || '').localeCompare(b.date || ''))
        .slice(0, 5),
    [activities, today]
  );

  const pendingTasks = useMemo(
    () => tasks.filter((t: any) => t.status !== 'تەواوبوو').slice(0, 5),
    [tasks]
  );

  const recentFeedbacks = useMemo(
    () =>
      [...feedbacks]
        .sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 5),
    [feedbacks]
  );

  const importantNotifications = useMemo(
    () =>
      [...notifications]
        .sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 5),
    [notifications]
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* TrendyAdmin Signature Vibrant Purple-to-Magenta Hero Banner with Glass Metric Tiles */}
      <div className="relative rounded-3xl bg-gradient-to-l from-[#047857] via-[#059669] to-[#10B981] text-white p-6 sm:p-7 shadow-[0_18px_40px_-18px_rgba(5,150,105,0.42)] overflow-hidden">
        <div className="pointer-events-none absolute -top-20 -left-12 w-64 h-64 rounded-full bg-white/14 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-[#6EE7B7]/20 blur-3xl" />
        <div className="pointer-events-none absolute top-6 right-1/3 w-32 h-32 rounded-full bg-white/8 blur-xl" />

        <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-6 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/16 border border-white/20 text-[11px] font-bold text-white/95">
              <Sparkles className="w-3.5 h-3.5" />
              داشبۆرد • {orgSettings?.branchName || 'لقی ڕاپەڕین'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
              بەخێربێیتەوە، {currentUser?.fullName || 'بەڕێوەبەر'} 👋
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 max-w-lg leading-relaxed">
              پوختەی زیندووی ئەندامان، بەشەکان، چالاکییەکان، گفتوگۆ و فیدباک بۆ ئەمڕۆ ({today})
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => onNavigate('reports')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-emerald-50 text-[#047857] text-xs sm:text-sm font-extrabold shadow-sm transition-all cursor-pointer"
              >
                <BarChart3 className="w-4 h-4" />
                بینینی شیکاری و ڕاپۆرتەکان
              </button>
              <button
                onClick={() => onNavigate('chat')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/16 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-bold backdrop-blur-xs transition-all cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                گفتوگۆ {unreadChatCount > 0 ? `(${unreadChatCount})` : ''}
              </button>
            </div>
          </div>

          {/* Translucent Glass Metric Cards inside Banner (matching TrendyAdmin screenshot) */}
          <div className="xl:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <button
              onClick={() => onNavigate('members')}
              className="text-right p-4 rounded-2xl bg-white/14 hover:bg-white/20 border border-white/20 backdrop-blur-md transition-all cursor-pointer"
            >
              <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{members.length}</p>
              <p className="text-xs text-emerald-50/90 mt-0.5 font-medium">کۆی ئەندامان</p>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                {activeRate}% چالاک
              </span>
            </button>

            <button
              onClick={() => onNavigate('departments')}
              className="text-right p-4 rounded-2xl bg-white/14 hover:bg-white/20 border border-white/20 backdrop-blur-md transition-all cursor-pointer"
            >
              <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{departments.length}</p>
              <p className="text-xs text-emerald-50/90 mt-0.5 font-medium">بەشەکانی لق</p>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                ڕێکخراو
              </span>
            </button>

            <button
              onClick={() => onNavigate('feedback_admin')}
              className="col-span-2 sm:col-span-1 text-right p-4 rounded-2xl bg-white/14 hover:bg-white/20 border border-white/20 backdrop-blur-md transition-all cursor-pointer"
            >
              <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{newFeedbackCount}</p>
              <p className="text-xs text-emerald-50/90 mt-0.5 font-medium">فیدباکی نوێ</p>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                کۆی {feedbacks.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Signature 4-Color KPI Stat Cards with Mini Sparkline Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="ئەندامانی چالاک"
          value={activeMembers}
          icon={UserCheck}
          accent="purple"
          badgeText={`${activeRate}%`}
        />
        <StatCard
          title="کۆی چالاکییەکان"
          value={activities.length}
          icon={CalendarDays}
          accent="emerald"
          badgeText="چالاکی"
        />
        <StatCard
          title="ئەرکە تەواونەکراوەکان"
          value={openTasksCount}
          icon={Clock}
          accent="amber"
          badgeText="چاوەڕوان"
        />
        <StatCard
          title="بەڵگەنامە ئەرشیفکراوەکان"
          value={documents.length}
          icon={Archive}
          accent="cyan"
          badgeText="ئەرشیف"
        />
      </div>

      {/* Modern Overview Charts (matching TrendyAdmin smooth dual-line & purple bar aesthetics) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-extrabold text-[#0F2620]">
                پوختەی چالاکی و ئامادەبووان بەپێی مانگ
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">بەراوردی چالاکییەکان و ژمارەی ئامادەبووان لە ساڵدا</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#059669]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" />
                چالاکییەکان
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#E11D48]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]" />
                ئامادەبووان
              </span>
            </div>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyActivitiesData}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#EAF2EE" />
                <XAxis dataKey="مانگ" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '16px',
                    border: '1px solid #E2ECE7',
                    boxShadow: '0 12px 28px -10px rgba(10,45,35,0.14)',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="چالاکییەکان"
                  stroke="#059669"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#059669', stroke: '#FFFFFF', strokeWidth: 2 }}
                  activeDot={{ r: 6.5, fill: '#047857' }}
                />
                <Line
                  type="monotone"
                  dataKey="ئامادەبووان"
                  stroke="#E11D48"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#E11D48', stroke: '#FFFFFF', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#BE123C' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-extrabold text-[#0F2620]">
                ئەندامان بەپێی بەشەکان
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">دابەشبوونی ئەندامان لە هەر بەشێکدا</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-bold">
              {departments.length} بەش
            </span>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptMembersChartData} barSize={28}>
                <defs>
                  <linearGradient id="trendyBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#047857" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#EAF2EE" />
                <XAxis dataKey="بەش" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  cursor={{ fill: '#F0FAF6' }}
                  contentStyle={{
                    borderRadius: '16px',
                    border: '1px solid #E2ECE7',
                    boxShadow: '0 12px 28px -10px rgba(10,45,35,0.14)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="ئەندامان" fill="url(#trendyBarGrad)" radius={[10, 10, 4, 4]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                <CalendarDays className="w-4 h-4" />
              </div>
              <h3 className="text-base font-extrabold text-[#0F2620]">چالاکی و بۆنە داهاتووەکان</h3>
            </div>
            <button
              onClick={() => onNavigate('activities')}
              className="text-xs font-bold text-[#059669] hover:bg-emerald-50 px-3 py-1 rounded-full cursor-pointer"
            >
              بینینی هەمووان
            </button>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">هیچ چالاکییەکی داهاتوو نییە.</p>
          ) : (
            <div className="space-y-2.5">
              {upcomingEvents.map((ev: any) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F6FAF8] hover:bg-[#F0F7F4] border border-[#E6F0EB] transition-colors"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0F2620]">{ev.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ev.location || 'شوێن دیارینەکراوە'} • {formatDate(ev.date)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#059669] bg-white px-3 py-1.5 rounded-xl border border-[#D9E7E0] tabular-nums">
                    {ev.time || '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#F59E0B] flex items-center justify-center">
                <MessageSquare className="w-4 h-4" />
              </div>
              <h3 className="text-base font-extrabold text-[#0F2620]">دوایین فیدباک و پێشنیاری ئەندامان</h3>
            </div>
            <button
              onClick={() => onNavigate('feedback_admin')}
              className="text-xs font-bold text-[#059669] hover:bg-emerald-50 px-3 py-1 rounded-full cursor-pointer"
            >
              بەشی فیدباک
            </button>
          </div>
          {recentFeedbacks.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">هیچ فیدباکێک نەهاتووەتەوە.</p>
          ) : (
            <div className="space-y-2.5">
              {recentFeedbacks.map((fb: any) => (
                <div
                  key={fb.id}
                  className="p-3.5 rounded-2xl bg-[#F6FAF8] hover:bg-[#F0F7F4] border border-[#E6F0EB] flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F2620] truncate">{fb.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {fb.senderName || 'ئەندام'} • {fb.category}
                    </p>
                  </div>
                  <StatusBadge status={fb.status === 'نوێ' ? 'هەڵپەسێردراو' : fb.status === 'وەڵامدراوەتەوە' ? 'تەواوبوو' : 'لە جێبەجێکردن'} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#0EA5E9] flex items-center justify-center">
                <CheckSquare className="w-4 h-4" />
              </div>
              <h3 className="text-base font-extrabold text-[#0F2620]">ئەرکە هەڵپەسێردراوەکان</h3>
            </div>
            <button
              onClick={() => onNavigate('tasks_meetings')}
              className="text-xs font-bold text-[#059669] hover:bg-emerald-50 px-3 py-1 rounded-full cursor-pointer"
            >
              بینینی هەمووان
            </button>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">هیچ ئەرکێکی تەواونەکراو نییە.</p>
          ) : (
            <div className="space-y-2.5">
              {pendingTasks.map((t: any) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F6FAF8] hover:bg-[#F0F7F4] border border-[#E6F0EB] transition-colors"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0F2620]">{t.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      بەرپرس: {t.assignee || 'دیارینەکراو'} • دوا مۆڵەت: {formatDate(t.deadline)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isOverdue(t.deadline, t.status) && <StatusBadge status="دواکەوتوو" />}
                    <StatusBadge status={t.priority || 'مامناوەند'} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <h3 className="text-base font-extrabold text-[#0F2620]">ئاگادارکردنەوە گرنگەکان</h3>
            </div>
            <button
              onClick={() => onNavigate('notifications')}
              className="text-xs font-bold text-[#059669] hover:bg-emerald-50 px-3 py-1 rounded-full cursor-pointer"
            >
              هەموو ئاگادارکردنەوەکان
            </button>
          </div>
          {importantNotifications.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">هیچ ئاگادارکردنەوەیەک نییە.</p>
          ) : (
            <div className="space-y-2.5">
              {importantNotifications.map((n: any) => (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-2xl border ${
                    n.read
                      ? 'bg-[#F6FAF8] border-[#E6F0EB]'
                      : 'bg-emerald-50/75 border-emerald-200/80'
                  }`}
                >
                  <p className="text-sm font-bold text-[#0F2620]">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODULE 2: MEMBERS MANAGEMENT (ئەندامان — هەموو ٩ خانەکە + ئەندامی بەش + Excel/Word)
// ============================================================================
function MembersModule({
  members,
  users,
  departments,
  activities,
  orgSettings,
  perms,
  onSave,
  onEnsureMemberPasswords,
  onBulkImport,
  onDelete,
  onToast,
}: any) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('هەمووان');
  const [deptFilter, setDeptFilter] = useState('هەمووان');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [viewingProfile, setViewingProfile] = useState<any>(null);
  const [printingCard, setPrintingCard] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ImportedMemberRow[]>([]);
  const [selectedImportIdx, setSelectedImportIdx] = useState<number[]>([]);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');
  const [importFileName, setImportFileName] = useState('');

  const emptyForm = {
    fullName: '',
    phone: '',
    email: '',
    departmentId: '',
    zhyarRole: '',
    address: '',
    birthDate: '',
    certificate: '',
    specialty: '',
    occupationWorkplace: '',
    joiningYear: String(new Date().getFullYear()),
    membershipNumber: '',
    loginPassword: '',
    status: 'چالاک',
    notes: '',
    photoUrl: '',
  };
  const [form, setForm] = useState<any>(emptyForm);

  const getDeptName = useCallback(
    (id?: string) => {
      if (!id) return 'دیارینەکراوە';
      return departments.find((d: any) => d.id === id)?.name || 'دیارینەکراوە';
    },
    [departments]
  );

  // Resolve member login password from either the member document or its linked user account
  const getMemberPassword = useCallback(
    (m: any): string => {
      if (!m) return '';
      if (m.loginPassword && String(m.loginPassword).trim()) {
        return String(m.loginPassword).trim();
      }
      const memNum = String(m.membershipNumber || '').trim().toLowerCase();
      const email = String(m.email || '').trim().toLowerCase();
      const linkedUser = (users || []).find(
        (u: any) =>
          (m.userId && u.id === m.userId) ||
          (memNum && String(u.membershipNumber || '').trim().toLowerCase() === memNum) ||
          (email && String(u.email || '').trim().toLowerCase() === email)
      );
      if (linkedUser?.loginPassword && String(linkedUser.loginPassword).trim()) {
        return String(linkedUser.loginPassword).trim();
      }
      return '';
    },
    [users]
  );

  // Prepare cards for printing: guarantee EVERY card has a real membershipNumber & loginPassword,
  // and persist any newly generated/synced credentials to Firestore so they work immediately for login.
  const prepareCardsWithPasswords = useCallback(
    (list: any[]) => {
      let offset = 0;
      const toPersist: any[] = [];
      const prepared = list.map((m: any) => {
        const existingPass = getMemberPassword(m);
        const existingNum = String(m.membershipNumber || '').trim();
        const finalNum = existingNum || generateMembershipNumber(members, offset++);
        const finalPass = existingPass || generateMemberPassword(6);

        if (!m.loginPassword || m.loginPassword !== finalPass || !existingNum) {
          toPersist.push({
            ...m,
            membershipNumber: finalNum,
            loginPassword: finalPass,
          });
        }

        return {
          ...m,
          membershipNumber: finalNum,
          loginPassword: finalPass,
        };
      });

      if (toPersist.length > 0 && onEnsureMemberPasswords) {
        onEnsureMemberPasswords(toPersist);
      }

      return prepared;
    },
    [getMemberPassword, members, onEnsureMemberPasswords]
  );

  const filtered = useMemo(() => {
    return members.filter((m: any) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        (m.fullName || '').toLowerCase().includes(q) ||
        (m.membershipNumber || '').toLowerCase().includes(q) ||
        (m.phone || '').includes(q) ||
        (m.zhyarRole || '').toLowerCase().includes(q) ||
        (m.specialty || '').toLowerCase().includes(q);
      const matchStatus = statusFilter === 'هەمووان' || m.status === statusFilter;
      const matchDept =
        deptFilter === 'هەمووان' ||
        (deptFilter === '__unassigned__' ? !m.departmentId : m.departmentId === deptFilter);
      return matchSearch && matchStatus && matchDept;
    });
  }, [members, search, statusFilter, deptFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      membershipNumber: generateMembershipNumber(members),
      loginPassword: generateMemberPassword(6),
    });
    setModalOpen(true);
  };

  const openEdit = (member: any) => {
    setEditing(member);
    const resolvedPass = getMemberPassword(member);
    setForm({
      ...emptyForm,
      ...member,
      membershipNumber: member.membershipNumber || generateMembershipNumber(members),
      loginPassword: resolvedPass || generateMemberPassword(6),
      joiningYear:
        member.joiningYear ||
        (member.joiningDate ? String(member.joiningDate).slice(0, 4) : String(new Date().getFullYear())),
    });
    setModalOpen(true);
  };

  const openCardPreview = (member: any) => {
    const [prepared] = prepareCardsWithPasswords([member]);
    setPrintingCard(prepared);
  };

  const handlePrintAllCards = () => {
    if (filtered.length === 0) {
      onToast('هیچ ئەندامێک نییە بۆ چاپکردنی کارتی ئەندامێتی.', 'error');
      return;
    }
    const preparedList = prepareCardsWithPasswords(filtered);
    const title =
      deptFilter !== 'هەمووان' && deptFilter !== '__unassigned__'
        ? `کارتی ئەندامانی بەشی ${getDeptName(deptFilter)}`
        : 'کارتی سەرجەم ئەندامان';
    const ok = printMembershipCards(preparedList, getDeptName, orgSettings, title);
    if (!ok) {
      onToast('تکایە ڕێگە بدە بە کردنەوەی پەنجەرەی چاپکردن (Pop-up).', 'error');
    }
  };

  const handlePrintSingleCard = (member: any) => {
    const [prepared] = prepareCardsWithPasswords([member]);
    setPrintingCard(prepared);
    const ok = printMembershipCards(
      [prepared],
      getDeptName,
      orgSettings,
      `کارتی ئەندامێتی — ${prepared.fullName}`
    );
    if (!ok) {
      onToast('تکایە ڕێگە بدە بە کردنەوەی پەنجەرەی چاپکردن (Pop-up).', 'error');
    }
  };

  const handlePhotoUpload = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400 * 1024) {
      onToast('قەبارەی وێنە نابێت لە ٤٠٠ کیلۆبایت زیاتر بێت.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((prev: any) => ({ ...prev, photoUrl: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      onToast('تکایە ناوی سیانی ئەندام بنووسە.', 'error');
      return;
    }
    await onSave(form, editing?.id || null);
    setModalOpen(false);
  };

  const toggleStatus = async (m: any) => {
    const nextStatus = m.status === 'چالاک' ? 'ناچالاک' : 'چالاک';
    await onSave({ ...m, status: nextStatus }, m.id);
  };

  const handleImportFile = async (e: any) => {
    const file: File | undefined = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    setImportFileName(file.name);
    setImportLoading(true);
    try {
      const parsed = await parseMembersFile(file);
      if (parsed.length === 0) {
        setImportRows([]);
        setSelectedImportIdx([]);
        setImportError('هیچ تۆمارێکی ئەندام لە ناو فایلەکەدا نەدۆزرایەوە. دڵنیابە ستوونی «ناوی سیانی» هەیە.');
      } else {
        setImportRows(parsed);
        setSelectedImportIdx(parsed.map((_: ImportedMemberRow, i: number) => i));
      }
    } catch (err: any) {
      setImportRows([]);
      setSelectedImportIdx([]);
      setImportError(err?.message || 'هەڵەیەک لە خوێندنەوەی فایلەکەدا ڕوویدا.');
    } finally {
      setImportLoading(false);
      e.target.value = '';
    }
  };

  const toggleImportRow = (idx: number) => {
    setSelectedImportIdx((prev: number[]) =>
      prev.includes(idx) ? prev.filter((i: number) => i !== idx) : [...prev, idx]
    );
  };

  const handleConfirmImport = async () => {
    const chosen = importRows.filter((_: ImportedMemberRow, i: number) =>
      selectedImportIdx.includes(i)
    );
    if (chosen.length === 0) {
      onToast('تکایە لانیکەم یەک ئەندام هەڵبژێرە بۆ هاوردەکردن.', 'error');
      return;
    }
    setImportLoading(true);
    try {
      await onBulkImport(chosen);
      setImportOpen(false);
      setImportRows([]);
      setSelectedImportIdx([]);
      setImportFileName('');
    } finally {
      setImportLoading(false);
    }
  };

  const handleExport = () => {
    exportMembersWorkbook('ئەندامانی-ڕێکخراوی-ژیار', 'ئەندامان', filtered, getDeptName);
    onToast('فایلی Excel (.xlsx) بە سەرکەوتوویی دابەزێنرا.', 'success');
  };

  const getMemberHistory = (memberId: string) =>
    activities.filter((a: any) => Array.isArray(a.attendees) && a.attendees.includes(memberId));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">
            بەڕێوەبردنی ئەندامان
          </h2>
          <p className="text-sm text-slate-500">
            تۆمارکردن، دیاریکردنی بەش، هاوردەکردن بە Excel/Word و چاپکردنی کارتی ئەندامێتی
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          {perms.canExport && (
            <>
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D9E7E0] bg-white hover:bg-slate-50 text-sm font-medium text-[#0F2620] cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#059669]" />
                ئێکسڵ
              </button>
              <button
                onClick={handlePrintAllCards}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#059669]/35 bg-[#ECFDF5] hover:bg-emerald-100 text-sm font-bold text-[#047857] cursor-pointer"
                title="چاپکردنی کارتی هەموو ئەندامان پێکەوە بە ژمارەی ئەندامێتی و پاسوۆردەوە"
              >
                <Printer className="w-4 h-4 text-[#059669]" />
                چاپکردنی هەموو کارتەکان ({filtered.length})
              </button>
            </>
          )}
          {perms.canCreate && (
            <>
              <button
                onClick={() => {
                  setImportRows([]);
                  setSelectedImportIdx([]);
                  setImportError('');
                  setImportFileName('');
                  setImportOpen(true);
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#C7A45B]/70 bg-amber-50/70 hover:bg-amber-100/70 text-[#7A5B1D] text-sm font-bold transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                هاوردەکردن (Excel / Word)
              </button>
              <button
                onClick={openAdd}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white shadow-sm hover:shadow-md transition-all cursor-pointer text-sm font-bold"
              >
                <Plus className="w-4 h-4" />
                زیادکردنی ئەندامی نوێ
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white/95 rounded-2xl border border-[#E2ECE7] shadow-[0_1px_8px_-4px_rgba(10,45,35,0.05)] p-4 grid grid-cols-1 md:grid-cols-3 gap-3 no-print">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            placeholder="گەڕان بەپێی ناوی سیانی، مۆبایل، پسپۆڕی یان ئەرک..."
            className="w-full pr-10 pl-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e: any) => setDeptFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
        >
          <option value="هەمووان">هەموو بەشەکان (ئەندامی بەش)</option>
          <option value="__unassigned__">بەشیان دیارینەکراوە</option>
          {departments.map((d: any) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e: any) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
        >
          <option value="هەمووان">هەموو دۆخەکان</option>
          {MEMBER_STATUSES.map((s: string) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="هیچ ئەندامێک نەدۆزرایەوە"
          subtitle="دەتوانیت ئەندامی نوێ زیاد بکەیت یان فلتەرەکانی گەڕان بگۆڕیت."
          actionLabel={perms.canCreate ? 'زیادکردنی ئەندام' : undefined}
          onAction={openAdd}
        />
      ) : (
        <div className="bg-white rounded-3xl border border-[#E2ECE7] shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)] overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600 text-xs">
              <tr>
                <th className="py-3.5 px-4 font-bold">ناوی سیانی</th>
                <th className="py-3.5 px-4 font-bold">ژ.ئەندامێتی و پاسوۆرد</th>
                <th className="py-3.5 px-4 font-bold">ئەندامی بەش</th>
                <th className="py-3.5 px-4 font-bold">ئەرک لە ژیار</th>
                <th className="py-3.5 px-4 font-bold">ژ.مۆبایل</th>
                <th className="py-3.5 px-4 font-bold">بڕوانامە / پسپۆڕی</th>
                <th className="py-3.5 px-4 font-bold">ساڵی پەیوەندی</th>
                <th className="py-3.5 px-4 font-bold">دۆخ</th>
                <th className="py-3.5 px-4 font-bold text-center no-print">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE6]">
              {filtered.map((m: any) => (
                <tr key={m.id} className="hover:bg-[#F0F7F4]/70 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {m.photoUrl ? (
                        <img
                          src={m.photoUrl}
                          alt={m.fullName}
                          className="w-9 h-9 rounded-full object-cover border border-[#D9E7E0]"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#059669]/10 text-[#059669] font-bold flex items-center justify-center shrink-0">
                          {(m.fullName || 'ئ')[0]}
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-[#0F2620]">{m.fullName}</p>
                        <p className="text-xs text-slate-500">{m.address || '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-mono text-xs font-extrabold text-[#047857]" dir="ltr">
                      {m.membershipNumber || '—'}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 mt-0.5" dir="ltr">
                      <KeyRound className="w-3 h-3 text-[#059669]" />
                      {getMemberPassword(m) || '—'}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold bg-[#ECFDF5] text-[#059669]">
                      {getDeptName(m.departmentId)}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 font-medium">{m.zhyarRole || '—'}</td>
                  <td className="py-3 px-4 text-xs text-slate-700" dir="ltr">
                    {m.phone || '—'}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    <div>{m.certificate || '—'}</div>
                    {m.specialty && <div className="text-[11px] text-slate-400">{m.specialty}</div>}
                  </td>
                  <td className="py-3 px-4 text-xs font-bold text-[#0F2620] tabular-nums">
                    {m.joiningYear || (m.joiningDate ? String(m.joiningDate).slice(0, 4) : '—')}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={m.status || 'چالاک'} />
                  </td>
                  <td className="py-3 px-4 no-print">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => setViewingProfile(m)}
                        className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#059669] cursor-pointer"
                        title="پرۆفایل"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openCardPreview(m)}
                        className="p-1.5 rounded-lg hover:bg-amber-50 text-[#9A7B36] cursor-pointer"
                        title="کارتی ئەندامێتی"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      {perms.canEdit && (
                        <>
                          <button
                            onClick={() => toggleStatus(m)}
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 cursor-pointer"
                            title="چالاککردن / ناچالاککردن"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEdit(m)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
                            title="دەستکاری"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {perms.canDelete && (
                        <button
                          onClick={() => setDeleteTarget(m)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                          title="سڕینەوە"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal — All 9 Exact Fields + ئەندامی بەش */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'دەستکاریکردنی زانیاری ئەندام' : 'تۆمارکردنی ئەندامی نوێ'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناوی سیانی *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e: any) => setForm({ ...form, fullName: e.target.value })}
              placeholder="بۆ نموونە: ئارام محەمەد عەلی"
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ژ.مۆبایل</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e: any) => setForm({ ...form, phone: e.target.value })}
              placeholder="0750xxxxxxx"
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm text-left"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئەندامی بەش</label>
            <select
              value={form.departmentId}
              onChange={(e: any) => setForm({ ...form, departmentId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            >
              <option value="">هەڵبژاردنی بەش...</option>
              {departments.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئەرک لە ژیار</label>
            <input
              type="text"
              value={form.zhyarRole}
              onChange={(e: any) => setForm({ ...form, zhyarRole: e.target.value })}
              placeholder="بۆ نموونە: بەرپرسی بەش، ئەندام..."
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ناونیشان</label>
            <input
              type="text"
              value={form.address}
              onChange={(e: any) => setForm({ ...form, address: e.target.value })}
              placeholder="شار / گەڕەک"
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ڕێکەوتی لەدایکبوون</label>
            <input
              type="date"
              value={form.birthDate}
              onChange={(e: any) => setForm({ ...form, birthDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بڕوانامە</label>
            <input
              type="text"
              value={form.certificate}
              onChange={(e: any) => setForm({ ...form, certificate: e.target.value })}
              placeholder="بەکالۆریۆس، دبلۆم، ماستەر..."
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">پسپۆڕی</label>
            <input
              type="text"
              value={form.specialty}
              onChange={(e: any) => setForm({ ...form, specialty: e.target.value })}
              placeholder="پسپۆڕی زانستی یان پیشەیی"
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">پیشە و شوێنی کارکردن</label>
            <input
              type="text"
              value={form.occupationWorkplace}
              onChange={(e: any) => setForm({ ...form, occupationWorkplace: e.target.value })}
              placeholder="بۆ نموونە: مامۆستا - قوتابخانەی فام"
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ساڵی پەیوەندی بە ڕێکخراو</label>
            <input
              type="text"
              value={form.joiningYear}
              onChange={(e: any) => setForm({ ...form, joiningYear: e.target.value })}
              placeholder="بۆ نموونە: 2024"
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm text-left"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئیمەیڵ (بۆ بەستنەوە بە هەژماری ئەندام)</label>
            <input
              type="email"
              value={form.email}
              onChange={(e: any) => setForm({ ...form, email: e.target.value })}
              placeholder="name@example.com"
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm text-left"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ژمارەی ئەندامێتی *</label>
            <input
              type="text"
              value={form.membershipNumber}
              onChange={(e: any) => setForm({ ...form, membershipNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm bg-[#F6FAF8] font-mono text-left"
              dir="ltr"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">پاسوۆردی داخڵبوون *</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={form.loginPassword}
                onChange={(e: any) => setForm({ ...form, loginPassword: e.target.value })}
                placeholder="پاسوۆرد..."
                className="flex-1 px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm bg-[#ECFDF5]/60 font-mono text-left font-bold text-[#047857]"
                dir="ltr"
                required
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, loginPassword: generateMemberPassword(6) })}
                className="px-2.5 py-2 rounded-xl border border-[#D9E7E0] bg-white hover:bg-[#ECFDF5] text-[#059669] cursor-pointer"
                title="دروستکردنی پاسوۆردی نوێ"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">دۆخی ئەندامێتی</label>
            <select
              value={form.status}
              onChange={(e: any) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            >
              {MEMBER_STATUSES.map((s: string) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">وێنەی کەسی (ئارەزوومەندانە)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="w-full text-xs text-slate-600"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#D9E7E0] text-sm cursor-pointer"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              پاشەکەوتکردن
            </button>
          </div>
        </form>
      </Modal>

      {/* Member Profile Modal */}
      <Modal
        isOpen={!!viewingProfile}
        onClose={() => setViewingProfile(null)}
        title="زانیاری تەواوی ئەندام"
        maxWidth="max-w-2xl"
      >
        {viewingProfile && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-[#E2ECE7]">
              {viewingProfile.photoUrl ? (
                <img
                  src={viewingProfile.photoUrl}
                  alt={viewingProfile.fullName}
                  className="w-16 h-16 rounded-2xl object-cover border border-[#D9E7E0]"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#059669] text-white text-2xl font-bold flex items-center justify-center">
                  {(viewingProfile.fullName || 'ئ')[0]}
                </div>
              )}
              <div>
                <h4 className="text-lg font-extrabold text-[#0F2620]">
                  {viewingProfile.fullName}
                </h4>
                <p className="text-xs font-mono text-[#059669] font-bold flex items-center gap-2" dir="ltr">
                  <span>{viewingProfile.membershipNumber || '—'}</span>
                  <span className="text-slate-400">|</span>
                  <span className="bg-[#ECFDF5] px-2 py-0.5 rounded border border-emerald-200 text-[#047857]">
                    پاسوۆرد: {getMemberPassword(viewingProfile) || '—'}
                  </span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <StatusBadge status={viewingProfile.status || 'چالاک'} />
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669]">
                    ئەندامی بەش: {getDeptName(viewingProfile.departmentId)}
                  </span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-[#F6FAF8]">
                <span className="text-xs text-slate-500 block">ژ.مۆبایل</span>
                <span className="font-bold" dir="ltr">{viewingProfile.phone || '—'}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F6FAF8]">
                <span className="text-xs text-slate-500 block">ئەرک لە ژیار</span>
                <span className="font-bold">{viewingProfile.zhyarRole || '—'}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F6FAF8]">
                <span className="text-xs text-slate-500 block">ناونیشان</span>
                <span className="font-bold">{viewingProfile.address || '—'}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F6FAF8]">
                <span className="text-xs text-slate-500 block">ڕێکەوتی لەدایکبوون</span>
                <span className="font-bold">{formatDate(viewingProfile.birthDate)}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F6FAF8]">
                <span className="text-xs text-slate-500 block">بڕوانامە</span>
                <span className="font-bold">{viewingProfile.certificate || '—'}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F6FAF8]">
                <span className="text-xs text-slate-500 block">پسپۆڕی</span>
                <span className="font-bold">{viewingProfile.specialty || '—'}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F6FAF8]">
                <span className="text-xs text-slate-500 block">پیشە و شوێنی کارکردن</span>
                <span className="font-bold">{viewingProfile.occupationWorkplace || '—'}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F6FAF8]">
                <span className="text-xs text-slate-500 block">ساڵی پەیوەندی بە ڕێکخراو</span>
                <span className="font-bold">
                  {viewingProfile.joiningYear || (viewingProfile.joiningDate ? String(viewingProfile.joiningDate).slice(0, 4) : '—')}
                </span>
              </div>
            </div>
            <div>
              <h5 className="text-sm font-bold text-[#059669] mb-2">
                مێژووی بەشداریکردن لە چالاکییەکان ({getMemberHistory(viewingProfile.id).length})
              </h5>
              {getMemberHistory(viewingProfile.id).length === 0 ? (
                <p className="text-xs text-slate-400">
                  هێشتا بەشداری لە هیچ چالاکییەکدا تۆمار نەکراوە.
                </p>
              ) : (
                <div className="space-y-2">
                  {getMemberHistory(viewingProfile.id).map((act: any) => (
                    <div
                      key={act.id}
                      className="p-2.5 rounded-xl border border-[#E2ECE7] flex justify-between text-xs"
                    >
                      <span className="font-bold">{act.title}</span>
                      <span className="text-slate-500">{formatDate(act.date)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Printable Membership Card Modal */}
      <Modal
        isOpen={!!printingCard}
        onClose={() => setPrintingCard(null)}
        title="کارتی فەرمی ئەندامێتی"
        maxWidth="max-w-lg"
      >
        {printingCard && (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-[#059669] overflow-hidden bg-white shadow-md">
              <div className="bg-[#059669] text-white p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <OrgLogo logoUrl={orgSettings.logoUrl} size="sm" showLabel={false} />
                  <div>
                    <h4 className="font-extrabold text-sm">
                      {orgSettings.orgName || 'ڕێکخراوی ژیار'}
                    </h4>
                    <p className="text-xs text-emerald-100">
                      {orgSettings.branchName || 'لقی ڕاپەڕین'}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white/20 text-white border border-white/30">
                  کارتی ئەندامێتی
                </span>
              </div>
              <div className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-1.5 text-sm">
                  <p className="text-lg font-extrabold text-[#0F2620]">
                    {printingCard.fullName}
                  </p>
                  <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-1 text-xs my-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-600">ژمارەی ئەندامێتی:</span>
                      <strong className="font-mono text-[#047857]" dir="ltr">
                        {printingCard.membershipNumber || '—'}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-600">پاسوۆردی داخڵبوون:</span>
                      <strong className="font-mono text-[#047857] bg-white px-2 py-0.5 rounded border border-emerald-200" dir="ltr">
                        {getMemberPassword(printingCard) || '—'}
                      </strong>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">
                    ئەندامی بەش: <strong>{getDeptName(printingCard.departmentId)}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    ئەرک لە ژیار: <strong>{printingCard.zhyarRole || '—'}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    ساڵی پەیوەندی: <strong>{printingCard.joiningYear || '—'}</strong>
                  </p>
                </div>
                <QRCodeSVG
                  value={String(printingCard.membershipNumber || printingCard.id || 'ZHYAR')}
                  size={88}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button
                onClick={() => handlePrintSingleCard(printingCard)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-sm font-bold shadow-sm cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                چاپکردنی کارت (تاک)
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Import from Excel / Word Modal */}
      <Modal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        title="هاوردەکردنی ئەندامان لە فایلی Excel و Word"
        maxWidth="max-w-4xl"
      >
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-[#F0F7F4] border border-[#D9E7E0] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-700 leading-relaxed max-w-xl">
              <p className="font-extrabold text-[#059669] text-sm mb-1">
                پشتگیری فایلی Excel (.xlsx, .xls, .csv) و Word (.docx) دەکات
              </p>
              <p>
                ستوونە پشتگیریکراوەکان: ناوی سیانی، ژ.مۆبایل، ئەندامی بەش، ئەرک لە ژیار، ناونیشان، ڕێکەوتی لەدایکبوون، بڕوانامە، پسپۆڕی، پیشە و شوێنی کارکردن، ساڵی پەیوەندی بە ڕێکخراو.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadMembersExcelTemplate}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#D9E7E0] hover:bg-emerald-50 text-[#059669] text-xs font-bold cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
              داگرتنی نموونەی Excel
            </button>
          </div>

          <label className="flex flex-col items-center justify-center p-7 rounded-2xl border-2 border-dashed border-[#059669]/35 bg-[#F8FCFA] hover:bg-[#ECFDF5] transition-colors cursor-pointer text-center">
            <Upload className="w-8 h-8 text-[#059669] mb-2" />
            <span className="text-sm font-extrabold text-[#0F2620]">
              {importFileName ? `فایلی هەڵبژێردراو: ${importFileName}` : 'کرتە بکە بۆ هەڵبژاردنی فایلی Excel یان Word'}
            </span>
            <span className="text-xs text-slate-500 mt-1">.xlsx • .xls • .csv • .docx</span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv,.docx"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>

          {importError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {importError}
            </div>
          )}

          {importRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0F2620]">
                  تۆمارە دۆزراوەکان: <strong className="text-[#059669]">{importRows.length}</strong> • هەڵبژێردراو:{' '}
                  <strong className="text-[#059669]">{selectedImportIdx.length}</strong>
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedImportIdx(importRows.map((_: ImportedMemberRow, i: number) => i))}
                    className="text-xs font-bold text-[#059669] hover:underline cursor-pointer"
                  >
                    هەڵبژاردنی هەمووان
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedImportIdx([])}
                    className="text-xs font-bold text-slate-500 hover:underline cursor-pointer"
                  >
                    لابردنی هەمووان
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-auto rounded-2xl border border-[#E2ECE7]">
                <table className="w-full text-right text-xs">
                  <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3 w-10 text-center">✓</th>
                      <th className="py-2.5 px-3 font-bold">ناوی سیانی</th>
                      <th className="py-2.5 px-3 font-bold">ژ.مۆبایل</th>
                      <th className="py-2.5 px-3 font-bold">ئەندامی بەش</th>
                      <th className="py-2.5 px-3 font-bold">ئەرک لە ژیار</th>
                      <th className="py-2.5 px-3 font-bold">بڕوانامە / پسپۆڕی</th>
                      <th className="py-2.5 px-3 font-bold">ساڵی پەیوەندی</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2EAE5]">
                    {importRows.map((row: ImportedMemberRow, idx: number) => {
                      const checked = selectedImportIdx.includes(idx);
                      return (
                        <tr key={idx} className={checked ? 'bg-emerald-50/35' : 'opacity-60'}>
                          <td className="py-2 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleImportRow(idx)}
                              className="w-4 h-4 accent-[#059669]"
                            />
                          </td>
                          <td className="py-2 px-3 font-bold text-[#0F2620]">{row.fullName}</td>
                          <td className="py-2 px-3" dir="ltr">{row.phone || '—'}</td>
                          <td className="py-2 px-3">{row.departmentName || '—'}</td>
                          <td className="py-2 px-3">{row.zhyarRole || '—'}</td>
                          <td className="py-2 px-3">
                            {[row.certificate, row.specialty].filter(Boolean).join(' • ') || '—'}
                          </td>
                          <td className="py-2 px-3">{row.joiningYear || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#D9E7E0] text-sm cursor-pointer"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="button"
                  disabled={importLoading || selectedImportIdx.length === 0}
                  onClick={handleConfirmImport}
                  className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] disabled:opacity-60 text-white text-sm font-bold shadow-sm cursor-pointer"
                >
                  {importLoading
                    ? 'خەریکی هاوردەکردنە...'
                    : `هاوردەکردنی (${selectedImportIdx.length}) ئەندام`}
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="سڕینەوەی ئەندام"
        message={`ئایا دڵنیایت لە سڕینەوەی ئەندام "${deleteTarget?.fullName}"؟`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await onDelete(deleteTarget.id, deleteTarget.fullName);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// MODULE 4: DEPARTMENTS MANAGEMENT (بەشەکان — ئەندامانی ناو بەش + دابەزاندنی Excel و PDF)
// ============================================================================
function DepartmentsModule({
  departments,
  members,
  activities,
  orgSettings,
  perms,
  onSave,
  onDelete,
  onAssignMemberDept,
  onToast,
}: any) {
  const participationMap = useMemo(
    () => getMemberParticipationMap(activities || []),
    [activities]
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [viewingDeptId, setViewingDeptId] = useState<string | null>(null);
  const [assignMemberId, setAssignMemberId] = useState<string>('');
  const [form, setForm] = useState({ name: '', manager: '', description: '' });

  const viewingDept = useMemo(
    () => departments.find((d: any) => d.id === viewingDeptId) || null,
    [departments, viewingDeptId]
  );

  const getDeptMembers = (deptId: string) =>
    members.filter((m: any) => m.departmentId === deptId);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onToast('تکایە ناوی بەش بنووسە.', 'error');
      return;
    }
    await onSave(form, editing?.id || null);
    setModalOpen(false);
  };

  const handleExportDeptExcel = (dept: any) => {
    const deptMembers = getDeptMembers(dept.id);
    if (deptMembers.length === 0) {
      onToast('هیچ ئەندامێک لەم بەشەدا تۆمار نەکراوە بۆ دابەزاندن.', 'error');
      return;
    }
    exportMembersWorkbook(
      `ئەندامانی-بەشی-${dept.name}`,
      dept.name,
      deptMembers,
      () => dept.name
    );
    onToast(`فایلی Excelـی ئەندامانی بەشی (${dept.name}) دابەزێنرا.`, 'success');
  };

  const handleExportDeptPdf = (dept: any) => {
    const deptMembers = getDeptMembers(dept.id);
    const opened = exportDepartmentMembersToPdf(dept, deptMembers, orgSettings);
    if (!opened) {
      onToast('تکایە ڕێگە بدە بە کردنەوەی پەنجەرەی نوێ (Pop-up) بۆ دابەزاندنی PDF.', 'error');
    }
  };

  const handleQuickAssign = async () => {
    if (!viewingDept || !assignMemberId) return;
    await onAssignMemberDept(assignMemberId, viewingDept.id, viewingDept.name);
    setAssignMemberId('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">
            بەڕێوەبردنی بەشەکان و ئەندامانی بەش
          </h2>
          <p className="text-sm text-slate-500">
            بینینی ئەندامانی هەر بەشێک و دابەزاندنی زانیاری تەواویان بە یەک کلیک بە Excel و PDF
          </p>
        </div>
        {perms.canCreate && (
          <button
            onClick={() => {
              setEditing(null);
              setForm({ name: '', manager: '', description: '' });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white shadow-sm hover:shadow-md transition-all cursor-pointer text-sm font-bold"
          >
            <Plus className="w-4 h-4" />
            دروستکردنی بەشی نوێ
          </button>
        )}
      </div>

      {departments.length === 0 ? (
        <EmptyState
          title="هیچ بەشێک دروست نەکراوە"
          subtitle="بەشەکانی لقی ڕاپەڕین لێرەدا دروست بکە تا ئەندامان بتوانن هەڵیانبژێرن."
          actionLabel={perms.canCreate ? 'دروستکردنی بەش' : undefined}
          onAction={() => {
            setEditing(null);
            setForm({ name: '', manager: '', description: '' });
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((dept: any) => {
            const deptMembers = getDeptMembers(dept.id);
            const deptConductedActs = (activities || []).filter(
              (a: any) => a.departmentId === dept.id && getActivityStatus(a) === 'ئەنجامدراوە'
            ).length;
            const topActive = getMostActiveMember(deptMembers, participationMap);
            return (
              <div
                key={dept.id}
                className="bg-white rounded-3xl border border-[#E2ECE7] p-5 flex flex-col justify-between shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)] hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0F513E]/15 to-[#1D785E]/10 text-[#059669] flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-base text-[#0F2620]">{dept.name}</h3>
                        <p className="text-xs text-slate-500">
                          بەرپرسی بەش: {dept.manager || 'دیارینەکراو'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {perms.canEdit && (
                        <button
                          onClick={() => {
                            setEditing(dept);
                            setForm({
                              name: dept.name || '',
                              manager: dept.manager || '',
                              description: dept.description || '',
                            });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                          title="دەستکاری بەش"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      {perms.canDelete && (
                        <button
                          onClick={() => setDeleteTarget(dept)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                          title="سڕینەوەی بەش"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {dept.description && (
                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                      {dept.description}
                    </p>
                  )}

                  {/* Conducted Activities & Most Active Member Highlight */}
                  <div className="mt-3.5 grid grid-cols-1 gap-2">
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#ECFDF5] border border-emerald-200/70 text-xs">
                      <span className="font-bold text-[#047857] flex items-center gap-1.5">
                        <CalendarCheck className="w-3.5 h-3.5" />
                        چالاکییە ئەنجامدراوەکانی بەش
                      </span>
                      <span className="font-extrabold text-[#047857] bg-white px-2.5 py-0.5 rounded-full border border-emerald-200 tabular-nums">
                        {deptConductedActs}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-50/85 border border-amber-200/80 text-xs gap-2">
                      <span className="font-bold text-amber-900 flex items-center gap-1.5 shrink-0">
                        <Award className="w-3.5 h-3.5 text-amber-600" />
                        چالاکترین ئەندام:
                      </span>
                      {topActive ? (
                        <span className="font-extrabold text-amber-950 truncate" title={`${topActive.member.fullName} (${topActive.count} بەشداری)`}>
                          {topActive.member.fullName} ({topActive.count})
                        </span>
                      ) : (
                        <span className="text-amber-700/70">هێشتا تۆمار نەکراوە</span>
                      )}
                    </div>
                  </div>

                  {/* Members preview inside the department card */}
                  <div className="mt-4 p-3 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold text-[#059669] flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        ئەندامانی بەش
                      </span>
                      <span className="font-extrabold text-[#059669] bg-emerald-100/80 px-2.5 py-0.5 rounded-full tabular-nums">
                        {deptMembers.length} ئەندام
                      </span>
                    </div>
                    {deptMembers.length === 0 ? (
                      <p className="text-[11px] text-slate-400">
                        هێشتا هیچ ئەندامێک لەم بەشەدا نییە.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {deptMembers.slice(0, 4).map((m: any) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-xl border border-[#E6F0EB]"
                          >
                            <span className="font-bold text-[#0F2620] truncate">{m.fullName}</span>
                            <span className="text-[11px] text-slate-500 shrink-0">
                              {m.zhyarRole || 'ئەندام'}
                            </span>
                          </div>
                        ))}
                        {deptMembers.length > 4 && (
                          <p className="text-[11px] text-[#059669] font-bold text-center pt-1">
                            + {deptMembers.length - 4} ئەندامی تر...
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* One-Click Actions: View All, Excel, PDF */}
                <div className="mt-4 pt-3.5 border-t border-[#E6F0EB] space-y-2">
                  <button
                    onClick={() => {
                      setViewingDeptId(dept.id);
                      setAssignMemberId('');
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#ECFDF5] hover:bg-[#059669] text-[#059669] hover:text-white text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    کردنەوەی لیستی تەواوی ئەندامان ({deptMembers.length})
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleExportDeptExcel(dept)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-800 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      دابەزاندن Excel
                    </button>
                    <button
                      onClick={() => handleExportDeptPdf(dept)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      دابەزاندن PDF
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Department Members Detail Modal */}
      <Modal
        isOpen={!!viewingDept}
        onClose={() => setViewingDeptId(null)}
        title={`ئەندامانی بەشی ${viewingDept?.name || ''}`}
        maxWidth="max-w-5xl"
      >
        {viewingDept && (() => {
          const deptMembers = getDeptMembers(viewingDept.id);
          const deptConductedCount = (activities || []).filter(
            (a: any) => a.departmentId === viewingDept.id && getActivityStatus(a) === 'ئەنجامدراوە'
          ).length;
          const deptTopActive = getMostActiveMember(deptMembers, participationMap);
          const otherMembers = members.filter((m: any) => m.departmentId !== viewingDept.id);
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F0F7F4] border border-[#D9E7E0]">
                <div className="text-xs space-y-1">
                  <p className="text-sm font-extrabold text-[#059669]">{viewingDept.name}</p>
                  <p className="text-slate-600">
                    بەرپرسی بەش: <strong>{viewingDept.manager || 'دیارینەکراو'}</strong> • ئەندامان:{' '}
                    <strong>{deptMembers.length}</strong> • چالاکییە ئەنجامدراوەکان:{' '}
                    <strong className="text-[#059669]">{deptConductedCount}</strong>
                  </p>
                  {deptTopActive && (
                    <p className="text-amber-800 font-bold flex items-center gap-1 pt-0.5">
                      <Award className="w-3.5 h-3.5 text-amber-600" />
                      چالاکترین ئەندامی بەش: {deptTopActive.member.fullName} ({deptTopActive.count} بەشداری)
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleExportDeptExcel(viewingDept)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    دابەزاندنی هەمووان بە Excel
                  </button>
                  <button
                    onClick={() => handleExportDeptPdf(viewingDept)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    دابەزاندنی هەمووان بە PDF
                  </button>
                </div>
              </div>

              {perms.canEdit && otherMembers.length > 0 && (
                <div className="flex flex-wrap gap-2 items-center p-3.5 rounded-2xl bg-[#FAF8F2] border border-[#E9DFC5]">
                  <select
                    value={assignMemberId}
                    onChange={(e: any) => setAssignMemberId(e.target.value)}
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#D9E7E0] bg-white text-xs"
                  >
                    <option value="">هەڵبژاردنی ئەندام بۆ زیادکردن بۆ ئەم بەشە...</option>
                    {otherMembers.map((m: any) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName} {m.phone ? `(${m.phone})` : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!assignMemberId}
                    onClick={handleQuickAssign}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    زیادکردن بۆ بەش
                  </button>
                </div>
              )}

              {deptMembers.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">
                  هیچ ئەندامێک لەم بەشەدا تۆمار نەکراوە.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#E2ECE7]">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600">
                      <tr>
                        <th className="py-3 px-3 font-bold">#</th>
                        <th className="py-3 px-3 font-bold">ناوی سیانی</th>
                        <th className="py-3 px-3 font-bold">ژ.مۆبایل</th>
                        <th className="py-3 px-3 font-bold">ئەرک لە ژیار</th>
                        <th className="py-3 px-3 font-bold">ناونیشان</th>
                        <th className="py-3 px-3 font-bold">ڕێکەوتی لەدایکبوون</th>
                        <th className="py-3 px-3 font-bold">بڕوانامە</th>
                        <th className="py-3 px-3 font-bold">پسپۆڕی</th>
                        <th className="py-3 px-3 font-bold">پیشە و شوێنی کارکردن</th>
                        <th className="py-3 px-3 font-bold">ساڵی پەیوەندی</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EFEA]">
                      {deptMembers.map((m: any, idx: number) => (
                        <tr key={m.id} className="hover:bg-[#F6FAF8]">
                          <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-bold text-[#0F2620]">{m.fullName}</td>
                          <td className="py-2.5 px-3" dir="ltr">{m.phone || '—'}</td>
                          <td className="py-2.5 px-3">{m.zhyarRole || '—'}</td>
                          <td className="py-2.5 px-3">{m.address || '—'}</td>
                          <td className="py-2.5 px-3">{formatDate(m.birthDate)}</td>
                          <td className="py-2.5 px-3">{m.certificate || '—'}</td>
                          <td className="py-2.5 px-3">{m.specialty || '—'}</td>
                          <td className="py-2.5 px-3">{m.occupationWorkplace || '—'}</td>
                          <td className="py-2.5 px-3 font-bold">
                            {m.joiningYear || (m.joiningDate ? String(m.joiningDate).slice(0, 4) : '—')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Add/Edit Department Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'دەستکاریکردنی بەش' : 'دروستکردنی بەشی نوێ'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">ناوی بەش *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e: any) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرپرسی بەش</label>
            <input
              type="text"
              value={form.manager}
              onChange={(e: any) => setForm({ ...form, manager: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">وەسف و ئەرکەکانی بەش</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e: any) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#D9E7E0] text-sm cursor-pointer"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              پاشەکەوتکردن
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="سڕینەوەی بەش"
        message={`ئایا دڵنیایت لە سڕینەوەی بەشی "${deleteTarget?.name}"؟`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await onDelete(deleteTarget.id, deleteTarget.name);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// MODULE 6: ACTIVITIES & EVENTS (چالاکی و بۆنەکان - LIST + CALENDAR + ATTENDANCE)
// ============================================================================
function ActivitiesModule({
  activities,
  departments,
  members,
  perms,
  onSave,
  onDelete,
  onToast,
}: any) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [deptFilter, setDeptFilter] = useState('هەمووان');
  const [statusFilter, setStatusFilter] = useState('هەمووان');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [attendanceTargetId, setAttendanceTargetId] = useState<string | null>(null);
  const [attendanceStartScan, setAttendanceStartScan] = useState<boolean>(false);
  const attendanceTarget = useMemo(
    () => activities.find((a: any) => a.id === attendanceTargetId) || null,
    [activities, attendanceTargetId]
  );
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());

  const emptyForm = {
    title: '',
    departmentId: '',
    manager: '',
    location: '',
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    manualStatus: 'auto',
    expectedParticipants: 0,
    actualParticipants: 0,
    outcomes: '',
    attendees: [],
  };
  const [form, setForm] = useState<any>(emptyForm);

  const getDeptName = (id?: string) => {
    if (!id) return 'گشتی / هاوبەش';
    return departments.find((d: any) => d.id === id)?.name || 'گشتی / هاوبەش';
  };

  const filtered = useMemo(() => {
    return [...activities]
      .filter((a: any) => {
        const matchD =
          deptFilter === 'هەمووان' ||
          (deptFilter === '__general__' ? !a.departmentId : a.departmentId === deptFilter);
        const st = getActivityStatus(a);
        const matchS = statusFilter === 'هەمووان' || st === statusFilter;
        return matchD && matchS;
      })
      .sort((a: any, b: any) => (b.date || '').localeCompare(a.date || ''));
  }, [activities, deptFilter, statusFilter]);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.title.trim()) {
      onToast('تکایە ناونیشانی چالاکی بنووسە.', 'error');
      return;
    }
    await onSave(
      {
        ...form,
        expectedParticipants: Number(form.expectedParticipants || 0),
        actualParticipants: Number(form.actualParticipants || 0),
      },
      editing?.id || null
    );
    setModalOpen(false);
  };

  const handleToggleNotConducted = async (activity: any) => {
    const currentStatus = getActivityStatus(activity);
    const nextManual =
      currentStatus === 'ئەنجامنەدراوە' ? 'auto' : 'not_conducted';
    await onSave({ ...activity, manualStatus: nextManual }, activity.id);
  };

  const toggleAttendee = async (activity: any, memberId: string) => {
    const current = Array.isArray(activity.attendees) ? activity.attendees : [];
    const updated = current.includes(memberId)
      ? current.filter((id: string) => id !== memberId)
      : [...current, memberId];
    await onSave(
      { ...activity, attendees: updated, actualParticipants: updated.length },
      activity.id
    );
  };

  const handleMarkAttendeesBulk = async (
    activity: any,
    nextAttendees: string[],
    notifyToast = true
  ) => {
    await onSave(
      { ...activity, attendees: nextAttendees, actualParticipants: nextAttendees.length },
      activity.id
    );
    if (notifyToast) {
      onToast(`تۆماری ئامادەبووان نوێکرایەوە (${nextAttendees.length} ئەندام).`, 'success');
    }
  };

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayJs = new Date(calYear, calMonth, 1).getDay();
  const startOffset = (firstDayJs + 1) % 7;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">
            چالاکی و بۆنەکان
          </h2>
          <p className="text-sm text-slate-500">
            بەستنەوەی چالاکییەکان بە بەشەکان؛ هەر چالاکییەک ڕێکەوتی تێپەڕێت خۆکار دەبێتە «ئەنجامدراوە» مەگەر دەستکاری بکەیت
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-white border border-[#E2ECE7] p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list' ? 'bg-[#059669] text-white' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              لیست
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'calendar' ? 'bg-[#059669] text-white' : 'text-slate-600'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              ڕۆژژمێر
            </button>
          </div>
          {perms.canCreate && (
            <button
              onClick={() => {
                setEditing(null);
                setForm(emptyForm);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white shadow-sm hover:shadow-md transition-all cursor-pointer text-sm font-bold"
            >
              <Plus className="w-4 h-4" />
              چالاکی نوێ
            </button>
          )}
        </div>
      </div>

      {/* Filters by Department & Status */}
      <div className="bg-white/95 rounded-2xl border border-[#E2ECE7] shadow-[0_1px_8px_-4px_rgba(10,45,35,0.05)] p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <select
          value={deptFilter}
          onChange={(e: any) => setDeptFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
        >
          <option value="هەمووان">هەموو بەشەکان</option>
          <option value="__general__">گشتی / هاوبەش</option>
          {departments.map((d: any) => (
            <option key={d.id} value={d.id}>
              بەشی {d.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e: any) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
        >
          <option value="هەمووان">هەموو دۆخەکان</option>
          <option value="ئەنجامدراوە">ئەنجامدراوە</option>
          <option value="ئەنجامنەدراوە">ئەنجامنەدراوە</option>
          <option value="داهاتوو">داهاتوو</option>
        </select>
      </div>

      {viewMode === 'calendar' ? (
        <div className="bg-white rounded-3xl border border-[#E2ECE7] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => {
                if (calMonth === 0) {
                  setCalMonth(11);
                  setCalYear(calYear - 1);
                } else setCalMonth(calMonth - 1);
              }}
              className="p-2 rounded-xl border border-[#E2ECE7] hover:bg-slate-50 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h3 className="font-extrabold text-[#059669]">
              {KURDISH_MONTHS[calMonth]} {calYear}
            </h3>
            <button
              onClick={() => {
                if (calMonth === 11) {
                  setCalMonth(0);
                  setCalYear(calYear + 1);
                } else setCalMonth(calMonth + 1);
              }}
              className="p-2 rounded-xl border border-[#E2ECE7] hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[11px] sm:text-xs font-bold text-slate-500 mb-2">
            {KURDISH_DAYS.map((d: any) => (
              <div key={d} className="py-1 truncate">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {Array.from({ length: startOffset }, (_: any, idx: number) => (
              <div key={`pad-${idx}`} className="min-h-[60px] sm:min-h-[80px]" />
            ))}
            {Array.from({ length: daysInMonth }, (_: any, i: number) => {
              const day = i + 1;
              const dateKey = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(
                day
              ).padStart(2, '0')}`;
              const dayActs = filtered.filter((a: any) => a.date === dateKey);
              return (
                <div
                  key={day}
                  className="min-h-[60px] sm:min-h-[80px] p-1.5 sm:p-2 rounded-xl border border-[#E2ECE7] bg-[#F6FAF8]/60 flex flex-col"
                >
                  <span className="text-xs font-bold text-slate-600">{day}</span>
                  <div className="mt-1 space-y-1">
                    {dayActs.map((a: any) => {
                      const st = getActivityStatus(a);
                      return (
                        <div
                          key={a.id}
                          className={`text-[10px] px-1.5 py-0.5 rounded text-white truncate ${
                            st === 'ئەنجامنەدراوە'
                              ? 'bg-rose-500'
                              : st === 'ئەنجامدراوە'
                              ? 'bg-[#059669]'
                              : 'bg-sky-600'
                          }`}
                          title={`${a.title} (${getDeptName(a.departmentId)} - ${st})`}
                        >
                          {a.title}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="هیچ چالاکییەک نەدۆزرایەوە"
          actionLabel={perms.canCreate ? 'زیادکردنی چالاکی' : undefined}
          onAction={() => {
            setEditing(null);
            setForm(emptyForm);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((a: any) => {
            const status = getActivityStatus(a);
            return (
              <div
                key={a.id}
                className="bg-white rounded-3xl border border-[#E2ECE7] p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#047857] bg-[#ECFDF5] px-2.5 py-1 rounded-xl border border-emerald-200/70">
                      <Building2 className="w-3.5 h-3.5" />
                      بەشی {getDeptName(a.departmentId)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={status} />
                      <span className="text-xs font-bold text-slate-600 bg-[#F6FAF8] px-2.5 py-0.5 rounded-full border border-[#E6F0EB]">
                        {formatDate(a.date)}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-extrabold text-base text-[#0F2620]">{a.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    شوێن: {a.location || '—'} • کاتژمێر: {a.time || '—'} • بەرپرس: {a.manager || '—'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-[#F6FAF8] border border-[#E6F0EB]">
                      پێشبینیکراو: <strong>{a.expectedParticipants || 0}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#F6FAF8] border border-[#E6F0EB]">
                      ئامادەبوو: <strong>{a.actualParticipants || 0}</strong>
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E6F0EB] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        setAttendanceStartScan(false);
                        setAttendanceTargetId(a.id);
                      }}
                      className="text-xs font-bold text-[#059669] hover:underline cursor-pointer"
                    >
                      ئامادەبووان ({(a.attendees || []).length})
                    </button>
                    <button
                      onClick={() => {
                        setAttendanceStartScan(true);
                        setAttendanceTargetId(a.id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ECFDF5] hover:bg-[#059669] text-[#047857] hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                      title="سکانکردنی کارتی QRـی ئەندامان بە کامێرا"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      سکان QR
                    </button>
                    {perms.canEdit && (
                      <button
                        onClick={() => handleToggleNotConducted(a)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                          status === 'ئەنجامنەدراوە'
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        }`}
                      >
                        {status === 'ئەنجامنەدراوە'
                          ? 'گەڕاندنەوە بۆ خۆکار/ئەنجامدراو'
                          : 'نیشانەکردن وەک ئەنجامنەدراو'}
                      </button>
                    )}
                  </div>
                  <div className="flex gap-1">
                    {perms.canEdit && (
                      <button
                        onClick={() => {
                          setEditing(a);
                          setForm({ ...emptyForm, ...a, manualStatus: a.manualStatus || 'auto' });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                    {perms.canDelete && (
                      <button
                        onClick={() => setDeleteTarget(a)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'دەستکاریکردنی چالاکی' : 'تۆمارکردنی چالاکی نوێ'}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناونیشانی چالاکی *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e: any) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەشی پەیوەندیدار</label>
            <select
              value={form.departmentId}
              onChange={(e: any) => setForm({ ...form, departmentId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            >
              <option value="">گشتی / هاوبەش</option>
              {departments.map((d: any) => (
                <option key={d.id} value={d.id}>
                  بەشی {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">دۆخی ئەنجامدان</label>
            <select
              value={form.manualStatus}
              onChange={(e: any) => setForm({ ...form, manualStatus: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            >
              <option value="auto">خۆکار (ڕێکەوتی تێپەڕی دەبێتە ئەنجامدراوە)</option>
              <option value="conducted">ئەنجامدراوە</option>
              <option value="not_conducted">ئەنجامنەدراوە</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرپرسی چالاکی</label>
            <input
              type="text"
              value={form.manager}
              onChange={(e: any) => setForm({ ...form, manager: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ڕێکەوت</label>
            <input
              type="date"
              value={form.date}
              onChange={(e: any) => setForm({ ...form, date: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">کاتژمێر</label>
            <input
              type="time"
              value={form.time}
              onChange={(e: any) => setForm({ ...form, time: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">شوێن</label>
            <input
              type="text"
              value={form.location}
              onChange={(e: any) => setForm({ ...form, location: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەشداربووانی پێشبینیکراو</label>
            <input
              type="number"
              value={form.expectedParticipants}
              onChange={(e: any) => setForm({ ...form, expectedParticipants: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئامادەبووانی ڕاستەقینە</label>
            <input
              type="number"
              value={form.actualParticipants}
              onChange={(e: any) => setForm({ ...form, actualParticipants: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ئەنجام و دەرەنجامەکان</label>
            <textarea
              rows={2}
              value={form.outcomes}
              onChange={(e: any) => setForm({ ...form, outcomes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#D9E7E0] text-sm cursor-pointer"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              پاشەکەوتکردن
            </button>
          </div>
        </form>
      </Modal>

      {/* Attendance Manager & Live QR Scanner Modal */}
      <AttendanceModal
        isOpen={!!attendanceTarget}
        onClose={() => {
          setAttendanceTargetId(null);
          setAttendanceStartScan(false);
        }}
        activity={attendanceTarget}
        members={members}
        departments={departments}
        initialScanMode={attendanceStartScan}
        onToggleAttendee={toggleAttendee}
        onMarkAttendeesBulk={handleMarkAttendeesBulk}
        onToast={onToast}
        Modal={Modal}
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="سڕینەوەی چالاکی"
        message={`ئایا دڵنیایت لە سڕینەوەی چالاکی "${deleteTarget?.title}"؟`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await onDelete(deleteTarget.id, deleteTarget.title);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// MODULE 7: TASKS & MEETINGS (ئەرک و کۆبوونەوەکان)
// ============================================================================
function TasksMeetingsModule({
  tasks,
  meetings,
  perms,
  onSaveTask,
  onDeleteTask,
  onSaveMeeting,
  onDeleteMeeting,
  onToast,
}: any) {
  const [subTab, setSubTab] = useState('tasks');
  const [taskModal, setTaskModal] = useState(false);
  const [meetingModal, setMeetingModal] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [editingMeeting, setEditingMeeting] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const emptyTask = {
    title: '',
    assignee: '',
    deadline: new Date().toISOString().split('T')[0],
    priority: 'مامناوەند',
    status: 'چاوەڕوان',
    notes: '',
  };
  const [taskForm, setTaskForm] = useState<any>(emptyTask);

  const emptyMeeting = {
    title: '',
    date: new Date().toISOString().split('T')[0],
    location: '',
    participants: '',
    agenda: '',
    minutes: '',
    decisions: '',
  };
  const [meetingForm, setMeetingForm] = useState<any>(emptyMeeting);

  const createFollowUpTask = async (meeting: any) => {
    await onSaveTask(
      {
        title: `بەدواداچوونی کۆبوونەوە: ${meeting.title}`,
        assignee: '',
        deadline: new Date().toISOString().split('T')[0],
        priority: 'بەرز',
        status: 'چاوەڕوان',
        notes: meeting.decisions || '',
      },
      null
    );
    onToast('ئەرکی بەدواداچوون بە سەرکەوتوویی دروستکرا.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">
            ئەرک و کۆبوونەوەکان
          </h2>
          <p className="text-sm text-slate-500">
            دابەشکردنی ئەرکەکان و تۆمارکردنی کۆنووسی کۆبوونەوەکان
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab('tasks')}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              subTab === 'tasks'
                ? 'bg-[#059669] text-white'
                : 'bg-white border border-[#E2ECE7] text-slate-600'
            }`}
          >
            ئەرکەکان ({tasks.length})
          </button>
          <button
            onClick={() => setSubTab('meetings')}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              subTab === 'meetings'
                ? 'bg-[#059669] text-white'
                : 'bg-white border border-[#E2ECE7] text-slate-600'
            }`}
          >
            کۆبوونەوەکان ({meetings.length})
          </button>
        </div>
      </div>

      {subTab === 'tasks' ? (
        <div className="space-y-4">
          {perms.canCreate && (
            <div className="flex justify-end">
              <button
                onClick={() => {
                  setEditingTask(null);
                  setTaskForm(emptyTask);
                  setTaskModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                ئەرکی نوێ
              </button>
            </div>
          )}
          {tasks.length === 0 ? (
            <EmptyState title="هیچ ئەرکێک تۆمار نەکراوە" />
          ) : (
            <div className="space-y-3">
              {tasks.map((t: any) => (
                <div
                  key={t.id}
                  className="bg-white rounded-2xl border border-[#E2ECE7] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-[#0F2620]">{t.title}</h4>
                      {isOverdue(t.deadline, t.status) && <StatusBadge status="دواکەوتوو" />}
                      <StatusBadge status={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      بەرپرس: {t.assignee || 'دیارینەکراو'} • دوا مۆڵەت: {formatDate(t.deadline)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {perms.canEdit && (
                      <button
                        onClick={() => {
                          setEditingTask(t);
                          setTaskForm({ ...emptyTask, ...t });
                          setTaskModal(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                    {perms.canDelete && (
                      <button
                        onClick={() => setDeleteTarget({ type: 'task', item: t })}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {perms.canCreate && (
            <div className="flex justify-end">
              <button
                onClick={() => {
                  setEditingMeeting(null);
                  setMeetingForm(emptyMeeting);
                  setMeetingModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                کۆبوونەوەی نوێ
              </button>
            </div>
          )}
          {meetings.length === 0 ? (
            <EmptyState title="هیچ کۆبوونەوەیەک تۆمار نەکراوە" />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {meetings.map((m: any) => (
                <div
                  key={m.id}
                  className="bg-white rounded-2xl border border-[#E2ECE7] p-5 space-y-2.5"
                >
                  <div className="flex justify-between items-start">
                    <h4 className="font-extrabold text-[#0F2620]">{m.title}</h4>
                    <span className="text-xs font-bold text-[#059669]">{formatDate(m.date)}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    شوێن: {m.location || '—'} • بەشداربووان: {m.participants || '—'}
                  </p>
                  {m.decisions && (
                    <div className="p-2.5 rounded-xl bg-[#F6FAF8] text-xs text-slate-700">
                      <strong>بڕیارەکان:</strong> {m.decisions}
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#E2ECE7] flex items-center justify-between">
                    {perms.canCreate && (
                      <button
                        onClick={() => createFollowUpTask(m)}
                        className="text-xs font-bold text-[#059669] hover:underline"
                      >
                        + دروستکردنی ئەرکی بەدواداچوون
                      </button>
                    )}
                    <div className="flex gap-1">
                      {perms.canEdit && (
                        <button
                          onClick={() => {
                            setEditingMeeting(m);
                            setMeetingForm({ ...emptyMeeting, ...m });
                            setMeetingModal(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      {perms.canDelete && (
                        <button
                          onClick={() => setDeleteTarget({ type: 'meeting', item: m })}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Task Modal */}
      <Modal
        isOpen={taskModal}
        onClose={() => setTaskModal(false)}
        title={editingTask ? 'دەستکاریکردنی ئەرک' : 'زیادکردنی ئەرکی نوێ'}
      >
        <form
          onSubmit={async (e: any) => {
            e.preventDefault();
            await onSaveTask(taskForm, editingTask?.id);
            setTaskModal(false);
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناونیشانی ئەرک *</label>
            <input
              type="text"
              value={taskForm.title}
              onChange={(e: any) => setTaskForm({ ...taskForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">کەسی بەرپرس</label>
            <input
              type="text"
              value={taskForm.assignee}
              onChange={(e: any) => setTaskForm({ ...taskForm, assignee: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">دوا مۆڵەت</label>
            <input
              type="date"
              value={taskForm.deadline}
              onChange={(e: any) => setTaskForm({ ...taskForm, deadline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">لەپێشینەیی</label>
            <select
              value={taskForm.priority}
              onChange={(e: any) => setTaskForm({ ...taskForm, priority: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            >
              {TASK_PRIORITIES.map((p: any) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">دۆخ</label>
            <select
              value={taskForm.status}
              onChange={(e: any) => setTaskForm({ ...taskForm, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            >
              {TASK_STATUSES.map((s: string) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTaskModal(false)}
              className="px-4 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              پاشەکەوتکردن
            </button>
          </div>
        </form>
      </Modal>

      {/* Meeting Modal */}
      <Modal
        isOpen={meetingModal}
        onClose={() => setMeetingModal(false)}
        title={editingMeeting ? 'دەستکاریکردنی کۆبوونەوە' : 'تۆمارکردنی کۆبوونەوەی نوێ'}
      >
        <form
          onSubmit={async (e: any) => {
            e.preventDefault();
            await onSaveMeeting(meetingForm, editingMeeting?.id);
            setMeetingModal(false);
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناونیشانی کۆبوونەوە *</label>
            <input
              type="text"
              value={meetingForm.title}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ڕێکەوت</label>
            <input
              type="date"
              value={meetingForm.date}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, date: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">شوێن</label>
            <input
              type="text"
              value={meetingForm.location}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, location: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">بەشداربووان</label>
            <input
              type="text"
              value={meetingForm.participants}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, participants: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">بەرنامەی کار</label>
            <textarea
              rows={2}
              value={meetingForm.agenda}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, agenda: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">کۆنووسی کۆبوونەوە</label>
            <textarea
              rows={2}
              value={meetingForm.minutes}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, minutes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">بڕیارەکان</label>
            <textarea
              rows={2}
              value={meetingForm.decisions}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, decisions: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMeetingModal(false)}
              className="px-4 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              پاشەکەوتکردن
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="سڕینەوەی تۆمار"
        message={`ئایا دڵنیایت لە سڕینەوەی "${deleteTarget?.item?.title}"؟`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget.type === 'task') {
            await onDeleteTask(deleteTarget.item.id, deleteTarget.item.title);
          } else {
            await onDeleteMeeting(deleteTarget.item.id, deleteTarget.item.title);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// MODULE 8: DIGITAL ARCHIVE (ئەرشیفی دیجیتاڵی)
// ============================================================================
function ArchiveModule({
  documents,
  perms,
  currentUser,
  onSave,
  onDelete,
  onToast,
}: any) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('هەمووان');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [previewDoc, setPreviewDoc] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const emptyForm = {
    title: '',
    docNumber: '',
    category: DOCUMENT_CATEGORIES[0],
    docDate: new Date().toISOString().split('T')[0],
    sender: '',
    recipient: '',
    confidentiality: 'ئاسایی',
    fileName: '',
    fileType: '',
    fileData: '',
    version: 1,
    uploadedBy: currentUser?.fullName || '',
  };
  const [form, setForm] = useState<any>(emptyForm);

  const filtered = useMemo(
    () =>
      documents.filter((d: any) => {
        if (!perms.canViewConfidential && d.confidentiality === 'زۆر نهێنی') return false;
        const q = search.trim().toLowerCase();
        const matchQ =
          !q ||
          (d.title || '').toLowerCase().includes(q) ||
          (d.docNumber || '').toLowerCase().includes(q);
        const matchC = catFilter === 'هەمووان' || d.category === catFilter;
        return matchQ && matchC;
      }),
    [documents, search, catFilter, perms.canViewConfidential]
  );

  const handleFileChange = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 700 * 1024) {
      onToast('قەبارەی فایل نابێت لە ٧٠٠ کیلۆبایت زیاتر بێت.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev: any) => ({
        ...prev,
        fileName: file.name,
        fileType: file.type,
        fileData: reader.result,
        version: editing ? (prev.version || 1) + 1 : 1,
      }));
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">
            ئەرشیفی دیجیتاڵی
          </h2>
          <p className="text-sm text-slate-500">
            هەڵگرتن و بەڕێوەبردنی نووسراو، بڕیار و بەڵگەنامە فەرمییەکان
          </p>
        </div>
        {perms.canCreate && (
          <button
            onClick={() => {
              setEditing(null);
              setForm({ ...emptyForm, uploadedBy: currentUser?.fullName || '' });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            بارکردنی بەڵگەنامە
          </button>
        )}
      </div>

      <div className="bg-white/95 rounded-2xl border border-[#E2ECE7] shadow-[0_1px_8px_-4px_rgba(10,45,35,0.05)] p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            placeholder="گەڕان بەپێی ناونیشان یان ژمارەی نووسراو..."
            className="w-full pr-10 pl-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e: any) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
        >
          <option value="هەمووان">هەموو پۆلێنەکان</option>
          {DOCUMENT_CATEGORIES.map((c: string) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="هیچ بەڵگەنامەیەک نەدۆزرایەوە" />
      ) : (
        <div className="bg-white rounded-3xl border border-[#E2ECE7] shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)] overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600 text-xs">
              <tr>
                <th className="py-3.5 px-4 font-bold">ناونیشان</th>
                <th className="py-3.5 px-4 font-bold">ژمارە</th>
                <th className="py-3.5 px-4 font-bold">پۆلێن</th>
                <th className="py-3.5 px-4 font-bold">ڕێکەوت</th>
                <th className="py-3.5 px-4 font-bold">نهێنیبوون</th>
                <th className="py-3.5 px-4 font-bold">وەشان</th>
                <th className="py-3.5 px-4 font-bold text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE6]">
              {filtered.map((d: any) => (
                <tr key={d.id} className="hover:bg-[#F0F7F4]/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-[#0F2620]">{d.title}</td>
                  <td className="py-3 px-4 font-mono text-xs">{d.docNumber || '—'}</td>
                  <td className="py-3 px-4 text-xs">{d.category}</td>
                  <td className="py-3 px-4 text-xs">{formatDate(d.docDate)}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={d.confidentiality || 'ئاسایی'} />
                  </td>
                  <td className="py-3 px-4 text-xs font-bold">v{d.version || 1}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => setPreviewDoc(d)}
                        className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#059669]"
                        title="بینین"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {d.fileData && (
                        <a
                          href={d.fileData}
                          download={d.fileName || 'document'}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"
                          title="داگرتن"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      )}
                      {perms.canEdit && (
                        <button
                          onClick={() => {
                            setEditing(d);
                            setForm({ ...emptyForm, ...d });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      {perms.canDelete && (
                        <button
                          onClick={() => setDeleteTarget(d)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'دەستکاریکردنی بەڵگەنامە' : 'بارکردنی بەڵگەنامەی نوێ'}
      >
        <form
          onSubmit={async (e: any) => {
            e.preventDefault();
            await onSave(form, editing?.id);
            setModalOpen(false);
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناونیشانی بەڵگەنامە *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e: any) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ژمارەی نووسراو</label>
            <input
              type="text"
              value={form.docNumber}
              onChange={(e: any) => setForm({ ...form, docNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">پۆلێن</label>
            <select
              value={form.category}
              onChange={(e: any) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            >
              {DOCUMENT_CATEGORIES.map((c: string) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ڕێکەوتی بەڵگەنامە</label>
            <input
              type="date"
              value={form.docDate}
              onChange={(e: any) => setForm({ ...form, docDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئاستی نهێنیبوون</label>
            <select
              value={form.confidentiality}
              onChange={(e: any) => setForm({ ...form, confidentiality: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            >
              {CONFIDENTIALITY_LEVELS.map((l: string) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">نێردەر</label>
            <input
              type="text"
              value={form.sender}
              onChange={(e: any) => setForm({ ...form, sender: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">وەرگر</label>
            <input
              type="text"
              value={form.recipient}
              onChange={(e: any) => setForm({ ...form, recipient: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">هاوپێچکردنی فایل (PDF / وێنە)</label>
            <input
              type="file"
              accept=".pdf,image/*,.doc,.docx,.xls,.xlsx"
              onChange={handleFileChange}
              className="w-full text-xs"
            />
            {form.fileName && (
              <p className="text-xs text-[#059669] mt-1">فایلی هەڵبژێردراو: {form.fileName}</p>
            )}
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              پاشەکەوتکردن
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || 'پێشبینینی بەڵگەنامە'}
      >
        {previewDoc && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-xs bg-[#F6FAF8] p-3 rounded-xl">
              <div>ژمارە: <strong>{previewDoc.docNumber || '—'}</strong></div>
              <div>پۆلێن: <strong>{previewDoc.category}</strong></div>
              <div>نێردەر: <strong>{previewDoc.sender || '—'}</strong></div>
              <div>وەرگر: <strong>{previewDoc.recipient || '—'}</strong></div>
            </div>
            {previewDoc.fileData ? (
              previewDoc.fileType?.startsWith('image/') ? (
                <img
                  src={previewDoc.fileData}
                  alt={previewDoc.title}
                  className="max-h-96 mx-auto rounded-xl border border-[#E2ECE7]"
                />
              ) : previewDoc.fileType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.fileData}
                  title={previewDoc.title}
                  className="w-full h-96 rounded-xl border border-[#E2ECE7]"
                />
              ) : (
                <p className="text-sm text-center py-6 text-slate-500">
                  ئەم جۆرە فایلە دەتوانیت دابەزێنیت: {previewDoc.fileName}
                </p>
              )
            ) : (
              <p className="text-sm text-center py-6 text-slate-400">
                هیچ فایلێک هاوپێچ نەکراوە.
              </p>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="سڕینەوەی بەڵگەنامە"
        message={`ئایا دڵنیایت لە سڕینەوەی "${deleteTarget?.title}"؟`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await onDelete(deleteTarget.id, deleteTarget.title);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// ============================================================================
// MODULE 10: NOTIFICATIONS (ئاگادارکردنەوەکان)
// ============================================================================
function NotificationsModule({ notifications, onMarkRead, onMarkAllRead }: any) {
  const [filter, setFilter] = useState('all');
  const filtered = useMemo(
    () =>
      [...notifications]
        .filter((n: any) => (filter === 'unread' ? !n.read : true))
        .sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    [notifications, filter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">
            ناوەندی ئاگادارکردنەوەکان
          </h2>
          <p className="text-sm text-slate-500">ئاگاداربوون لە نوێکاری و چالاکییەکانی سیستەم</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter(filter === 'all' ? 'unread' : 'all')}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E2ECE7] text-xs font-bold"
          >
            {filter === 'all' ? 'تەنها نەخوێنراوەکان' : 'پیشاندانی هەمووان'}
          </button>
          <button
            onClick={onMarkAllRead}
            className="px-4 py-2 rounded-xl bg-[#059669] text-white text-xs font-bold"
          >
            نیشانەکردنی هەمووان وەک خوێنراو
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="هیچ ئاگادارکردنەوەیەک نییە" />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n: any) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                n.read
                  ? 'bg-white border-[#E2ECE7]'
                  : 'bg-emerald-50/70 border-emerald-200'
              }`}
            >
              <div>
                <h4 className="text-sm font-bold text-[#0F2620]">{n.title}</h4>
                <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  {n.createdAt ? new Date(n.createdAt).toLocaleString('ku') : ''}
                </span>
              </div>
              {!n.read && (
                <button
                  onClick={() => onMarkRead(n.id)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#E2ECE7] text-xs font-bold text-[#059669]"
                >
                  خوێندرایەوە
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MODULE 11: USERS, GRANULAR PERMISSIONS & AUDIT LOGS (پێدانی دەسەڵات بە ئەندامان)
// ============================================================================
function UsersModule({ users, auditLogs, perms, onSaveUser, onToast }: any) {
  const [tab, setTab] = useState('users');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({
    fullName: '',
    membershipNumber: '',
    email: '',
    password: '',
    role: 'ئەندام',
    active: true,
    allowedModules: [] as string[],
    permissions: { ...DEFAULT_ROLE_PERMISSIONS['ئەندام'] },
  });

  if (!perms.canManageUsers) {
    return (
      <EmptyState
        title="دەسەڵاتی پێویستت نییە"
        subtitle="تەنها بەڕێوەبەری سیستەم دەتوانێت دەسەڵات بدات بە ئەندامان و بەکارهێنەران بەڕێوەببات."
      />
    );
  }

  const openEditUser = (u: any) => {
    setEditing(u);
    setForm({
      fullName: u.fullName || '',
      membershipNumber: u.membershipNumber || '',
      email: u.email || '',
      password: '',
      role: u.role || 'ئەندام',
      active: u.active !== false,
      allowedModules: getUserAllowedModules(u),
      permissions: getUserPermissions(u),
    });
    setModalOpen(true);
  };

  const openNewUser = () => {
    setEditing(null);
    setForm({
      fullName: '',
      membershipNumber: '',
      email: '',
      password: '',
      role: 'ئەندام',
      active: true,
      allowedModules: [],
      permissions: { ...DEFAULT_ROLE_PERMISSIONS['ئەندام'] },
    });
    setModalOpen(true);
  };

  const handleRolePresetChange = (newRole: string) => {
    setForm((prev: any) => ({
      ...prev,
      role: newRole,
      allowedModules: [...(DEFAULT_ROLE_MODULES[newRole] || [])],
      permissions: { ...(DEFAULT_ROLE_PERMISSIONS[newRole] || DEFAULT_ROLE_PERMISSIONS['ئەندام']) },
    }));
  };

  const toggleModule = (modId: string) => {
    setForm((prev: any) => {
      const current: string[] = Array.isArray(prev.allowedModules) ? prev.allowedModules : [];
      const next = current.includes(modId)
        ? current.filter((m: string) => m !== modId)
        : [...current, modId];
      return { ...prev, allowedModules: next };
    });
  };

  const togglePerm = (permKey: string) => {
    setForm((prev: any) => ({
      ...prev,
      permissions: {
        ...(prev.permissions || {}),
        [permKey]: !prev.permissions?.[permKey],
      },
    }));
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.fullName.trim() || (!form.membershipNumber.trim() && !form.email.trim())) {
      onToast('تکایە ناو و ژمارەی ئەندامێتی بنووسە.', 'error');
      return;
    }
    if (!editing && !form.password.trim()) {
      onToast('تکایە وشەی نهێنی بۆ هەژماری نوێ بنووسە.', 'error');
      return;
    }

    const payload: any = {
      fullName: form.fullName.trim(),
      membershipNumber: form.membershipNumber.trim().toUpperCase(),
      email: form.email.trim().toLowerCase(),
      role: form.role,
      active: form.active !== false,
      allowedModules:
        form.role === 'بەڕێوەبەری سیستەم' ? ALL_ADMIN_MODULE_IDS : form.allowedModules || [],
      permissions:
        form.role === 'بەڕێوەبەری سیستەم'
          ? { ...DEFAULT_ROLE_PERMISSIONS['بەڕێوەبەری سیستەم'] }
          : form.permissions || DEFAULT_ROLE_PERMISSIONS['ئەندام'],
    };

    if (form.password.trim()) {
      payload.passwordHash = await hashPassword(form.password.trim());
      payload.loginPassword = form.password.trim();
      payload.password = '';
    }

    await onSaveUser(payload, editing?.id || null);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">
            بەکارهێنەران و پێدانی دەسەڵات بە ئەندامان
          </h2>
          <p className="text-sm text-slate-500">
            بەڕێوەبەری سیستەم دەتوانێت بۆ هەر ئەندامێک دیاری بکات کام بەش و کام کردارەی بۆ بکرێتەوە
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTab('users')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === 'users'
                ? 'bg-[#059669] text-white'
                : 'bg-white border border-[#D9E7E0]'
            }`}
          >
            بەکارهێنەران و دەسەڵات ({users.length})
          </button>
          <button
            onClick={() => setTab('roles')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === 'roles'
                ? 'bg-[#059669] text-white'
                : 'bg-white border border-[#D9E7E0]'
            }`}
          >
            دەسەڵاتە بنەڕەتییەکان
          </button>
          <button
            onClick={() => setTab('audit')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === 'audit'
                ? 'bg-[#059669] text-white'
                : 'bg-white border border-[#D9E7E0]'
            }`}
          >
            تۆماری چالاکی
          </button>
        </div>
      </div>

      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={openNewUser}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              دروستکردنی هەژماری نوێ
            </button>
          </div>
          <div className="bg-white rounded-3xl border border-[#E2ECE7] shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)] overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600 text-xs">
                <tr>
                  <th className="py-3.5 px-4 font-bold">ناوی سیانی</th>
                  <th className="py-3.5 px-4 font-bold">ژ.ئەندامێتی / ئیمەیڵ</th>
                  <th className="py-3.5 px-4 font-bold">ڕۆڵ</th>
                  <th className="py-3.5 px-4 font-bold">بەشە ڕێگەپێدراوەکان</th>
                  <th className="py-3.5 px-4 font-bold">دۆخ</th>
                  <th className="py-3.5 px-4 font-bold text-center">دەسەڵات و دەستکاری</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAE6]">
                {users.map((u: any) => {
                  const mods = getUserAllowedModules(u);
                  return (
                    <tr key={u.id} className="hover:bg-[#F0F7F4]/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-[#0F2620]">{u.fullName}</td>
                      <td className="py-3 px-4 text-xs" dir="ltr">
                        <div className="font-mono font-bold text-[#047857]">{u.membershipNumber || '—'}</div>
                        {u.email && <div className="text-[11px] text-slate-400">{u.email}</div>}
                      </td>
                      <td className="py-3 px-4 text-xs font-bold text-[#059669]">{u.role}</td>
                      <td className="py-3 px-4">
                        {u.role === 'بەڕێوەبەری سیستەم' ? (
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                            هەموو بەشەکان (تەواو)
                          </span>
                        ) : mods.length === 0 ? (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                            تەنها پۆرتاڵی ئەندام
                          </span>
                        ) : (
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            پۆرتاڵی ئەندام + {mods.length} بەشی کارگێڕی
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={u.active !== false ? 'چالاک' : 'ناچالاک'} />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => openEditUser(u)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ECFDF5] hover:bg-[#059669] text-[#059669] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          پێدانی دەسەڵات
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div className="bg-white rounded-3xl border border-[#E2ECE7] shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)] overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7]">
              <tr>
                <th className="py-3 px-4 font-bold">ڕۆڵ</th>
                <th className="py-3 px-3 text-center">زیادکردن</th>
                <th className="py-3 px-3 text-center">دەستکاری</th>
                <th className="py-3 px-3 text-center">سڕینەوە</th>
                <th className="py-3 px-3 text-center">بەکارهێنەران</th>
                <th className="py-3 px-3 text-center">ڕێکخستنەکان</th>
                <th className="py-3 px-3 text-center">هەناردەکردن</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE6]">
              {ROLES.map((r: string) => {
                const p = DEFAULT_ROLE_PERMISSIONS[r];
                return (
                  <tr key={r}>
                    <td className="py-3 px-4 font-bold">{r}</td>
                    {[
                      p.canCreate,
                      p.canEdit,
                      p.canDelete,
                      p.canManageUsers,
                      p.canManageSettings,
                      p.canExport,
                    ].map((v: boolean, i: number) => (
                      <td key={i} className="py-3 px-3 text-center">
                        {v ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                        ) : (
                          <XCircle className="w-4 h-4 text-slate-300 mx-auto" />
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white rounded-3xl border border-[#E2ECE7] p-5 space-y-2">
          {auditLogs.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">
              هیچ تۆمارێکی چالاکی نییە.
            </p>
          ) : (
            [...auditLogs]
              .sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''))
              .slice(0, 40)
              .map((log: any) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-[#F6FAF8] border border-[#E2ECE7] flex flex-wrap justify-between text-xs gap-2"
                >
                  <div>
                    <strong className="text-[#059669]">{log.actor}</strong>: {log.action}
                  </div>
                  <span className="text-slate-400">
                    {log.createdAt ? new Date(log.createdAt).toLocaleString('ku') : ''}
                  </span>
                </div>
              ))
          )}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `ڕێکخستنی دەسەڵاتی: ${editing.fullName}` : 'دروستکردنی هەژماری نوێ'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">ناوی تەواو *</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e: any) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">ژمارەی ئەندامێتی *</label>
              <input
                type="text"
                value={form.membershipNumber}
                onChange={(e: any) => setForm({ ...form, membershipNumber: e.target.value })}
                placeholder="ZHY-RPR-1001"
                className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm text-left font-mono uppercase"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">ئیمەیڵ (تەنها بۆ چوونەژوورەوەی بەڕێوەبەر)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e: any) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm text-left"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                {editing ? 'وشەی نهێنی نوێ (بەتاڵی بهێڵە ئەگەر نایگۆڕیت)' : 'وشەی نهێنی *'}
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e: any) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm text-left"
                dir="ltr"
                required={!editing}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">ڕۆڵی گشتی (قالب)</label>
              <select
                value={form.role}
                onChange={(e: any) => handleRolePresetChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
              >
                {ROLES.map((r: string) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F0F7F4] border border-[#D9E7E0] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-[#059669]">
                  بەشە ڕێگەپێدراوەکانی سیستەم بۆ ئەم ئەندامە
                </h4>
                <p className="text-[11px] text-slate-500">
                  تەنها ئەو بەشانەی لێرەدا دیاری دەکرێن لە مێنووی ئەندامەکەدا دەکرێنەوە
                </p>
              </div>
              {form.role !== 'بەڕێوەبەری سیستەم' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setForm((p: any) => ({ ...p, allowedModules: [...ALL_ADMIN_MODULE_IDS] }))}
                    className="text-xs font-bold text-[#059669] hover:underline cursor-pointer"
                  >
                    کردنەوەی هەمووان
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((p: any) => ({ ...p, allowedModules: [] }))}
                    className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    داخستنی هەمووان
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {ADMIN_NAV_ITEMS.map((item: any) => {
                const isSysAdmin = form.role === 'بەڕێوەبەری سیستەم';
                const checked = isSysAdmin || (form.allowedModules || []).includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      checked
                        ? 'bg-white border-[#059669]/40 text-[#059669] shadow-2xs'
                        : 'bg-white/60 border-[#D9E7E0] text-slate-500'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isSysAdmin}
                      onChange={() => toggleModule(item.id)}
                      className="w-4 h-4 accent-[#059669]"
                    />
                    {item.label}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF8F2] border border-[#E9DFC5] space-y-3">
            <h4 className="text-sm font-extrabold text-[#7A5B1D]">
              دەسەڵاتی کردارەکان لە ناو بەشە کراوەکاندا
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PERMISSION_LABELS.map((permItem: { key: string; label: string }) => {
                const isSysAdmin = form.role === 'بەڕێوەبەری سیستەم';
                const checked = isSysAdmin || Boolean(form.permissions?.[permItem.key]);
                return (
                  <label
                    key={permItem.key}
                    className="flex items-center gap-2 p-2 rounded-xl bg-white/80 border border-[#E9DFC5] text-xs font-semibold text-[#0F2620] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isSysAdmin}
                      onChange={() => togglePerm(permItem.key)}
                      className="w-4 h-4 accent-[#059669]"
                    />
                    {permItem.label}
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={form.active !== false}
              onChange={(e: any) => setForm({ ...form, active: e.target.checked })}
              className="w-4 h-4 accent-[#059669]"
            />
            هەژمار چالاکە (دەتوانێت بچێتە ناو سیستەم)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#D9E7E0] text-sm cursor-pointer"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              پاشەکەوتکردنی دەسەڵاتەکان
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// MODULE 12: SYSTEM SETTINGS & OFFICIAL LOGO UPLOADER (ڕێکخستنەکانی سیستەم)
// ============================================================================
function SettingsModule({ orgSettings, perms, onSaveSettings, onToast }: any) {
  const [form, setForm] = useState(orgSettings);

  useEffect(() => {
    setForm(orgSettings);
  }, [orgSettings]);

  const handleLogoUpload = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      onToast('قەبارەی لۆگۆ نابێت لە ٥٠٠ کیلۆبایت زیاتر بێت.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((prev: any) => ({ ...prev, logoUrl: reader.result }));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">
          ڕێکخستنەکانی سیستەم
        </h2>
        <p className="text-sm text-slate-500">
          زانیارییە فەرمییەکانی ڕێکخراو و بارکردنی لۆگۆی فەرمی
        </p>
      </div>

      <form
        onSubmit={async (e: any) => {
          e.preventDefault();
          await onSaveSettings(form);
        }}
        className="bg-white rounded-2xl border border-[#E2ECE7] p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center gap-5 pb-5 border-b border-[#E2ECE7]">
          <OrgLogo logoUrl={form.logoUrl} size="lg" />
          <div className="space-y-2">
            <h4 className="font-bold text-sm text-[#0F2620]">لۆگۆی فەرمی ڕێکخراو</h4>
            <p className="text-xs text-slate-500">
              لۆگۆی فەرمی بە فۆرماتی PNG یان SVG باربکە بۆ پیشاندانی لە هەموو بەشەکان و کارتەکاندا.
            </p>
            {perms.canManageSettings && (
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#059669] text-white text-xs font-bold">
                  <Upload className="w-3.5 h-3.5" />
                  هەڵبژاردنی لۆگۆ
                  <input
                    type="file"
                    accept="image/png,image/svg+xml,image/jpeg"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {form.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, logoUrl: '' })}
                    className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold"
                  >
                    لابردنی لۆگۆ
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">ناوی ڕێکخراو</label>
            <input
              type="text"
              value={form.orgName || ''}
              onChange={(e: any) => setForm({ ...form, orgName: e.target.value })}
              disabled={!perms.canManageSettings}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ناوی لق</label>
            <input
              type="text"
              value={form.branchName || ''}
              onChange={(e: any) => setForm({ ...form, branchName: e.target.value })}
              disabled={!perms.canManageSettings}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ژمارە مۆبایل</label>
            <input
              type="text"
              value={form.phone || ''}
              onChange={(e: any) => setForm({ ...form, phone: e.target.value })}
              disabled={!perms.canManageSettings}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئیمەیڵی فەرمی</label>
            <input
              type="email"
              value={form.email || ''}
              onChange={(e: any) => setForm({ ...form, email: e.target.value })}
              disabled={!perms.canManageSettings}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناونیشان</label>
            <input
              type="text"
              value={form.address || ''}
              onChange={(e: any) => setForm({ ...form, address: e.target.value })}
              disabled={!perms.canManageSettings}
              className="w-full px-3 py-2 rounded-xl border border-[#E2ECE7] text-sm"
            />
          </div>
        </div>

        {perms.canManageSettings && (
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white shadow-sm hover:shadow-md transition-all cursor-pointer text-sm font-bold"
            >
              پاشەکەوتکردنی ڕێکخستنەکان
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [fbUser, setFbUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => readSavedSessionUid());
  const [fallbackUser, setFallbackUser] = useState<any>(() => readSavedSessionUser());
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [activeModule, setActiveModule] = useState<string>(() => {
    try {
      const savedMod = localStorage.getItem(ACTIVE_MODULE_KEY);
      if (savedMod) return savedMod;
    } catch {
      // ignore
    }
    const cached = readSavedSessionUser();
    return cached?.role === 'بەڕێوەبەری سیستەم' ? 'dashboard' : 'member_home';
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [toasts, setToasts] = useState<any[]>([]);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as any).standalone)
    );
  });
  const [installModalOpen, setInstallModalOpen] = useState(false);

  // Firestore Collections State (Staff removed, Chat added!)
  const [members, setMembers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [chatGroups, setChatGroups] = useState<any[]>([]);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [orgSettings, setOrgSettings] = useState({
    orgName: 'ڕێکخراوی ژیار',
    branchName: 'لقی ڕاپەڕین',
    address: 'ڕانیە، ئیدارەی سەربەخۆی ڕاپەڕین، هەرێمی کوردستان',
    phone: '',
    email: '',
    logoUrl: '',
  });

  // Per-group last-seen timestamps for real-time unread chat badges
  const [chatSeenMap, setChatSeenMap] = useState<Record<string, string>>({});
  const knownChatIdsRef = useRef<Set<string>>(new Set());
  const chatInitializedRef = useRef<boolean>(false);

  const addToast = useCallback((message: string, type: string = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev: any[]) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev: any[]) => prev.filter((t: any) => t.id !== id));
    }, 3500);
  }, []);

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    const live = users.find((u: any) => u.id === sessionUserId);
    if (live) {
      if (live.active === false) return null;
      return live;
    }
    if (fallbackUser && fallbackUser.id === sessionUserId) return fallbackUser;
    return null;
  }, [sessionUserId, users, fallbackUser]);

  // Load saved chat lastSeen map when currentUser changes
  useEffect(() => {
    if (!currentUser?.id) {
      setChatSeenMap({});
      return;
    }
    try {
      const raw = localStorage.getItem(`zhyar_chat_seen_${currentUser.id}`);
      setChatSeenMap(raw ? JSON.parse(raw) : {});
    } catch {
      setChatSeenMap({});
    }
  }, [currentUser?.id]);

  const markGroupSeen = useCallback(
    (groupId: string) => {
      if (!currentUser?.id) return;
      const now = new Date().toISOString();
      setChatSeenMap((prev: Record<string, string>) => {
        const next = { ...prev, [groupId]: now };
        try {
          localStorage.setItem(`zhyar_chat_seen_${currentUser.id}`, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [currentUser?.id]
  );

  // PWA install prompt listener
  useEffect(() => {
    const onBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setInstallModalOpen(false);
      addToast('بەرنامەی لقی ڕاپەڕین بە سەرکەوتوویی دابەزێنرا.');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [addToast]);

  const handleInstallAppClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      setInstallModalOpen(true);
    }
  };

  // Persist active tab so reopening the app returns to where the user left off
  useEffect(() => {
    if (!sessionUserId) return;
    try {
      localStorage.setItem(ACTIVE_MODULE_KEY, activeModule);
    } catch {
      // ignore
    }
  }, [activeModule, sessionUserId]);

  // Keep cached user profile in sync with live Firestore updates (and handle deactivation)
  useEffect(() => {
    if (!sessionUserId || !usersLoaded) return;
    const live = users.find((u: any) => u.id === sessionUserId);
    if (live) {
      if (live.active === false) {
        setSessionUserId(null);
        setFallbackUser(null);
        clearPersistedSession();
      } else {
        setFallbackUser(sanitizeUserForCache(live));
        persistSession(live);
      }
    } else if (users.length > 0) {
      // User document was deleted from Firestore
      setSessionUserId(null);
      setFallbackUser(null);
      clearPersistedSession();
    }
  }, [sessionUserId, users, usersLoaded]);

  // 1) Firebase Auth Init with explicit browserLocalPersistence
  useEffect(() => {
    const initAuth = async () => {
      try {
        await setPersistence(auth, browserLocalPersistence);
        if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Firebase Auth error:', err);
      } finally {
        setAuthReady(true);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u: any) => {
      setFbUser(u);
    });
    return () => unsub();
  }, []);

  // 2) Firestore Real-time Subscriptions
  useEffect(() => {
    if (!fbUser) return;

    const bindCol = (name: string, setter: any) =>
      onSnapshot(
        getPublicCol(name),
        (snap: any) => {
          setter(snap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
        },
        (err: any) => console.error(`Firestore error (${name}):`, err)
      );

    const unsubs = [
      bindCol('members', setMembers),
      bindCol('departments', setDepartments),
      bindCol('activities', setActivities),
      bindCol('tasks', setTasks),
      bindCol('meetings', setMeetings),
      bindCol('documents', setDocuments),
      bindCol('feedbacks', setFeedbacks),
      bindCol('chat_groups', setChatGroups),
      bindCol('chat_messages', setChatMessages),
      bindCol('notifications', setNotifications),
      onSnapshot(
        getPublicCol('users'),
        (snap: any) => {
          setUsers(snap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
          setUsersLoaded(true);
        },
        (err: any) => console.error('Firestore error (users):', err)
      ),
      bindCol('audit_logs', setAuditLogs),
      onSnapshot(
        getPublicDoc('settings', 'organization'),
        (snap: any) => {
          if (snap.exists()) {
            setOrgSettings((prev: any) => ({ ...prev, ...snap.data() }));
          }
        },
        (err: any) => console.error('Settings listener error:', err)
      ),
    ];

    return () => unsubs.forEach((u: any) => u && u());
  }, [fbUser]);

  const isSystemAdmin = currentUser?.role === 'بەڕێوەبەری سیستەم';
  const allowedAdminModules = useMemo(() => getUserAllowedModules(currentUser), [currentUser]);
  const perms = useMemo(() => getUserPermissions(currentUser), [currentUser]);

  // Visible chat group IDs for current user
  const myChatGroupIds = useMemo(() => {
    if (!currentUser) return new Set<string>();
    const ids = new Set<string>([GENERAL_CHAT_ID]);
    chatGroups.forEach((g: any) => {
      if (
        isSystemAdmin ||
        g.createdBy === currentUser.id ||
        (Array.isArray(g.adminIds) && g.adminIds.includes(currentUser.id)) ||
        (Array.isArray(g.memberIds) && g.memberIds.includes(currentUser.id))
      ) {
        ids.add(g.id);
      }
    });
    return ids;
  }, [chatGroups, currentUser, isSystemAdmin]);

  // Total unread chat messages across all rooms user belongs to
  const unreadChatCount = useMemo(() => {
    if (!currentUser) return 0;
    return chatMessages.filter((m: any) => {
      if (!myChatGroupIds.has(m.groupId)) return false;
      if (m.senderId === currentUser.id) return false;
      const seenAt = chatSeenMap[m.groupId] || '';
      return (m.createdAt || '') > seenAt;
    }).length;
  }, [chatMessages, myChatGroupIds, currentUser, chatSeenMap]);

  // Real-time Toast Alert when a brand new chat message arrives!
  useEffect(() => {
    if (!currentUser) {
      chatInitializedRef.current = false;
      knownChatIdsRef.current = new Set();
      return;
    }
    if (!chatInitializedRef.current) {
      chatMessages.forEach((m: any) => knownChatIdsRef.current.add(m.id));
      chatInitializedRef.current = true;
      return;
    }
    const newlyArrived = chatMessages.filter(
      (m: any) =>
        !knownChatIdsRef.current.has(m.id) &&
        m.senderId !== currentUser.id &&
        myChatGroupIds.has(m.groupId)
    );
    chatMessages.forEach((m: any) => knownChatIdsRef.current.add(m.id));
    if (newlyArrived.length > 0 && activeModule !== 'chat') {
      const latest = newlyArrived[newlyArrived.length - 1];
      const rawPreview = latest.text || (latest.imageUrl ? '📷 وێنەیەک نێردرا' : '');
      const preview =
        rawPreview.length > 42 ? `${rawPreview.slice(0, 42)}...` : rawPreview;
      addToast(`نامەی نوێ لە ${latest.senderName}: ${preview}`);
    }
  }, [chatMessages, currentUser, myChatGroupIds, activeModule, addToast]);

  // Route guard
  useEffect(() => {
    if (!currentUser) return;
    const isMemberPage = MEMBER_NAV_ITEMS.some((i: any) => i.id === activeModule);
    const isAllowedAdmin = allowedAdminModules.includes(activeModule);
    if (isSystemAdmin) {
      if (!isAllowedAdmin && !isMemberPage) setActiveModule('dashboard');
    } else {
      if (!isMemberPage && !isAllowedAdmin) setActiveModule('member_home');
    }
  }, [currentUser, activeModule, isSystemAdmin, allowedAdminModules]);

  const myMemberRecord = useMemo(() => {
    if (!currentUser) return null;
    const memNumLower = (currentUser.membershipNumber || '').toLowerCase();
    const emailLower = (currentUser.email || '').toLowerCase();
    return (
      members.find((m: any) => m.userId === currentUser.id) ||
      members.find((m: any) => (m.membershipNumber || '').toLowerCase() === memNumLower && memNumLower.length > 0) ||
      members.find((m: any) => (m.email || '').toLowerCase() === emailLower && emailLower.length > 0) ||
      null
    );
  }, [currentUser, members]);

  const myFeedbacks = useMemo(() => {
    if (!currentUser) return [];
    return [...feedbacks]
      .filter((f: any) => f.userId === currentUser.id)
      .sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [feedbacks, currentUser]);

  const logAudit = useCallback(
    async (action: string) => {
      if (!fbUser) return;
      try {
        await addDoc(getPublicCol('audit_logs'), {
          actor: currentUser?.fullName || 'سیستەم',
          action,
          createdAt: new Date().toISOString(),
        });
      } catch (e) {
        console.error(e);
      }
    },
    [fbUser, currentUser]
  );

  const pushNotification = useCallback(
    async (title: string, message: string) => {
      if (!fbUser) return;
      try {
        await addDoc(getPublicCol('notifications'), {
          title,
          message,
          read: false,
          createdAt: new Date().toISOString(),
        });
      } catch (e) {
        console.error(e);
      }
    },
    [fbUser]
  );

  const saveRecord = async (
    colName: string,
    data: any,
    id: string | null,
    label: string,
    notifyTitle: string | null = null
  ) => {
    if (!fbUser) return;
    try {
      const now = new Date().toISOString();
      if (id) {
        await updateDoc(getPublicDoc(colName, id), { ...data, updatedAt: now });
        await logAudit(`دەستکاریکردنی ${label}`);
        addToast(`${label} بە سەرکەوتوویی نوێکرایەوە.`);
      } else {
        await addDoc(getPublicCol(colName), { ...data, createdAt: now, updatedAt: now });
        await logAudit(`زیادکردنی ${label}`);
        if (notifyTitle) {
          await pushNotification(
            notifyTitle,
            `${label} لەلایەن ${currentUser?.fullName || 'سیستەم'} تۆمارکرا.`
          );
        }
        addToast(`${label} بە سەرکەوتوویی تۆمارکرا.`);
      }
    } catch (err) {
      console.error(err);
      addToast('هەڵەیەک لە پاشەکەوتکردندا ڕوویدا.', 'error');
    }
  };

  const deleteRecord = async (colName: string, id: string, label: string) => {
    if (!fbUser) return;
    try {
      await deleteDoc(getPublicDoc(colName, id));
      await logAudit(`سڕینەوەی ${label}`);
      addToast(`${label} بە سەرکەوتوویی سڕایەوە.`);
    } catch (err) {
      console.error(err);
      addToast('هەڵەیەک لە سڕینەوەدا ڕوویدا.', 'error');
    }
  };

  // Sync a member record with its corresponding user login account (membershipNumber + loginPassword)
  const syncMemberUserAccount = async (memberData: any, memberDocId?: string) => {
    if (!fbUser) return;
    const cleanMemNum = String(memberData.membershipNumber || '').trim().toUpperCase();
    const rawPass = String(memberData.loginPassword || '').trim();
    if (!cleanMemNum || !rawPass) return;

    const now = new Date().toISOString();
    const passwordHash = await hashPassword(rawPass);
    const existingUser = users.find(
      (u: any) =>
        (memberData.userId && u.id === memberData.userId) ||
        (u.membershipNumber || '').toLowerCase() === cleanMemNum.toLowerCase()
    );

    if (existingUser) {
      await updateDoc(getPublicDoc('users', existingUser.id), {
        fullName: memberData.fullName,
        membershipNumber: cleanMemNum,
        phone: memberData.phone || '',
        loginPassword: rawPass,
        passwordHash,
        active: memberData.status !== 'ناچالاک' && memberData.status !== 'هەڵپەسێردراو',
        updatedAt: now,
      });
      if (memberDocId && memberData.userId !== existingUser.id) {
        await updateDoc(getPublicDoc('members', memberDocId), { userId: existingUser.id });
      }
    } else {
      const userRef = await addDoc(getPublicCol('users'), {
        fullName: memberData.fullName,
        membershipNumber: cleanMemNum,
        email: (memberData.email || '').trim().toLowerCase(),
        phone: memberData.phone || '',
        loginPassword: rawPass,
        passwordHash,
        role: 'ئەندام',
        active: memberData.status !== 'ناچالاک' && memberData.status !== 'هەڵپەسێردراو',
        allowedModules: [],
        permissions: { ...DEFAULT_ROLE_PERMISSIONS['ئەندام'] },
        createdAt: now,
        updatedAt: now,
      });
      if (memberDocId) {
        await updateDoc(getPublicDoc('members', memberDocId), { userId: userRef.id });
      }
    }
  };

  const handleSaveMember = async (data: any, id: string | null) => {
    if (!fbUser) return;
    try {
      const now = new Date().toISOString();
      const cleanMemNum =
        String(data.membershipNumber || '').trim().toUpperCase() ||
        generateMembershipNumber(members);
      const loginPassword =
        String(data.loginPassword || '').trim() || generateMemberPassword(6);

      const finalData = {
        ...data,
        membershipNumber: cleanMemNum,
        loginPassword,
      };

      if (id) {
        await updateDoc(getPublicDoc('members', id), { ...finalData, updatedAt: now });
        await syncMemberUserAccount(finalData, id);
        await logAudit(`دەستکاریکردنی ئەندام (${finalData.fullName})`);
        addToast(`ئەندام (${finalData.fullName}) بە سەرکەوتوویی نوێکرایەوە.`);
      } else {
        const ref = await addDoc(getPublicCol('members'), {
          ...finalData,
          createdAt: now,
          updatedAt: now,
        });
        await syncMemberUserAccount(finalData, ref.id);
        await logAudit(`زیادکردنی ئەندام (${finalData.fullName})`);
        addToast(`ئەندام (${finalData.fullName}) تۆمارکرا — ژ.ئەندامێتی: ${cleanMemNum} • پاسوۆرد: ${loginPassword}`);
      }
    } catch (err) {
      console.error(err);
      addToast('هەڵەیەک لە پاشەکەوتکردندا ڕوویدا.', 'error');
    }
  };

  // Bulk Import Members from Excel / Word (auto-generates membershipNumber + loginPassword & syncs accounts!)
  // Ensure printed cards always have persisted passwords synced across `members` and `users`
  const handleEnsureMemberPasswords = async (records: any[]) => {
    if (!fbUser || !records || records.length === 0) return;
    const now = new Date().toISOString();
    try {
      for (const rec of records) {
        if (!rec.id) continue;
        await updateDoc(getPublicDoc('members', rec.id), {
          membershipNumber: rec.membershipNumber,
          loginPassword: rec.loginPassword,
          updatedAt: now,
        });
        await syncMemberUserAccount(rec, rec.id);
      }
    } catch (err) {
      console.error('Ensure member passwords error:', err);
    }
  };

  // Save user from UsersModule and sync membershipNumber & loginPassword back to matching member record
  const handleSaveUser = async (data: any, id: string | null) => {
    if (!fbUser) return;
    await saveRecord('users', data, id, `هەژمار و دەسەڵاتی (${data.fullName})`);
    try {
      const cleanMemNum = String(data.membershipNumber || '').trim().toLowerCase();
      const cleanEmail = String(data.email || '').trim().toLowerCase();
      const matchedMember = members.find(
        (m: any) =>
          (id && m.userId === id) ||
          (cleanMemNum && String(m.membershipNumber || '').trim().toLowerCase() === cleanMemNum) ||
          (cleanEmail && String(m.email || '').trim().toLowerCase() === cleanEmail)
      );
      if (matchedMember) {
        const patch: any = { updatedAt: new Date().toISOString() };
        if (data.membershipNumber) patch.membershipNumber = data.membershipNumber;
        if (data.loginPassword) patch.loginPassword = data.loginPassword;
        if (data.fullName) patch.fullName = data.fullName;
        await updateDoc(getPublicDoc('members', matchedMember.id), patch);
      }
    } catch (err) {
      console.error('Sync user to member error:', err);
    }
  };

  const handleBulkImportMembers = async (rows: ImportedMemberRow[]) => {
    if (!fbUser || rows.length === 0) return;
    const now = new Date().toISOString();
    let offset = 0;
    for (const row of rows) {
      const membershipNumber =
        row.membershipNumber && row.membershipNumber.trim()
          ? row.membershipNumber.trim().toUpperCase()
          : generateMembershipNumber(members, offset++);
      const loginPassword =
        row.loginPassword && row.loginPassword.trim()
          ? row.loginPassword.trim()
          : generateMemberPassword(6);
      const matchedDept = row.departmentName
        ? departments.find(
            (d: any) =>
              (d.name || '').trim().toLowerCase() === row.departmentName.trim().toLowerCase() ||
              (d.name || '').includes(row.departmentName.trim())
          )
        : null;
      const memberPayload = {
        fullName: row.fullName,
        phone: row.phone,
        email: row.email,
        departmentId: matchedDept ? matchedDept.id : '',
        zhyarRole: row.zhyarRole,
        address: row.address,
        birthDate: row.birthDate,
        certificate: row.certificate,
        specialty: row.specialty,
        occupationWorkplace: row.occupationWorkplace,
        joiningYear: row.joiningYear || String(new Date().getFullYear()),
        membershipNumber,
        loginPassword,
        status: row.status || 'چالاک',
        notes: row.notes,
        photoUrl: '',
        createdAt: now,
        updatedAt: now,
      };
      const ref = await addDoc(getPublicCol('members'), memberPayload);
      await syncMemberUserAccount(memberPayload, ref.id);
    }
    await logAudit(`هاوردەکردنی ${rows.length} ئەندام لە فایلی Excel/Word`);
    addToast(`${rows.length} ئەندام بە ژمارەی ئەندامێتی و پاسوۆردەوە هاوردە کران.`);
  };

  const handleAssignMemberDept = async (memberId: string, deptId: string, deptName: string) => {
    if (!fbUser) return;
    await updateDoc(getPublicDoc('members', memberId), {
      departmentId: deptId,
      updatedAt: new Date().toISOString(),
    });
    await logAudit(`زیادکردنی ئەندام بۆ بەشی (${deptName})`);
    addToast(`ئەندام بە سەرکەوتوویی خرایە ناو بەشی (${deptName}).`);
  };

  // Chat Handlers
  const handleSendChatMessage = async (
    groupId: string,
    text: string,
    _roomName: string,
    imageUrl: string = ''
  ) => {
    if (!fbUser || !currentUser) {
      addToast('پەیوەندی بە سێرڤەرەوە تەواو نەبووە، تکایە چرکەیەک چاوەڕوان بە.', 'error');
      return;
    }
    const now = new Date().toISOString();
    const payload: any = {
      groupId,
      senderId: currentUser.id,
      senderName: currentUser.fullName,
      senderRole: currentUser.role,
      text,
      edited: false,
      createdAt: now,
    };
    if (imageUrl) {
      payload.imageUrl = imageUrl;
    }
    try {
      await addDoc(getPublicCol('chat_messages'), payload);
      if (groupId !== GENERAL_CHAT_ID) {
        try {
          await updateDoc(getPublicDoc('chat_groups', groupId), {
            lastMessage: text || (imageUrl ? '📷 وێنە' : ''),
            lastMessageAt: now,
            lastMessageSender: currentUser.fullName,
          });
        } catch {
          // ignore if group was deleted
        }
      }
      markGroupSeen(groupId);
    } catch (err) {
      console.error('Send message error:', err);
      addToast('ناردنی نامەکە سەرکەوتوو نەبوو، تکایە دووبارە هەوڵبدەرەوە.', 'error');
    }
  };

  const handleEditChatMessage = async (
    messageId: string,
    newText: string,
    createdAt?: string
  ) => {
    if (!fbUser || !currentUser) return;
    if (!createdAt || Date.now() - new Date(createdAt).getTime() > EDIT_DELETE_WINDOW_MS) {
      addToast('ماوەی ٣٠ خولەک بۆ دەستکاریکردنی ئەم نامەیە تێپەڕیوە.', 'error');
      return;
    }
    try {
      await updateDoc(getPublicDoc('chat_messages', messageId), {
        text: newText,
        edited: true,
        editedAt: new Date().toISOString(),
      });
      addToast('نامەکە بە سەرکەوتوویی دەستکاری کرا.');
    } catch (err) {
      console.error('Edit message error:', err);
      addToast('هەڵەیەک لە دەستکاریکردنی نامەکەدا ڕوویدا.', 'error');
    }
  };

  const handleDeleteChatMessage = async (
    messageId: string,
    createdAt?: string,
    isOwnMessage?: boolean
  ) => {
    if (!fbUser || !currentUser) return;
    const withinWindow =
      Boolean(createdAt) && Date.now() - new Date(createdAt || '').getTime() <= EDIT_DELETE_WINDOW_MS;
    if (isOwnMessage && !isSystemAdmin && !withinWindow) {
      // Also check if user is admin of the message's group
      const msg = chatMessages.find((m: any) => m.id === messageId);
      const grp = msg ? chatGroups.find((g: any) => g.id === msg.groupId) : null;
      const isGrpAdmin =
        grp &&
        (grp.createdBy === currentUser.id ||
          (Array.isArray(grp.adminIds) && grp.adminIds.includes(currentUser.id)));
      if (!isGrpAdmin) {
        addToast('ماوەی ٣٠ خولەک بۆ سڕینەوەی ئەم نامەیە تێپەڕیوە.', 'error');
        return;
      }
    }
    try {
      await deleteDoc(getPublicDoc('chat_messages', messageId));
      addToast('نامەکە لای هەمووان سڕایەوە.');
    } catch (err) {
      console.error('Delete message error:', err);
      addToast('هەڵەیەک لە سڕینەوەی نامەکەدا ڕوویدا.', 'error');
    }
  };

  const handleCreateChatGroup = async (data: {
    name: string;
    description: string;
    memberIds: string[];
    adminIds: string[];
    isLocked: boolean;
    allowImages: boolean;
  }) => {
    if (!fbUser || !currentUser) return null;
    const now = new Date().toISOString();
    const ref = await addDoc(getPublicCol('chat_groups'), {
      name: data.name,
      description: data.description,
      memberIds: data.memberIds,
      adminIds: data.adminIds,
      isLocked: Boolean(data.isLocked),
      allowImages: data.allowImages !== false,
      createdBy: currentUser.id,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(`دروستکردنی گرووپی گفتوگۆ (${data.name})`);
    addToast(`گرووپی (${data.name}) بە سەرکەوتوویی دروستکرا.`);
    return ref.id;
  };

  const handleUpdateChatGroup = async (
    groupId: string,
    data: {
      name: string;
      description: string;
      memberIds: string[];
      adminIds: string[];
      isLocked: boolean;
      allowImages: boolean;
    }
  ) => {
    if (!fbUser) return;
    await updateDoc(getPublicDoc('chat_groups', groupId), {
      ...data,
      updatedAt: new Date().toISOString(),
    });
    await logAudit(`نوێکردنەوەی گرووپی گفتوگۆ (${data.name})`);
    addToast(`گرووپی (${data.name}) نوێکرایەوە.`);
  };

  const handleUpdateGroupSettings = async (groupId: string, settings: any) => {
    if (!fbUser) return;
    await setDoc(
      getPublicDoc('chat_groups', groupId),
      {
        ...settings,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  };

  const handleDeleteChatGroup = async (groupId: string, name: string) => {
    await deleteRecord('chat_groups', groupId, `گرووپی (${name})`);
  };

  const handleLogin = async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
    const cleanLower = identifier.trim().toLowerCase();
    const isEmailInput = cleanLower.includes('@');

    // 1) Look up by membershipNumber for ALL users
    let found = users.find(
      (u: any) =>
        (u.membershipNumber || '').toLowerCase() === cleanLower &&
        u.active !== false
    );

    // 2) Email login allowed ONLY for System Admin (بەڕێوەبەری سیستەم)
    if (!found && isEmailInput) {
      const byEmail = users.find(
        (u: any) => (u.email || '').toLowerCase() === cleanLower && u.active !== false
      );
      if (byEmail) {
        if (byEmail.role !== 'بەڕێوەبەری سیستەم') {
          return {
            ok: false,
            error: 'ئەندامان تەنها لە ڕێگەی ژمارەی ئەندامێتییەوە دەتوانن بچنە ژوورەوە (ئیمەیڵ تەنها بۆ بەڕێوەبەری سیستەمە).',
          };
        }
        found = byEmail;
      }
    }

    // 3) Fallback: if member exists in `members` with matching membershipNumber & loginPassword (printed on card)
    if (!found && !isEmailInput) {
      const matchedMember = members.find(
        (m: any) =>
          (m.membershipNumber || '').toLowerCase() === cleanLower &&
          m.status !== 'ناچالاک' &&
          m.status !== 'هەڵپەسێردراو'
      );
      if (matchedMember && matchedMember.loginPassword && matchedMember.loginPassword === password) {
        const now = new Date().toISOString();
        const passwordHash = await hashPassword(password);
        const autoUser: any = {
          fullName: matchedMember.fullName,
          membershipNumber: (matchedMember.membershipNumber || '').toUpperCase(),
          email: (matchedMember.email || '').toLowerCase(),
          phone: matchedMember.phone || '',
          loginPassword: password,
          passwordHash,
          role: 'ئەندام',
          active: true,
          allowedModules: [],
          permissions: { ...DEFAULT_ROLE_PERMISSIONS['ئەندام'] },
          createdAt: now,
          updatedAt: now,
        };
        const ref = await addDoc(getPublicCol('users'), autoUser);
        await updateDoc(getPublicDoc('members', matchedMember.id), { userId: ref.id });
        found = { id: ref.id, ...autoUser };
      }
    }

    if (!found) {
      return { ok: false, error: 'ژمارەی ئەندامێتی یان پاسوۆرد هەڵەیە، یان هەژمارەکەت ناچالاک کراوە.' };
    }

    const okPass =
      (await verifyPassword(password, found)) ||
      (Boolean(found.loginPassword) && found.loginPassword === password);
    if (!okPass) {
      return { ok: false, error: 'پاسوۆردی داخڵبوون هەڵەیە، تکایە دووبارە هەوڵبدەرەوە.' };
    }

    // Backfill loginPassword for older accounts created before v11 so their real password appears on their card
    let enrichedFound = found;
    if (!found.loginPassword && password && fbUser) {
      const now = new Date().toISOString();
      enrichedFound = { ...found, loginPassword: password };
      updateDoc(getPublicDoc('users', found.id), {
        loginPassword: password,
        updatedAt: now,
      }).catch(() => {});
      const matchedMem = members.find(
        (m: any) =>
          m.userId === found.id ||
          (found.membershipNumber &&
            (m.membershipNumber || '').toLowerCase() === found.membershipNumber.toLowerCase()) ||
          (found.email && (m.email || '').toLowerCase() === found.email.toLowerCase())
      );
      if (matchedMem && !matchedMem.loginPassword) {
        updateDoc(getPublicDoc('members', matchedMem.id), {
          loginPassword: password,
          updatedAt: now,
        }).catch(() => {});
      }
    }

    const safeUser = sanitizeUserForCache(enrichedFound);
    setFallbackUser(safeUser);
    setSessionUserId(enrichedFound.id);
    persistSession(enrichedFound);
    setActiveModule(found.role === 'بەڕێوەبەری سیستەم' ? 'dashboard' : 'member_home');
    addToast(`بەخێربێیتەوە، ${found.fullName}`);
    return { ok: true };
  };

  const handleRegisterMember = async ({
    fullName,
    membershipNumber,
    email,
    phone,
    departmentId,
    password,
  }: any) => {
    const isFirst = users.length === 0;
    const role = isFirst ? 'بەڕێوەبەری سیستەم' : 'ئەندام';
    const passwordHash = await hashPassword(password);
    const now = new Date().toISOString();
    const cleanMemNum =
      String(membershipNumber || '').trim().toUpperCase() || generateMembershipNumber(members);

    const newUser: any = {
      fullName,
      membershipNumber: cleanMemNum,
      email: (email || '').trim().toLowerCase(),
      phone: phone || '',
      loginPassword: password,
      passwordHash,
      role,
      active: true,
      allowedModules: isFirst ? ALL_ADMIN_MODULE_IDS : [],
      permissions: isFirst
        ? { ...DEFAULT_ROLE_PERMISSIONS['بەڕێوەبەری سیستەم'] }
        : { ...DEFAULT_ROLE_PERMISSIONS['ئەندام'] },
      createdAt: now,
    };

    const userRef = await addDoc(getPublicCol('users'), newUser);

    const existingMember = members.find(
      (m: any) => (m.membershipNumber || '').toLowerCase() === cleanMemNum.toLowerCase()
    );
    if (existingMember) {
      await updateDoc(getPublicDoc('members', existingMember.id), {
        userId: userRef.id,
        fullName: fullName || existingMember.fullName,
        phone: phone || existingMember.phone || '',
        departmentId: departmentId || existingMember.departmentId || '',
        loginPassword: password,
        updatedAt: now,
      });
    } else {
      await addDoc(getPublicCol('members'), {
        userId: userRef.id,
        fullName,
        membershipNumber: cleanMemNum,
        loginPassword: password,
        email: (email || '').trim().toLowerCase(),
        phone: phone || '',
        departmentId: departmentId || '',
        zhyarRole: isFirst ? 'بەڕێوەبەری سیستەم' : 'ئەندامی بەش',
        address: '',
        birthDate: '',
        certificate: '',
        specialty: '',
        occupationWorkplace: '',
        joiningYear: String(new Date().getFullYear()),
        status: 'چالاک',
        notes: 'تۆمارکراوە لە ڕێگەی ژمارەی ئەندامێتی',
        photoUrl: '',
        createdAt: now,
        updatedAt: now,
      });
    }

    if (!isFirst) {
      await pushNotification(
        'ئەندامی نوێ تۆمار بوو',
        `${fullName} (${cleanMemNum}) هەژماری نوێی دروست کرد.`
      );
    }

    const created = { id: userRef.id, ...newUser };
    setFallbackUser(sanitizeUserForCache(created));
    setSessionUserId(userRef.id);
    persistSession(created);
    setActiveModule(isFirst ? 'dashboard' : 'member_home');
    addToast(
      isFirst
        ? 'هەژماری بەڕێوەبەری سیستەم بە سەرکەوتوویی دروستکرا.'
        : 'هەژمارەکەت بە سەرکەوتوویی دروستکرا، بەخێربێیت!'
    );
  };

  const handleLogout = () => {
    setSessionUserId(null);
    setFallbackUser(null);
    clearPersistedSession();
  };

  const handleUpdateMyProfile = async (profileData: any) => {
    if (!fbUser || !currentUser) return;
    const now = new Date().toISOString();
    await updateDoc(getPublicDoc('users', currentUser.id), {
      fullName: profileData.fullName,
      phone: profileData.phone,
      updatedAt: now,
    });
    if (myMemberRecord) {
      await updateDoc(getPublicDoc('members', myMemberRecord.id), {
        ...profileData,
        updatedAt: now,
      });
    } else {
      const assignedNum = currentUser.membershipNumber || generateMembershipNumber(members);
      await addDoc(getPublicCol('members'), {
        userId: currentUser.id,
        email: currentUser.email || '',
        membershipNumber: assignedNum,
        loginPassword: currentUser.loginPassword || '',
        status: 'چالاک',
        notes: '',
        ...profileData,
        createdAt: now,
        updatedAt: now,
      });
    }
    addToast('زانیارییەکانی پڕۆفایلەکەت بە سەرکەوتوویی نوێکرانەوە.');
  };

  const unreadCount = useMemo(
    () => notifications.filter((n: any) => !n.read).length,
    [notifications]
  );

  const newFeedbackCount = useMemo(
    () => feedbacks.filter((f: any) => f.status === 'نوێ' || !f.status).length,
    [feedbacks]
  );

  const allNavPool = [...MEMBER_NAV_ITEMS, ...ADMIN_NAV_ITEMS];
  const activeNavItem = allNavPool.find((i: any) => i.id === activeModule);
  const ActiveNavIcon = activeNavItem?.icon || (isSystemAdmin ? LayoutDashboard : Home);

  const mobileBottomItems = isSystemAdmin
    ? [
        { id: 'dashboard', label: 'داشبۆرد', icon: LayoutDashboard },
        { id: 'members', label: 'ئەندامان', icon: Users },
        { id: 'chat', label: 'گفتوگۆ', icon: MessageCircle, badge: unreadChatCount },
        { id: 'feedback_admin', label: 'فیدباک', icon: MessageSquare, badge: newFeedbackCount },
      ]
    : [
        { id: 'member_home', label: 'سەرەتا', icon: Home },
        { id: 'member_profile', label: 'پڕۆفایل', icon: UserCircle },
        { id: 'chat', label: 'گفتوگۆ', icon: MessageCircle, badge: unreadChatCount },
        { id: 'member_feedback', label: 'فیدباک', icon: MessageSquarePlus },
      ];

  const unlockedAdminItems = ADMIN_NAV_ITEMS.filter(
    (item: any) =>
      item.id !== 'chat' &&
      item.id !== 'member_profile' &&
      allowedAdminModules.includes(item.id)
  );

  return (
    <>
      {!currentUser && sessionUserId && !usersLoaded ? (
        <div
          dir="rtl"
          lang="ckb"
          className="min-h-screen bg-gradient-to-br from-[#06241C] via-[#065F46] to-[#10B981] text-white flex flex-col items-center justify-center p-6 gap-4"
        >
          <OrgLogo logoUrl={orgSettings.logoUrl} size="lg" />
          <h2 className="text-lg font-extrabold">{orgSettings.branchName || 'لقی ڕاپەڕین'}</h2>
          <p className="text-xs text-emerald-50/90 animate-pulse">
            تکایە چاوەڕوان بە، هەژمارەکەت دەگەڕێندرێتەوە...
          </p>
        </div>
      ) : !currentUser ? (
        <LoginScreen
          orgSettings={orgSettings}
          users={users}
          members={members}
          departments={departments}
          onLogin={handleLogin}
          onRegisterMember={handleRegisterMember}
          loadingAuth={!authReady}
          isInstalled={isInstalled}
          onOpenInstall={handleInstallAppClick}
        />
      ) : (
        <div dir="rtl" lang="ckb" className="min-h-screen flex bg-[#F4F8F6] text-[#0F2620]">
          {sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-[#061A15]/55 backdrop-blur-xs z-30 lg:hidden no-print animate-fade-in"
            />
          )}

          {/* TrendyAdmin Dark Midnight-Indigo Sidebar */}
          <aside
            className={`fixed lg:sticky top-0 right-0 z-40 h-screen w-72 bg-gradient-to-b from-[#07241D] via-[#0B3329] to-[#051B16] text-white flex flex-col border-l border-white/8 shadow-2xl transition-transform duration-300 ease-out no-print ${
              sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
            }`}
          >
            <div className="p-5 border-b border-white/8 flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <OrgLogo logoUrl={orgSettings.logoUrl} size="sm" showLabel={false} />
                <div className="min-w-0">
                  <h1 className="font-extrabold text-sm leading-tight truncate text-white">
                    {orgSettings.orgName || 'ڕێکخراوی ژیار'}
                  </h1>
                  <p className="text-[11px] text-[#6EE7B7] font-medium truncate mt-0.5">
                    {orgSettings.branchName || 'لقی ڕاپەڕین'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5 sidebar-scroll">
              {!isSystemAdmin && (
                <div>
                  <p className="px-3 mb-2 text-[10px] font-bold tracking-wider text-[#6FA393]">
                    پۆرتاڵی ئەندام
                  </p>
                  <div className="space-y-1">
                    {MEMBER_NAV_ITEMS.map((item: any) => {
                      const Icon = item.icon;
                      const active = activeModule === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveModule(item.id);
                            setSidebarOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                            active
                              ? 'bg-gradient-to-l from-[#059669] via-[#10B981] to-[#14B8A6] text-white font-bold shadow-lg shadow-emerald-600/30'
                              : 'text-[#A7D2C5] hover:text-white hover:bg-white/7 font-medium'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#84BAA9]'}`} />
                            {item.label}
                          </span>
                          {item.id === 'chat' && unreadChatCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white text-[#047857] tabular-nums">
                              {unreadChatCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isSystemAdmin ? (
                ADMIN_NAV_GROUPS.map((group: string) => {
                  const groupItems = ADMIN_NAV_ITEMS.filter((i: any) => i.group === group);
                  return (
                    <div key={group}>
                      <p className="px-3 mb-2 text-[10px] font-bold tracking-wider text-[#6FA393]">
                        {group}
                      </p>
                      <div className="space-y-1">
                        {groupItems.map((item: any) => {
                          const Icon = item.icon;
                          const active = activeModule === item.id;
                          return (
                            <button
                              key={item.id}
                              onClick={() => {
                                setActiveModule(item.id);
                                setSidebarOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                                active
                                  ? 'bg-gradient-to-l from-[#059669] via-[#10B981] to-[#14B8A6] text-white font-bold shadow-lg shadow-emerald-600/30'
                                  : 'text-[#A7D2C5] hover:text-white hover:bg-white/7 font-medium'
                              }`}
                            >
                              <span className="flex items-center gap-3">
                                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#84BAA9]'}`} />
                                {item.label}
                              </span>
                              {item.id === 'chat' && unreadChatCount > 0 && (
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${active ? 'bg-white text-[#047857]' : 'bg-[#059669] text-white'}`}>
                                  {unreadChatCount}
                                </span>
                              )}
                              {item.id === 'notifications' && unreadCount > 0 && (
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${active ? 'bg-white text-[#047857]' : 'bg-rose-500 text-white'}`}>
                                  {unreadCount}
                                </span>
                              )}
                              {item.id === 'feedback_admin' && newFeedbackCount > 0 && (
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${active ? 'bg-white text-[#047857]' : 'bg-amber-400 text-[#0F2620]'}`}>
                                  {newFeedbackCount}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              ) : (
                unlockedAdminItems.length > 0 && (
                  <div className="pt-2 border-t border-white/10">
                    <p className="px-3 mb-2 text-[10px] font-bold tracking-wider text-[#6FA393]">
                      بەشە کارگێڕییە ڕێگەپێدراوەکان
                    </p>
                    <div className="space-y-1">
                      {unlockedAdminItems.map((item: any) => {
                        const Icon = item.icon;
                        const active = activeModule === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveModule(item.id);
                              setSidebarOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                              active
                                ? 'bg-gradient-to-l from-[#059669] via-[#10B981] to-[#14B8A6] text-white font-bold shadow-lg shadow-emerald-600/30'
                                : 'text-[#A7D2C5] hover:text-white hover:bg-white/7 font-medium'
                            }`}
                          >
                            <span className="flex items-center gap-3">
                              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#84BAA9]'}`} />
                              {item.label}
                            </span>
                            {item.id === 'feedback_admin' && newFeedbackCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-[#0F2620] tabular-nums">
                                {newFeedbackCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )
              )}
            </nav>

            {!isInstalled && (
              <div className="px-3.5 pb-2">
                <button
                  onClick={handleInstallAppClick}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-100 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  دابەزاندن وەک بەرنامە / ئەپ
                </button>
              </div>
            )}

            <div className="p-3.5 border-t border-white/8">
              <div className="p-3 rounded-2xl bg-white/6 border border-white/10 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                    {(currentUser.fullName || 'ب')[0]}
                    <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#07241D]" />
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-bold truncate text-white">{currentUser.fullName}</p>
                    <p className="text-[10px] text-[#A7D2C5] truncate">{currentUser.role}</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl bg-white/8 hover:bg-rose-500/90 text-white transition-colors cursor-pointer shrink-0"
                  title="چوونەدەرەوە"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </aside>

          <div className="flex-1 flex flex-col min-w-0">
            {/* TrendyAdmin Clean White Top Header with Pill Search & Purple Pill CTA */}
            <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-xl border-b border-[#E2ECE7] px-4 sm:px-7 py-3 flex items-center justify-between gap-3 no-print">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden p-2 rounded-xl border border-[#D9E7E0] bg-white hover:bg-[#F4F8F6] text-[#0F2620] cursor-pointer"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#059669] hidden sm:flex items-center justify-center shrink-0">
                  <ActiveNavIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm sm:text-base font-extrabold text-[#0F2620] block leading-tight truncate">
                    {activeNavItem?.label}
                  </span>
                  <span className="text-[11px] text-slate-400 hidden sm:block truncate">
                    {orgSettings.orgName || 'ڕێکخراوی ژیار'} — {orgSettings.branchName || 'لقی ڕاپەڕین'}
                  </span>
                </div>
              </div>

              {/* Pill Quick Navigation Search (TrendyAdmin signature center search) */}
              <div className="hidden md:block relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-2.5" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e: any) => setQuickSearch(e.target.value)}
                  placeholder="گەڕان لە بەشەکانی سیستەم..."
                  className="w-full pr-10 pl-4 py-2 rounded-full bg-[#F1F6F4] border border-[#DCEAE3] focus:bg-white text-xs"
                />
                {quickSearch.trim().length > 0 && (
                  <div className="absolute top-11 right-0 left-0 bg-white rounded-2xl border border-[#D9E7E0] shadow-xl p-1.5 z-40">
                    {(isSystemAdmin
                      ? ADMIN_NAV_ITEMS
                      : [...MEMBER_NAV_ITEMS, ...unlockedAdminItems]
                    )
                      .filter((i: any) =>
                        (i.label || '').toLowerCase().includes(quickSearch.trim().toLowerCase())
                      )
                      .slice(0, 6)
                      .map((item: any) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveModule(item.id);
                              setQuickSearch('');
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#ECFDF5] text-xs font-bold text-[#0F2620] hover:text-[#059669] transition-colors cursor-pointer"
                          >
                            <Icon className="w-4 h-4 text-[#059669]" />
                            {item.label}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                {!isInstalled ? (
                  <button
                    onClick={handleInstallAppClick}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] text-white text-xs font-bold shadow-md shadow-emerald-500/25 transition-all cursor-pointer"
                    title="دابەزاندن وەک بەرنامە لەسەر کۆمپیوتەر و ئەپ لەسەر مۆبایل"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">دابەزاندنی ئەپ</span>
                  </button>
                ) : (
                  <button
                    onClick={() => setActiveModule(isSystemAdmin ? 'members' : 'member_feedback')}
                    className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] text-white text-xs font-bold shadow-md shadow-emerald-500/25 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isSystemAdmin ? 'ئەندامان' : 'پێشنیاری نوێ'}
                  </button>
                )}

                <button
                  onClick={() => setActiveModule('chat')}
                  className="relative p-2.5 rounded-full border border-[#DCEAE3] bg-[#F6FAF8] hover:bg-[#ECFDF5] text-[#0F2620] transition-colors cursor-pointer"
                  aria-label="گفتوگۆ"
                  title="گفتوگۆ"
                >
                  <MessageCircle className="w-4 h-4 text-[#059669]" />
                  {unreadChatCount > 0 && (
                    <span className="absolute -top-0.5 -left-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                      {unreadChatCount}
                    </span>
                  )}
                </button>

                {allowedAdminModules.includes('notifications') && (
                  <button
                    onClick={() => setActiveModule('notifications')}
                    className="relative p-2.5 rounded-full border border-[#DCEAE3] bg-[#F6FAF8] hover:bg-[#ECFDF5] text-[#0F2620] transition-colors cursor-pointer"
                    aria-label="ئاگادارکردنەوەکان"
                  >
                    <Bell className="w-4 h-4 text-slate-600" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -left-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveModule('member_profile')}
                  className="hidden sm:flex items-center gap-2.5 pr-2.5 border-r border-[#E2ECE7] hover:opacity-85 transition-opacity cursor-pointer"
                  title="کردنەوەی پڕۆفایلی من"
                >
                  <div className="text-left">
                    <p className="text-xs font-bold text-[#0F2620]">{currentUser.fullName}</p>
                    <p className="text-[11px] text-slate-500">{currentUser.role}</p>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#059669] to-[#14B8A6] text-white font-bold text-xs flex items-center justify-center shadow-sm">
                    {(currentUser.fullName || 'ب')[0]}
                  </div>
                </button>
              </div>
            </header>

            <main className="p-4 sm:p-6 lg:p-7 pb-24 lg:pb-8 flex-1 max-w-[1400px] w-full mx-auto">
              {activeModule === 'member_home' && (
                <MemberHomeModule
                  currentUser={currentUser}
                  myMemberRecord={myMemberRecord}
                  departments={departments}
                  activities={activities}
                  myFeedbacks={myFeedbacks}
                  unreadChatCount={unreadChatCount}
                  orgSettings={orgSettings}
                  unlockedAdminCount={unlockedAdminItems.length}
                  onNavigate={setActiveModule}
                  StatusBadge={StatusBadge}
                />
              )}

              {activeModule === 'member_profile' && (
                <MemberProfileModule
                  currentUser={currentUser}
                  myMemberRecord={myMemberRecord}
                  departments={departments}
                  activities={activities}
                  orgSettings={orgSettings}
                  onUpdateMyProfile={handleUpdateMyProfile}
                  onToast={addToast}
                  OrgLogo={OrgLogo}
                  QRCodeSVG={QRCodeSVG}
                  StatusBadge={StatusBadge}
                />
              )}

              {activeModule === 'member_activities' && (
                <MemberActivitiesModule
                  activities={activities}
                  departments={departments}
                  myMemberRecord={myMemberRecord}
                  Modal={Modal}
                  EmptyState={EmptyState}
                  StatusBadge={StatusBadge}
                />
              )}

              {activeModule === 'member_feedback' && (
                <MemberFeedbackModule
                  currentUser={currentUser}
                  myFeedbacks={myFeedbacks}
                  onToast={addToast}
                  EmptyState={EmptyState}
                  onSubmitFeedback={(data: any) =>
                    saveRecord(
                      'feedbacks',
                      data,
                      null,
                      `فیدباکی (${data.title})`,
                      'فیدباک و پێشنیاری نوێ هاتەوە'
                    )
                  }
                />
              )}

              {/* TELEGRAM-STYLE CHAT (Accessible to ALL Members & Admins) */}
              {activeModule === 'chat' && (
                <ChatModule
                  currentUser={currentUser}
                  isSystemAdmin={isSystemAdmin}
                  canCreateGroup={perms.canCreate}
                  users={users}
                  chatGroups={chatGroups}
                  chatMessages={chatMessages}
                  lastSeenMap={chatSeenMap}
                  onMarkGroupSeen={markGroupSeen}
                  onSendMessage={handleSendChatMessage}
                  onEditMessage={handleEditChatMessage}
                  onDeleteMessage={handleDeleteChatMessage}
                  onCreateGroup={handleCreateChatGroup}
                  onUpdateGroup={handleUpdateChatGroup}
                  onUpdateGroupSettings={handleUpdateGroupSettings}
                  onDeleteGroup={handleDeleteChatGroup}
                  onToast={addToast}
                  Modal={Modal}
                  ConfirmDialog={ConfirmDialog}
                />
              )}

              {activeModule === 'dashboard' && allowedAdminModules.includes('dashboard') && (
                <DashboardModule
                  members={members}
                  departments={departments}
                  activities={activities}
                  documents={documents}
                  tasks={tasks}
                  feedbacks={feedbacks}
                  notifications={notifications}
                  unreadChatCount={unreadChatCount}
                  currentUser={currentUser}
                  orgSettings={orgSettings}
                  onNavigate={setActiveModule}
                />
              )}

              {activeModule === 'members' && allowedAdminModules.includes('members') && (
                <MembersModule
                  members={members}
                  users={users}
                  departments={departments}
                  activities={activities}
                  orgSettings={orgSettings}
                  perms={perms}
                  onToast={addToast}
                  onEnsureMemberPasswords={handleEnsureMemberPasswords}
                  onBulkImport={handleBulkImportMembers}
                  onSave={handleSaveMember}
                  onDelete={(id: string, name: string) =>
                    deleteRecord('members', id, `ئەندام (${name})`)
                  }
                />
              )}

              {activeModule === 'departments' && allowedAdminModules.includes('departments') && (
                <DepartmentsModule
                  departments={departments}
                  members={members}
                  activities={activities}
                  orgSettings={orgSettings}
                  perms={perms}
                  onToast={addToast}
                  onAssignMemberDept={handleAssignMemberDept}
                  onSave={(data: any, id: string | null) =>
                    saveRecord('departments', data, id, `بەشی (${data.name})`)
                  }
                  onDelete={(id: string, name: string) =>
                    deleteRecord('departments', id, `بەشی (${name})`)
                  }
                />
              )}

              {activeModule === 'activities' && allowedAdminModules.includes('activities') && (
                <ActivitiesModule
                  activities={activities}
                  departments={departments}
                  members={members}
                  perms={perms}
                  onToast={addToast}
                  onSave={(data: any, id: string | null) =>
                    saveRecord(
                      'activities',
                      data,
                      id,
                      `چالاکی (${data.title})`,
                      'چالاکی نوێ زیادکرا'
                    )
                  }
                  onDelete={(id: string, title: string) =>
                    deleteRecord('activities', id, `چالاکی (${title})`)
                  }
                />
              )}

              {activeModule === 'tasks_meetings' && allowedAdminModules.includes('tasks_meetings') && (
                <TasksMeetingsModule
                  tasks={tasks}
                  meetings={meetings}
                  perms={perms}
                  onToast={addToast}
                  onSaveTask={(data: any, id: string | null) =>
                    saveRecord(
                      'tasks',
                      data,
                      id,
                      `ئەرکی (${data.title})`,
                      'ئەرکی نوێ ڕاسپێردرا'
                    )
                  }
                  onDeleteTask={(id: string, title: string) =>
                    deleteRecord('tasks', id, `ئەرکی (${title})`)
                  }
                  onSaveMeeting={(data: any, id: string | null) =>
                    saveRecord('meetings', data, id, `کۆبوونەوەی (${data.title})`)
                  }
                  onDeleteMeeting={(id: string, title: string) =>
                    deleteRecord('meetings', id, `کۆبوونەوەی (${title})`)
                  }
                />
              )}

              {activeModule === 'archive' && allowedAdminModules.includes('archive') && (
                <ArchiveModule
                  documents={documents}
                  perms={perms}
                  currentUser={currentUser}
                  onToast={addToast}
                  onSave={(data: any, id: string | null) =>
                    saveRecord(
                      'documents',
                      data,
                      id,
                      `بەڵگەنامەی (${data.title})`,
                      'بەڵگەنامەی نوێ بارکرا'
                    )
                  }
                  onDelete={(id: string, title: string) =>
                    deleteRecord('documents', id, `بەڵگەنامەی (${title})`)
                  }
                />
              )}

              {activeModule === 'reports' && allowedAdminModules.includes('reports') && (
                <ReportsModule
                  members={members}
                  departments={departments}
                  activities={activities}
                  documents={documents}
                  feedbacks={feedbacks}
                  orgSettings={orgSettings}
                  onToast={addToast}
                  OrgLogo={OrgLogo}
                  StatusBadge={StatusBadge}
                />
              )}

              {activeModule === 'feedback_admin' && allowedAdminModules.includes('feedback_admin') && (
                <AdminFeedbackModule
                  feedbacks={feedbacks}
                  perms={perms}
                  currentUser={currentUser}
                  Modal={Modal}
                  ConfirmDialog={ConfirmDialog}
                  EmptyState={EmptyState}
                  onUpdateFeedback={(data: any, id: string) =>
                    saveRecord('feedbacks', data, id, `وەڵامی فیدباکی (${data.title})`)
                  }
                  onDeleteFeedback={(id: string, title: string) =>
                    deleteRecord('feedbacks', id, `فیدباکی (${title})`)
                  }
                />
              )}

              {activeModule === 'notifications' && allowedAdminModules.includes('notifications') && (
                <NotificationsModule
                  notifications={notifications}
                  onMarkRead={async (id: string) => {
                    await updateDoc(getPublicDoc('notifications', id), { read: true });
                  }}
                  onMarkAllRead={async () => {
                    const unread = notifications.filter((n: any) => !n.read);
                    await Promise.all(
                      unread.map((n: any) =>
                        updateDoc(getPublicDoc('notifications', n.id), { read: true })
                      )
                    );
                    addToast('هەموو ئاگادارکردنەوەکان وەک خوێنراو نیشانە کران.');
                  }}
                />
              )}

              {activeModule === 'users' && allowedAdminModules.includes('users') && (
                <UsersModule
                  users={users}
                  auditLogs={auditLogs}
                  perms={perms}
                  onToast={addToast}
                  onSaveUser={handleSaveUser}
                />
              )}

              {activeModule === 'settings' && allowedAdminModules.includes('settings') && (
                <SettingsModule
                  orgSettings={orgSettings}
                  perms={perms}
                  onToast={addToast}
                  onSaveSettings={async (data: any) => {
                    await setDoc(getPublicDoc('settings', 'organization'), data, {
                      merge: true,
                    });
                    await logAudit('نوێکردنەوەی ڕێکخستنەکانی سیستەم');
                    addToast('ڕێکخستنەکانی سیستەم پاشەکەوتکران.');
                  }}
                />
              )}
            </main>

            <nav
              className="lg:hidden fixed bottom-0 left-0 right-0 z-20 bg-white/95 backdrop-blur-xl border-t border-[#D9E7E0] px-2 pt-2 pb-safe flex items-center justify-around shadow-[0_-6px_24px_-12px_rgba(10,45,35,0.12)] no-print"
              aria-label="مێنووی خوارەوەی مۆبایل"
            >
              {mobileBottomItems.map((item: any) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveModule(item.id)}
                    className={`relative flex flex-col items-center justify-center gap-1 px-3 py-1 rounded-xl transition-colors cursor-pointer ${
                      active ? 'text-[#059669] font-extrabold' : 'text-slate-400 font-medium'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[10px] leading-none">{item.label}</span>
                    {item.badge > 0 && (
                      <span className="absolute -top-0.5 left-1 min-w-[16px] h-4 px-1 rounded-full bg-[#059669] text-white text-[9px] font-bold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                onClick={() => setSidebarOpen(true)}
                className="flex flex-col items-center justify-center gap-1 px-3 py-1 rounded-xl text-slate-400 font-medium cursor-pointer"
              >
                <Menu className="w-5 h-5" />
                <span className="text-[10px] leading-none">زیاتر</span>
              </button>
            </nav>
          </div>
        </div>
      )}

      <PwaInstallModal
        isOpen={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        canDirectInstall={Boolean(deferredPrompt)}
        onDirectInstall={handleInstallAppClick}
      />

      <div className="fixed bottom-20 lg:bottom-5 left-5 z-[70] space-y-2.5 no-print" dir="rtl">
        {toasts.map((t: any) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-2xl shadow-xl backdrop-blur-md border text-sm font-bold text-white flex items-center gap-2.5 animate-modal-pop ${
              t.type === 'error'
                ? 'bg-rose-600/95 border-rose-400/40'
                : 'bg-[#0A2B23]/95 border-emerald-400/35'
            }`}
          >
            {t.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#A7F3D0]" />
            )}
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
}
