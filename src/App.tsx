import { useState, useEffect, useMemo, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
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
  FolderKanban,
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
  FileText,
  Upload,
  QrCode,
  Calendar,
  List,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Briefcase,
  RefreshCw,
  Info,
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
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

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

const getPublicCol = (name: string) =>
  collection(db, 'artifacts', appId, 'public', 'data', name);
const getPublicDoc = (name: string, id: string) =>
  doc(db, 'artifacts', appId, 'public', 'data', name, id);

// ============================================================================
// CONSTANTS & KURDISH SORANI DEFINITIONS
// ============================================================================
const CHART_COLORS = ['#155B49', '#218568', '#C7A45B', '#3B82F6', '#8B5CF6', '#EC4899'];

const ROLES = [
  'بەڕێوەبەری سیستەم',
  'بەرپرسی لق',
  'جێگری بەرپرس',
  'کارگێڕی',
  'بەرپرسی پڕۆژە',
  'بەرپرسی چالاکی',
  'ئەندام / کارمەند',
];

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
  'بەرپرسی پڕۆژە': {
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

const MEMBER_STATUSES = ['چالاک', 'ناچالاک', 'هەڵپەسێردراو'];
const MEMBER_TYPES = ['ئەندامی هەمیشەیی', 'ئەندامی هاوکار', 'ئەندامی فەخری'];

const PROJECT_STATUSES = [
  'پلانداڕێژراو',
  'لە جێبەجێکردندایە',
  'وەستاوە',
  'تەواوبووە',
  'هەڵوەشاوەتەوە',
];

const PROJECT_CATEGORIES = [
  'پەروەردە و فێرکردن',
  'گەشەپێدانی مرۆیی',
  'کۆمەڵایەتی و خێرخوازی',
  'تەندروستی و هۆشیاری',
  'ژینگەپارێزی',
  'لاوان و وەرزش',
];

const DOCUMENT_CATEGORIES = [
  'نووسراوی هاتوو',
  'نووسراوی دەرچوو',
  'بڕیاری کارگێڕی',
  'کۆنووسی کۆبوونەوە',
  'ڕێککەوتننامە',
  'بەڵگەنامەی پڕۆژە',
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

const NAV_ITEMS = [
  { id: 'dashboard', label: 'داشبۆرد', icon: LayoutDashboard },
  { id: 'members', label: 'ئەندامان', icon: Users },
  { id: 'staff', label: 'کارمەندان و خۆبەخشان', icon: UserCheck },
  { id: 'departments', label: 'بەشەکان', icon: Building2 },
  { id: 'projects', label: 'پڕۆژەکان', icon: FolderKanban },
  { id: 'activities', label: 'چالاکی و بۆنەکان', icon: CalendarDays },
  { id: 'tasks_meetings', label: 'ئەرک و کۆبوونەوەکان', icon: CheckSquare },
  { id: 'archive', label: 'ئەرشیفی دیجیتاڵی', icon: Archive },
  { id: 'reports', label: 'ڕاپۆرت و شیکارییەکان', icon: BarChart3 },
  { id: 'notifications', label: 'ئاگادارکردنەوەکان', icon: Bell },
  { id: 'users', label: 'بەکارهێنەران و دەسەڵاتەکان', icon: ShieldCheck },
  { id: 'settings', label: 'ڕێکخستنەکانی سیستەم', icon: Settings },
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================
function exportToExcelCSV(filename: string, headers: string[], rows: any[][]) {
  const escapeCell = (val: any) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r: any[]) => r.map(escapeCell).join(','))].join(
      '\r\n'
    );
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function generateMembershipNumber(existingMembers: any[]) {
  const nums = existingMembers
    .map((m: any) => {
      const match = String(m.membershipNumber || '').match(/ZHY-RPR-(\d+)/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n: number) => !isNaN(n));
  const next = (nums.length > 0 ? Math.max(...nums) : 1000) + 1;
  return `ZHY-RPR-${String(next).padStart(4, '0')}`;
}

function generateProjectCode(existingProjects: any[]) {
  const year = new Date().getFullYear();
  const next = existingProjects.length + 1;
  return `PRJ-${year}-${String(next).padStart(3, '0')}`;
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

// Deterministic inline SVG QR Code Generator (21x21 matrix with finder patterns)
function QRCodeSVG({ value, size = 96 }: { value: string; size?: number }) {
  const gridSize = 21;
  const cells = useMemo(() => {
    const matrix = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[r0 + r][c0 + c] = isOuter || isInner;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, gridSize - 7);
    drawFinder(gridSize - 7, 0);

    // Timing patterns
    for (let i = 8; i < gridSize - 8; i++) {
      matrix[6][i] = i % 2 === 0;
      matrix[i][6] = i % 2 === 0;
    }

    // Hash string into deterministic data modules
    let hash = 2166136261;
    const str = String(value || 'ZHYAR-OS');
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= gridSize - 8;
        const inBottomLeft = r >= gridSize - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft || r === 6 || c === 6) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        matrix[r][c] = (hash & 1) === 1;
      }
    }
    return matrix;
  }, [value]);

  const cellSize = size / gridSize;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="bg-white p-1 rounded border border-[#E3EAE6]"
      aria-label="کۆدی کیوئاڕ"
    >
      {cells.map((row: boolean[], r: number) =>
        row.map((filled: boolean, c: number) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c * cellSize}
              y={r * cellSize}
              width={cellSize + 0.2}
              height={cellSize + 0.2}
              fill="#155B49"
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
function OrgLogo({ logoUrl, size = 'md', showLabel = true }: { logoUrl?: string; size?: string; showLabel?: boolean }) {
  const dims =
    size === 'sm'
      ? 'w-10 h-10'
      : size === 'lg'
      ? 'w-20 h-20'
      : 'w-12 h-12';

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt="لۆگۆی فەرمی ڕێکخراو"
        className={`${dims} object-contain rounded-xl bg-white p-1 border border-[#E3EAE6] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dims} rounded-xl border-2 border-dashed border-[#C7A45B] bg-[#F7F9F7] flex flex-col items-center justify-center text-center p-1 shrink-0`}
      title="لۆگۆی فەرمی ڕێکخراو"
    >
      <Building2 className="w-5 h-5 text-[#155B49]" />
      {showLabel && size === 'lg' && (
        <span className="text-[9px] leading-tight text-[#26342F] font-medium mt-0.5">
          لۆگۆی فەرمی ڕێکخراو
        </span>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    چالاک: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ناچالاک: 'bg-slate-100 text-slate-600 border-slate-200',
    هەڵپەسێردراو: 'bg-amber-50 text-amber-700 border-amber-200',
    پلانداڕێژراو: 'bg-blue-50 text-blue-700 border-blue-200',
    'لە جێبەجێکردندایە': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    وەستاوە: 'bg-amber-50 text-amber-700 border-amber-200',
    تەواوبووە: 'bg-teal-50 text-teal-800 border-teal-200',
    هەڵوەشاوەتەوە: 'bg-rose-50 text-rose-700 border-rose-200',
    بەرز: 'bg-rose-50 text-rose-700 border-rose-200',
    مامناوەند: 'bg-amber-50 text-amber-700 border-amber-200',
    نزم: 'bg-sky-50 text-sky-700 border-sky-200',
    چاوەڕوان: 'bg-slate-100 text-slate-700 border-slate-200',
    'لە جێبەجێکردن': 'bg-blue-50 text-blue-700 border-blue-200',
    تەواوبوو: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    دواکەوتوو: 'bg-rose-100 text-rose-800 border-rose-300',
    ئاسایی: 'bg-slate-100 text-slate-700 border-slate-200',
    نهێنی: 'bg-amber-50 text-amber-800 border-amber-200',
    'زۆر نهێنی': 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}

function EmptyState({ title = 'هیچ تۆمارێک نەدۆزرایەوە', subtitle, actionLabel, onAction }: any) {
  return (
    <div className="bg-white rounded-2xl border border-[#E3EAE6] p-10 text-center flex flex-col items-center justify-center">
      <div className="w-14 h-14 rounded-2xl bg-[#F7F9F7] border border-[#E3EAE6] flex items-center justify-center mb-3 text-[#155B49]">
        <Info className="w-7 h-7" />
      </div>
      <h3 className="text-base font-bold text-[#26342F]">{title}</h3>
      {subtitle && <p className="text-sm text-slate-500 mt-1 max-w-md">{subtitle}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] hover:bg-[#218568] text-white text-sm font-medium transition-colors"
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto no-print">
      <div
        className={`bg-white rounded-2xl border border-[#E3EAE6] shadow-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E3EAE6] bg-[#F7F9F7]">
          <h3 className="text-base sm:text-lg font-bold text-[#155B49]">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 transition-colors"
            aria-label="داخستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

function ConfirmDialog({ isOpen, title, message, onConfirm, onCancel }: any) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 no-print">
      <div className="bg-white rounded-2xl border border-[#E3EAE6] shadow-2xl max-w-md w-full p-6">
        <div className="flex items-center gap-3 text-rose-600 mb-3">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <h3 className="text-lg font-bold text-[#26342F]">{title}</h3>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">{message}</p>
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-slate-700 hover:bg-slate-50 text-sm font-medium"
          >
            پاشگەزبوونەوە
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium"
          >
            بەڵێ، بیسڕەوە
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, accent = 'green', subtitle }: any) {
  const accentClasses =
    accent === 'gold'
      ? 'bg-[#C7A45B]/15 text-[#9A7B36]'
      : accent === 'teal'
      ? 'bg-[#218568]/15 text-[#218568]'
      : 'bg-[#155B49]/10 text-[#155B49]';

  return (
    <div className="bg-white rounded-2xl border border-[#E3EAE6] p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs sm:text-sm font-medium text-slate-500">{title}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#26342F] mt-1.5">
            {value}
          </p>
          {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accentClasses}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// LOGIN / AUTHENTICATION SCREEN (KURDISH SORANI)
// ============================================================================
function LoginScreen({ orgSettings, users, onLogin, onRegisterFirstAdmin, loadingAuth }: any) {
  const [mode, setMode] = useState(users.length === 0 ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (users.length === 0) setMode('register');
  }, [users.length]);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('تکایە ئیمەیڵ و وشەی نهێنی بە تەواوی بنووسە.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'register') {
        if (!fullName.trim()) {
          setError('تکایە ناوی تەواو بنووسە.');
          setSubmitting(false);
          return;
        }
        await onRegisterFirstAdmin({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim(),
        });
      } else {
        const ok = onLogin(email.trim().toLowerCase(), password.trim());
        if (!ok) {
          setError('ئیمەیڵ یان وشەی نهێنی هەڵەیە، یان هەژمارەکەت ناچالاکە.');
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
      className="min-h-screen bg-[#F7F9F7] flex items-center justify-center p-4"
    >
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#E3EAE6] shadow-xl overflow-hidden">
        <div className="bg-[#155B49] p-6 text-white text-center relative">
          <div className="flex justify-center mb-3">
            <OrgLogo logoUrl={orgSettings.logoUrl} size="lg" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight">
            {orgSettings.orgName || 'ڕێکخراوی ژیار'}
          </h1>
          <p className="text-sm text-emerald-100 mt-1">
            {orgSettings.branchName || 'لقی ڕاپەڕین'} — سیستەمی بەڕێوەبردنی کارگێڕی
          </p>
        </div>

        <div className="p-6 sm:p-7">
          <div className="flex rounded-xl bg-[#F7F9F7] p-1 border border-[#E3EAE6] mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-bold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#155B49] shadow-xs'
                  : 'text-slate-500 hover:text-[#26342F]'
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
              className={`flex-1 py-2 rounded-lg text-sm font-bold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-[#155B49] shadow-xs'
                  : 'text-slate-500 hover:text-[#26342F]'
              }`}
            >
              تۆمارکردنی هەژمار
            </button>
          </div>

          {users.length === 0 && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed">
              یەکەمین هەژمار کە تۆمار دەکرێت بە شێوەی خۆکار دەسەڵاتی{' '}
              <strong>بەڕێوەبەری سیستەم</strong>ی پێدەدرێت.
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-[#26342F] mb-1.5">
                  ناوی تەواو
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e: any) => setFullName(e.target.value)}
                  placeholder="بۆ نموونە: ئارام محەمەد"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3EAE6] focus:border-[#155B49] focus:outline-none text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#26342F] mb-1.5">
                ئیمەیڵ
              </label>
              <input
                type="email"
                value={email}
                onChange={(e: any) => setEmail(e.target.value)}
                placeholder="name@zhyar.org"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3EAE6] focus:border-[#155B49] focus:outline-none text-sm text-left"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#26342F] mb-1.5">
                وشەی نهێنی
              </label>
              <input
                type="password"
                value={password}
                onChange={(e: any) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3EAE6] focus:border-[#155B49] focus:outline-none text-sm text-left"
                dir="ltr"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || loadingAuth}
              className="w-full py-3 rounded-xl bg-[#155B49] hover:bg-[#218568] disabled:opacity-60 text-white font-bold text-sm transition-colors shadow-sm"
            >
              {submitting
                ? 'تکایە چاوەڕوان بە...'
                : mode === 'register'
                ? 'دروستکردنی هەژمار و چوونەژوورەوە'
                : 'چوونەژوورەوە بۆ سیستەم'}
            </button>
          </form>

          {users.length > 0 && (
            <div className="mt-5 pt-4 border-t border-[#E3EAE6]">
              <p className="text-xs text-slate-500 text-center mb-2">
                یان چوونەژوورەوەی خێرا بە هەژماری تۆمارکراو:
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {users
                  .filter((u: any) => u.active !== false)
                  .slice(0, 3)
                  .map((u: any) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onLogin(u.email, u.password)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-[#F7F9F7] hover:bg-emerald-50 border border-[#E3EAE6] text-[#155B49] font-medium transition-colors"
                    >
                      {u.fullName} ({u.role})
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODULE 1: DASHBOARD (داشبۆرد)
// ============================================================================
function DashboardModule({
  members,
  staff,
  projects,
  activities,
  documents,
  tasks,
  notifications,
  onNavigate,
}: any) {
  const activeMembers = members.filter((m: any) => m.status === 'چالاک').length;
  const ongoingProjects = projects.filter((p: any) => p.status === 'لە جێبەجێکردندایە').length;
  const completedProjects = projects.filter((p: any) => p.status === 'تەواوبووە').length;

  const projectProgressData = useMemo(
    () =>
      projects.slice(0, 8).map((p: any) => ({
        name: p.title?.length > 18 ? p.title.slice(0, 18) + '...' : p.title || 'پڕۆژە',
        بەرەوپێشچوون: Number(p.progress || 0),
      })),
    [projects]
  );

  const monthlyActivitiesData = useMemo(() => {
    const counts = Array(12).fill(0);
    activities.forEach((a: any) => {
      if (a.date) {
        const m = new Date(a.date).getMonth();
        if (!isNaN(m) && m >= 0 && m < 12) counts[m] += 1;
      }
    });
    return KURDISH_MONTHS.map((month: string, idx: number) => ({
      مانگ: month,
      چالاکییەکان: counts[idx],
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

  const recentDocs = useMemo(
    () =>
      [...documents]
        .sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 5),
    [documents]
  );

  const importantNotifications = useMemo(
    () =>
      [...notifications]
        .sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 5),
    [notifications]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
            داشبۆردی گشتی
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            پوختەی زیندووی ئامار و چالاکییەکانی ڕێکخراو
          </p>
        </div>
        <button
          onClick={() => onNavigate('reports')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] hover:bg-[#218568] text-white text-sm font-medium transition-colors"
        >
          <BarChart3 className="w-4 h-4" />
          بینینی ڕاپۆرتەکان
        </button>
      </div>

      {/* 8 Dynamic Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="کۆی ئەندامان" value={members.length} icon={Users} />
        <StatCard title="ئەندامانی چالاک" value={activeMembers} icon={UserCheck} accent="teal" />
        <StatCard title="کارمەندان و خۆبەخشان" value={staff.length} icon={Briefcase} accent="gold" />
        <StatCard title="کۆی پڕۆژەکان" value={projects.length} icon={FolderKanban} />
        <StatCard title="پڕۆژە بەردەوامەکان" value={ongoingProjects} icon={Clock} accent="teal" />
        <StatCard title="پڕۆژە تەواوبووەکان" value={completedProjects} icon={CheckCircle2} accent="gold" />
        <StatCard title="کۆی چالاکییەکان" value={activities.length} icon={CalendarDays} />
        <StatCard title="بەڵگەنامە ئەرشیفکراوەکان" value={documents.length} icon={Archive} accent="teal" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-5">
          <h3 className="text-base font-bold text-[#26342F] mb-4">
            ڕێژەی بەرەوپێشچوونی پڕۆژەکان (%)
          </h3>
          {projectProgressData.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-12">
              هیچ پڕۆژەیەک تۆمار نەکراوە بۆ پیشاندان.
            </p>
          ) : (
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={projectProgressData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3EAE6" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#26342F' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#26342F' }} />
                  <Tooltip />
                  <Bar dataKey="بەرەوپێشچوون" fill="#155B49" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-5">
          <h3 className="text-base font-bold text-[#26342F] mb-4">
            چالاکییەکان بەپێی مانگەکان
          </h3>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyActivitiesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3EAE6" />
                <XAxis dataKey="مانگ" tick={{ fontSize: 10, fill: '#26342F' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#26342F' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="چالاکییەکان"
                  stroke="#218568"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#C7A45B' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Upcoming Events */}
        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#26342F]">چالاکی و بۆنە داهاتووەکان</h3>
            <button
              onClick={() => onNavigate('activities')}
              className="text-xs font-bold text-[#155B49] hover:underline"
            >
              بینینی هەمووان
            </button>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">هیچ چالاکییەکی داهاتوو نییە.</p>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((ev: any) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9F7] border border-[#E3EAE6]"
                >
                  <div>
                    <p className="text-sm font-bold text-[#26342F]">{ev.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ev.location || 'شوێن دیارینەکراوە'} • {formatDate(ev.date)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#155B49] bg-white px-2.5 py-1 rounded-lg border border-[#E3EAE6]">
                    {ev.time || '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Tasks */}
        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#26342F]">ئەرکە هەڵپەسێردراوەکان</h3>
            <button
              onClick={() => onNavigate('tasks_meetings')}
              className="text-xs font-bold text-[#155B49] hover:underline"
            >
              بینینی هەمووان
            </button>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">هیچ ئەرکێکی تەواونەکراو نییە.</p>
          ) : (
            <div className="space-y-3">
              {pendingTasks.map((t: any) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9F7] border border-[#E3EAE6]"
                >
                  <div>
                    <p className="text-sm font-bold text-[#26342F]">{t.title}</p>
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

        {/* Recent Documents */}
        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#26342F]">دوایین بەڵگەنامەکان</h3>
            <button
              onClick={() => onNavigate('archive')}
              className="text-xs font-bold text-[#155B49] hover:underline"
            >
              ئەرشیفی دیجیتاڵی
            </button>
          </div>
          {recentDocs.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">هیچ بەڵگەنامەیەک تۆمار نەکراوە.</p>
          ) : (
            <div className="space-y-2.5">
              {recentDocs.map((d: any) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9F7] border border-[#E3EAE6]"
                >
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-[#155B49] shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#26342F]">{d.title}</p>
                      <p className="text-xs text-slate-500">
                        {d.category} • ژمارە: {d.docNumber || '—'}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={d.confidentiality || 'ئاسایی'} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Important Notifications */}
        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#26342F]">ئاگادارکردنەوە گرنگەکان</h3>
            <button
              onClick={() => onNavigate('notifications')}
              className="text-xs font-bold text-[#155B49] hover:underline"
            >
              هەموو ئاگادارکردنەوەکان
            </button>
          </div>
          {importantNotifications.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">هیچ ئاگادارکردنەوەیەک نییە.</p>
          ) : (
            <div className="space-y-2.5">
              {importantNotifications.map((n: any) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-xl border ${
                    n.read
                      ? 'bg-[#F7F9F7] border-[#E3EAE6]'
                      : 'bg-emerald-50/60 border-emerald-200'
                  }`}
                >
                  <p className="text-sm font-bold text-[#26342F]">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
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
// MODULE 2: MEMBERS MANAGEMENT (ئەندامان)
// ============================================================================
function MembersModule({
  members,
  activities,
  orgSettings,
  perms,
  onSave,
  onDelete,
  onToast,
}: any) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('هەمووان');
  const [typeFilter, setTypeFilter] = useState('هەمووان');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [viewingProfile, setViewingProfile] = useState<any>(null);
  const [printingCard, setPrintingCard] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const emptyForm = {
    fullName: '',
    phone: '',
    email: '',
    birthDate: '',
    gender: 'نێر',
    address: '',
    membershipNumber: '',
    membershipType: MEMBER_TYPES[0],
    joiningDate: new Date().toISOString().split('T')[0],
    status: 'چالاک',
    notes: '',
    photoUrl: '',
  };
  const [form, setForm] = useState<any>(emptyForm);

  const filtered = useMemo(() => {
    return members.filter((m: any) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        (m.fullName || '').toLowerCase().includes(q) ||
        (m.membershipNumber || '').toLowerCase().includes(q) ||
        (m.phone || '').includes(q);
      const matchStatus = statusFilter === 'هەمووان' || m.status === statusFilter;
      const matchType = typeFilter === 'هەمووان' || m.membershipType === typeFilter;
      return matchSearch && matchStatus && matchType;
    });
  }, [members, search, statusFilter, typeFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      membershipNumber: generateMembershipNumber(members),
    });
    setModalOpen(true);
  };

  const openEdit = (member: any) => {
    setEditing(member);
    setForm({ ...emptyForm, ...member });
    setModalOpen(true);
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
      onToast('تکایە ناوی تەواوی ئەندام بنووسە.', 'error');
      return;
    }
    await onSave(form, editing?.id);
    setModalOpen(false);
  };

  const toggleStatus = async (m: any) => {
    const nextStatus = m.status === 'چالاک' ? 'ناچالاک' : 'چالاک';
    await onSave({ ...m, status: nextStatus }, m.id);
  };

  const handleExport = () => {
    const headers = [
      'ژمارەی ئەندامێتی',
      'ناوی تەواو',
      'جۆری ئەندامێتی',
      'ژمارە مۆبایل',
      'ئیمەیڵ',
      'ناونیشان',
      'بەرواری پەیوەندیکردن',
      'دۆخ',
    ];
    const rows = filtered.map((m: any) => [
      m.membershipNumber,
      m.fullName,
      m.membershipType,
      m.phone,
      m.email,
      m.address,
      m.joiningDate,
      m.status,
    ]);
    exportToExcelCSV('ئەندامانی-ڕێکخراوی-ژیار', headers, rows);
    onToast('فایلی ئێکسڵ بە سەرکەوتوویی دابەزێنرا.', 'success');
  };

  const getMemberHistory = (memberId: string) =>
    activities.filter((a: any) => Array.isArray(a.attendees) && a.attendees.includes(memberId));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
            بەڕێوەبردنی ئەندامان
          </h2>
          <p className="text-sm text-slate-500">
            تۆمارکردن، گەڕان، چاپکردنی کارتی ئەندامێتی و بەدواداچوونی ئەندامان
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          {perms.canExport && (
            <>
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E3EAE6] bg-white hover:bg-slate-50 text-sm font-medium text-[#26342F]"
              >
                <Download className="w-4 h-4 text-[#155B49]" />
                ئێکسڵ
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E3EAE6] bg-white hover:bg-slate-50 text-sm font-medium text-[#26342F]"
              >
                <Printer className="w-4 h-4 text-[#155B49]" />
                چاپکردن
              </button>
            </>
          )}
          {perms.canCreate && (
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] hover:bg-[#218568] text-white text-sm font-bold"
            >
              <Plus className="w-4 h-4" />
              زیادکردنی ئەندامی نوێ
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#E3EAE6] p-4 grid grid-cols-1 md:grid-cols-3 gap-3 no-print">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            placeholder="گەڕان بەپێی ناو یان ژمارەی ئەندامێتی..."
            className="w-full pr-10 pl-3 py-2 rounded-xl border border-[#E3EAE6] text-sm focus:border-[#155B49] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e: any) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm focus:border-[#155B49] focus:outline-none"
        >
          <option value="هەمووان">هەموو دۆخەکان</option>
          {MEMBER_STATUSES.map((s: string) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e: any) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm focus:border-[#155B49] focus:outline-none"
        >
          <option value="هەمووان">هەموو جۆرەکانی ئەندامێتی</option>
          {MEMBER_TYPES.map((t: any) => (
            <option key={t} value={t}>
              {t}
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
        <div className="bg-white rounded-2xl border border-[#E3EAE6] overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#F7F9F7] border-b border-[#E3EAE6] text-slate-600">
              <tr>
                <th className="py-3.5 px-4 font-bold">ئەندام</th>
                <th className="py-3.5 px-4 font-bold">ژمارەی ئەندامێتی</th>
                <th className="py-3.5 px-4 font-bold">جۆر</th>
                <th className="py-3.5 px-4 font-bold">مۆبایل</th>
                <th className="py-3.5 px-4 font-bold">دۆخ</th>
                <th className="py-3.5 px-4 font-bold text-center no-print">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE6]">
              {filtered.map((m: any) => (
                <tr key={m.id} className="hover:bg-[#F7F9F7]/60 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {m.photoUrl ? (
                        <img
                          src={m.photoUrl}
                          alt={m.fullName}
                          className="w-9 h-9 rounded-full object-cover border border-[#E3EAE6]"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#155B49]/10 text-[#155B49] font-bold flex items-center justify-center">
                          {(m.fullName || 'ئ')[0]}
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-[#26342F]">{m.fullName}</p>
                        <p className="text-xs text-slate-500">{m.address || '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-bold text-[#155B49]">
                    {m.membershipNumber}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{m.membershipType}</td>
                  <td className="py-3 px-4 text-slate-700" dir="ltr">
                    {m.phone || '—'}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={m.status} />
                  </td>
                  <td className="py-3 px-4 no-print">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => setViewingProfile(m)}
                        className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#155B49]"
                        title="پرۆفایل"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setPrintingCard(m)}
                        className="p-1.5 rounded-lg hover:bg-amber-50 text-[#9A7B36]"
                        title="کارتی ئەندامێتی"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      {perms.canEdit && (
                        <>
                          <button
                            onClick={() => toggleStatus(m)}
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"
                            title="چالاککردن / ناچالاککردن"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEdit(m)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
                            title="دەستکاری"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {perms.canDelete && (
                        <button
                          onClick={() => setDeleteTarget(m)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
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

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'دەستکاریکردنی زانیاری ئەندام' : 'تۆمارکردنی ئەندامی نوێ'}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناوی تەواو *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e: any) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ژمارەی ئەندامێتی</label>
            <input
              type="text"
              value={form.membershipNumber}
              onChange={(e: any) => setForm({ ...form, membershipNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm bg-[#F7F9F7] font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">جۆری ئەندامێتی</label>
            <select
              value={form.membershipType}
              onChange={(e: any) => setForm({ ...form, membershipType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              {MEMBER_TYPES.map((t: any) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ژمارە مۆبایل</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e: any) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئیمەیڵ</label>
            <input
              type="email"
              value={form.email}
              onChange={(e: any) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرواری لەدایکبوون</label>
            <input
              type="date"
              value={form.birthDate}
              onChange={(e: any) => setForm({ ...form, birthDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ڕەگەز</label>
            <select
              value={form.gender}
              onChange={(e: any) => setForm({ ...form, gender: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              <option value="نێر">نێر</option>
              <option value="مێ">مێ</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرواری پەیوەندیکردن</label>
            <input
              type="date"
              value={form.joiningDate}
              onChange={(e: any) => setForm({ ...form, joiningDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">دۆخی ئەندامێتی</label>
            <select
              value={form.status}
              onChange={(e: any) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              {MEMBER_STATUSES.map((s: string) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناونیشان</label>
            <input
              type="text"
              value={form.address}
              onChange={(e: any) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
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
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">تێبینی</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e: any) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#155B49] hover:bg-[#218568] text-white text-sm font-bold"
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
        title="پرۆفایلی ئەندام"
      >
        {viewingProfile && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-[#E3EAE6]">
              {viewingProfile.photoUrl ? (
                <img
                  src={viewingProfile.photoUrl}
                  alt={viewingProfile.fullName}
                  className="w-16 h-16 rounded-2xl object-cover border border-[#E3EAE6]"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#155B49] text-white text-2xl font-bold flex items-center justify-center">
                  {(viewingProfile.fullName || 'ئ')[0]}
                </div>
              )}
              <div>
                <h4 className="text-lg font-extrabold text-[#26342F]">
                  {viewingProfile.fullName}
                </h4>
                <p className="text-xs font-mono text-[#155B49] font-bold">
                  {viewingProfile.membershipNumber}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <StatusBadge status={viewingProfile.status} />
                  <span className="text-xs text-slate-500">{viewingProfile.membershipType}</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-[#F7F9F7]">
                <span className="text-xs text-slate-500 block">مۆبایل</span>
                <span className="font-bold">{viewingProfile.phone || '—'}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F7F9F7]">
                <span className="text-xs text-slate-500 block">ئیمەیڵ</span>
                <span className="font-bold">{viewingProfile.email || '—'}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F7F9F7]">
                <span className="text-xs text-slate-500 block">بەرواری پەیوەندیکردن</span>
                <span className="font-bold">{formatDate(viewingProfile.joiningDate)}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F7F9F7]">
                <span className="text-xs text-slate-500 block">ناونیشان</span>
                <span className="font-bold">{viewingProfile.address || '—'}</span>
              </div>
            </div>
            <div>
              <h5 className="text-sm font-bold text-[#155B49] mb-2">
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
                      className="p-2.5 rounded-xl border border-[#E3EAE6] flex justify-between text-xs"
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
            <div className="rounded-2xl border-2 border-[#155B49] overflow-hidden bg-white shadow-md">
              <div className="bg-[#155B49] text-white p-4 flex items-center justify-between">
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
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#C7A45B] text-[#26342F]">
                  کارتی ئەندامێتی
                </span>
              </div>
              <div className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-1.5 text-sm">
                  <p className="text-lg font-extrabold text-[#26342F]">
                    {printingCard.fullName}
                  </p>
                  <p className="text-xs text-slate-600">
                    ژمارەی ئەندامێتی:{' '}
                    <strong className="font-mono text-[#155B49]">
                      {printingCard.membershipNumber}
                    </strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    جۆر: <strong>{printingCard.membershipType}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    بەرواری پەیوەندی: <strong>{formatDate(printingCard.joiningDate)}</strong>
                  </p>
                </div>
                <QRCodeSVG
                  value={`${printingCard.membershipNumber}|${printingCard.fullName}`}
                  size={88}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
              >
                <Printer className="w-4 h-4" />
                چاپکردنی کارت
              </button>
            </div>
          </div>
        )}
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
// MODULE 3: EMPLOYEES & VOLUNTEERS (کارمەندان و خۆبەخشان)
// ============================================================================
function StaffModule({
  staff,
  departments,
  projects,
  tasks,
  perms,
  onSave,
  onDelete,
  onToast,
}: any) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('هەمووان');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [viewing, setViewing] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const emptyForm = {
    fullName: '',
    staffType: 'کارمەند',
    departmentId: '',
    position: '',
    supervisor: '',
    phone: '',
    email: '',
    joiningDate: new Date().toISOString().split('T')[0],
    status: 'چالاک',
  };
  const [form, setForm] = useState<any>(emptyForm);

  const filtered = useMemo(
    () =>
      staff.filter((s: any) => {
        const q = search.trim().toLowerCase();
        const matchQ =
          !q ||
          (s.fullName || '').toLowerCase().includes(q) ||
          (s.position || '').toLowerCase().includes(q);
        const matchT = typeFilter === 'هەمووان' || s.staffType === typeFilter;
        return matchQ && matchT;
      }),
    [staff, search, typeFilter]
  );

  const getDeptName = (id: string) => departments.find((d: any) => d.id === id)?.name || 'دیارینەکراو';

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      onToast('تکایە ناوی تەواو بنووسە.', 'error');
      return;
    }
    await onSave(form, editing?.id);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
            کارمەندان و خۆبەخشان
          </h2>
          <p className="text-sm text-slate-500">
            بەڕێوەبردنی ستافی کارگێڕی، خۆبەخشان و دابەشکردنیان بەسەر بەشەکاندا
          </p>
        </div>
        {perms.canCreate && (
          <button
            onClick={() => {
              setEditing(null);
              setForm(emptyForm);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] hover:bg-[#218568] text-white text-sm font-bold"
          >
            <Plus className="w-4 h-4" />
            زیادکردنی کارمەند / خۆبەخش
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-[#E3EAE6] p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            placeholder="گەڕان بەپێی ناو یان پلە..."
            className="w-full pr-10 pl-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e: any) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
        >
          <option value="هەمووان">هەمووان (کارمەند و خۆبەخش)</option>
          <option value="کارمەند">کارمەند</option>
          <option value="خۆبەخش">خۆبەخش</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="هیچ کارمەند یان خۆبەخشێک نەدۆزرایەوە"
          actionLabel={perms.canCreate ? 'زیادکردنی نوێ' : undefined}
          onAction={() => {
            setEditing(null);
            setForm(emptyForm);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-[#E3EAE6] overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#F7F9F7] border-b border-[#E3EAE6] text-slate-600">
              <tr>
                <th className="py-3.5 px-4 font-bold">ناوی تەواو</th>
                <th className="py-3.5 px-4 font-bold">جۆر</th>
                <th className="py-3.5 px-4 font-bold">بەش</th>
                <th className="py-3.5 px-4 font-bold">پلە / ئەرک</th>
                <th className="py-3.5 px-4 font-bold">سەرپەرشتیار</th>
                <th className="py-3.5 px-4 font-bold">دۆخ</th>
                <th className="py-3.5 px-4 font-bold text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE6]">
              {filtered.map((s: any) => (
                <tr key={s.id} className="hover:bg-[#F7F9F7]/60">
                  <td className="py-3 px-4 font-bold text-[#26342F]">{s.fullName}</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#155B49]/10 text-[#155B49]">
                      {s.staffType}
                    </span>
                  </td>
                  <td className="py-3 px-4">{getDeptName(s.departmentId)}</td>
                  <td className="py-3 px-4">{s.position || '—'}</td>
                  <td className="py-3 px-4">{s.supervisor || '—'}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => setViewing(s)}
                        className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#155B49]"
                        title="وردەکاری"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {perms.canEdit && (
                        <button
                          onClick={() => {
                            setEditing(s);
                            setForm({ ...emptyForm, ...s });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
                          title="دەستکاری"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      {perms.canDelete && (
                        <button
                          onClick={() => setDeleteTarget(s)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'دەستکاریکردنی کارمەند / خۆبەخش' : 'زیادکردنی کارمەند / خۆبەخش'}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناوی تەواو *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e: any) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">جۆر</label>
            <select
              value={form.staffType}
              onChange={(e: any) => setForm({ ...form, staffType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              <option value="کارمەند">کارمەند</option>
              <option value="خۆبەخش">خۆبەخش</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەش</label>
            <select
              value={form.departmentId}
              onChange={(e: any) => setForm({ ...form, departmentId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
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
            <label className="block text-xs font-bold mb-1">پلە / ناونیشانی وەزیفی</label>
            <input
              type="text"
              value={form.position}
              onChange={(e: any) => setForm({ ...form, position: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">سەرپەرشتیار</label>
            <input
              type="text"
              value={form.supervisor}
              onChange={(e: any) => setForm({ ...form, supervisor: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">مۆبایل</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e: any) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرواری دەستبەکاربوون</label>
            <input
              type="date"
              value={form.joiningDate}
              onChange={(e: any) => setForm({ ...form, joiningDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">دۆخ</label>
            <select
              value={form.status}
              onChange={(e: any) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              <option value="چالاک">چالاک</option>
              <option value="ناچالاک">ناچالاک</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
            >
              پاشەکەوتکردن
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!viewing}
        onClose={() => setViewing(null)}
        title="پرۆفایل و ئەرکەکانی کارمەند"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F7F9F7] border border-[#E3EAE6]">
              <h4 className="font-extrabold text-base text-[#155B49]">{viewing.fullName}</h4>
              <p className="text-xs text-slate-600 mt-1">
                {viewing.staffType} • {viewing.position || '—'} • بەشی{' '}
                {getDeptName(viewing.departmentId)}
              </p>
            </div>
            <div>
              <h5 className="text-sm font-bold mb-2">پڕۆژە پەیوەندیدارەکان</h5>
              {projects.filter(
                (p: any) =>
                  p.manager === viewing.fullName ||
                  (p.teamMembers || '').includes(viewing.fullName)
              ).length === 0 ? (
                <p className="text-xs text-slate-400">هیچ پڕۆژەیەک دیاری نەکراوە.</p>
              ) : (
                <div className="space-y-2">
                  {projects
                    .filter(
                      (p: any) =>
                        p.manager === viewing.fullName ||
                        (p.teamMembers || '').includes(viewing.fullName)
                    )
                    .map((p: any) => (
                      <div
                        key={p.id}
                        className="p-2.5 rounded-xl border border-[#E3EAE6] flex justify-between text-xs"
                      >
                        <span className="font-bold">{p.title}</span>
                        <StatusBadge status={p.status} />
                      </div>
                    ))}
                </div>
              )}
            </div>
            <div>
              <h5 className="text-sm font-bold mb-2">ئەرکە ڕاسپێردراوەکان</h5>
              {tasks.filter((t: any) => t.assignee === viewing.fullName).length === 0 ? (
                <p className="text-xs text-slate-400">هیچ ئەرکێک تۆمار نەکراوە.</p>
              ) : (
                <div className="space-y-2">
                  {tasks
                    .filter((t: any) => t.assignee === viewing.fullName)
                    .map((t: any) => (
                      <div
                        key={t.id}
                        className="p-2.5 rounded-xl border border-[#E3EAE6] flex justify-between text-xs"
                      >
                        <span className="font-bold">{t.title}</span>
                        <StatusBadge status={t.status} />
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="سڕینەوەی تۆمار"
        message={`ئایا دڵنیایت لە سڕینەوەی "${deleteTarget?.fullName}"؟`}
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
// MODULE 4: DEPARTMENTS MANAGEMENT (بەشەکان)
// ============================================================================
function DepartmentsModule({ departments, staff, perms, onSave, onDelete, onToast }: any) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [form, setForm] = useState({ name: '', manager: '', description: '' });

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onToast('تکایە ناوی بەش بنووسە.', 'error');
      return;
    }
    await onSave(form, editing?.id);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
            بەڕێوەبردنی بەشەکان
          </h2>
          <p className="text-sm text-slate-500">
            پێکهاتەی کارگێڕی و بەشەکانی لقی ڕاپەڕین
          </p>
        </div>
        {perms.canCreate && (
          <button
            onClick={() => {
              setEditing(null);
              setForm({ name: '', manager: '', description: '' });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] hover:bg-[#218568] text-white text-sm font-bold"
          >
            <Plus className="w-4 h-4" />
            دروستکردنی بەشی نوێ
          </button>
        )}
      </div>

      {departments.length === 0 ? (
        <EmptyState
          title="هیچ بەشێک دروست نەکراوە"
          actionLabel={perms.canCreate ? 'دروستکردنی بەش' : undefined}
          onAction={() => {
            setEditing(null);
            setForm({ name: '', manager: '', description: '' });
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((dept: any) => {
            const deptStaff = staff.filter((s: any) => s.departmentId === dept.id);
            return (
              <div
                key={dept.id}
                className="bg-white rounded-2xl border border-[#E3EAE6] p-5 flex flex-col justify-between shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-[#155B49]/10 text-[#155B49] flex items-center justify-center">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-[#26342F]">{dept.name}</h3>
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
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      {perms.canDelete && (
                        <button
                          onClick={() => setDeleteTarget(dept)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                    {dept.description || 'بێ وەسف'}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E3EAE6] flex items-center justify-between text-xs">
                  <span className="text-slate-500">ژمارەی ستاف:</span>
                  <span className="font-bold text-[#155B49] bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    {deptStaff.length} کەس
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرپرسی بەش</label>
            <input
              type="text"
              value={form.manager}
              onChange={(e: any) => setForm({ ...form, manager: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">وەسف و ئەرکەکانی بەش</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e: any) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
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
// MODULE 5: PROJECTS MANAGEMENT (پڕۆژەکان + 8 TABS DETAIL VIEW)
// ============================================================================
function ProjectsModule({
  projects,
  activities,
  documents,
  perms,
  onSave,
  onDelete,
  onToast,
}: any) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('هەمووان');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  // Milestone & Update inline forms
  const [newMilestone, setNewMilestone] = useState({ title: '', dueDate: '', done: false });
  const [newUpdate, setNewUpdate] = useState('');

  const emptyForm = {
    code: '',
    title: '',
    description: '',
    objectives: '',
    category: PROJECT_CATEGORIES[0],
    manager: '',
    teamMembers: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    budget: '',
    progress: 0,
    status: 'پلانداڕێژراو',
    milestones: [],
    updates: [],
  };
  const [form, setForm] = useState<any>(emptyForm);

  const selectedProject = useMemo(
    () => projects.find((p: any) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const filtered = useMemo(
    () =>
      projects.filter((p: any) => {
        const q = search.trim().toLowerCase();
        const matchQ =
          !q ||
          (p.title || '').toLowerCase().includes(q) ||
          (p.code || '').toLowerCase().includes(q);
        const matchS = statusFilter === 'هەمووان' || p.status === statusFilter;
        return matchQ && matchS;
      }),
    [projects, search, statusFilter]
  );

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.title.trim()) {
      onToast('تکایە ناونیشانی پڕۆژە بنووسە.', 'error');
      return;
    }
    await onSave(
      { ...form, progress: Number(form.progress || 0) },
      editing?.id
    );
    setModalOpen(false);
  };

  const addMilestone = async () => {
    if (!newMilestone.title.trim() || !selectedProject) return;
    const updated = [
      ...(selectedProject.milestones || []),
      { id: Date.now().toString(), ...newMilestone },
    ];
    await onSave({ ...selectedProject, milestones: updated }, selectedProject.id);
    setNewMilestone({ title: '', dueDate: '', done: false });
  };

  const toggleMilestone = async (mId: string) => {
    if (!selectedProject) return;
    const updated = (selectedProject.milestones || []).map((m: any) =>
      m.id === mId ? { ...m, done: !m.done } : m
    );
    await onSave({ ...selectedProject, milestones: updated }, selectedProject.id);
  };

  const addProgressUpdate = async () => {
    if (!newUpdate.trim() || !selectedProject) return;
    const updated = [
      {
        id: Date.now().toString(),
        text: newUpdate.trim(),
        date: new Date().toISOString().split('T')[0],
      },
      ...(selectedProject.updates || []),
    ];
    await onSave({ ...selectedProject, updates: updated }, selectedProject.id);
    setNewUpdate('');
  };

  if (selectedProject) {
    const relatedActivities = activities.filter((a: any) => a.projectId === selectedProject.id);
    const relatedDocs = documents.filter((d: any) => d.projectId === selectedProject.id);
    const tabs = [
      { id: 'overview', label: 'پوختە' },
      { id: 'objectives', label: 'ئامانجەکان' },
      { id: 'milestones', label: 'قۆناغەکان' },
      { id: 'team', label: 'تیمی پڕۆژە' },
      { id: 'activities', label: 'چالاکییە پەیوەندیدارەکان' },
      { id: 'documents', label: 'بەڵگەنامەکان' },
      { id: 'updates', label: 'نوێکارییەکان' },
      { id: 'report', label: 'ڕاپۆرتی کۆتایی' },
    ];

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            onClick={() => setSelectedProjectId(null)}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#155B49] hover:underline"
          >
            <ChevronRight className="w-4 h-4" />
            گەڕانەوە بۆ لیستی پڕۆژەکان
          </button>
          <StatusBadge status={selectedProject.status} />
        </div>

        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-mono font-bold text-[#C7A45B]">
                {selectedProject.code}
              </span>
              <h2 className="text-xl font-extrabold text-[#26342F] mt-0.5">
                {selectedProject.title}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                بەرپرسی پڕۆژە: {selectedProject.manager || '—'} • پۆلێن:{' '}
                {selectedProject.category}
              </p>
            </div>
            <div className="w-full sm:w-56">
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>بەرەوپێشچوون</span>
                <span className="text-[#155B49]">{selectedProject.progress || 0}%</span>
              </div>
              <div className="w-full h-2.5 bg-[#F7F9F7] rounded-full overflow-hidden border border-[#E3EAE6]">
                <div
                  className="h-full bg-[#155B49] rounded-full transition-all"
                  style={{ width: `${selectedProject.progress || 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* 8 Tabs */}
          <div className="flex flex-wrap gap-1.5 mt-5 pt-4 border-t border-[#E3EAE6] no-print">
            {tabs.map((t: any) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  activeTab === t.id
                    ? 'bg-[#155B49] text-white'
                    : 'bg-[#F7F9F7] text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-5">
          {activeTab === 'overview' && (
            <div className="space-y-4 text-sm">
              <p className="leading-relaxed text-slate-700">
                {selectedProject.description || 'هیچ وەسفێک نەنووسراوە.'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-[#F7F9F7]">
                  <span className="text-xs text-slate-500 block">بەرواری دەستپێک</span>
                  <span className="font-bold">{formatDate(selectedProject.startDate)}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F9F7]">
                  <span className="text-xs text-slate-500 block">بەرواری کۆتایی</span>
                  <span className="font-bold">{formatDate(selectedProject.endDate)}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F9F7]">
                  <span className="text-xs text-slate-500 block">بودجەی خەمڵێنراو</span>
                  <span className="font-bold">{selectedProject.budget || 'دیارینەکراوە'}</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'objectives' && (
            <div>
              <h4 className="font-bold text-[#155B49] mb-2">ئامانجەکانی پڕۆژە</h4>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                {selectedProject.objectives || 'هیچ ئامانجێک تۆمار نەکراوە.'}
              </p>
            </div>
          )}

          {activeTab === 'milestones' && (
            <div className="space-y-4">
              {perms.canEdit && (
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newMilestone.title}
                    onChange={(e: any) =>
                      setNewMilestone({ ...newMilestone, title: e.target.value })
                    }
                    placeholder="ناونیشانی قۆناغی نوێ..."
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
                  />
                  <input
                    type="date"
                    value={newMilestone.dueDate}
                    onChange={(e: any) =>
                      setNewMilestone({ ...newMilestone, dueDate: e.target.value })
                    }
                    className="px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
                  />
                  <button
                    onClick={addMilestone}
                    className="px-4 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
                  >
                    زیادکردن
                  </button>
                </div>
              )}
              {(selectedProject.milestones || []).length === 0 ? (
                <p className="text-sm text-slate-400">هیچ قۆناغێک تۆمار نەکراوە.</p>
              ) : (
                <div className="space-y-2">
                  {(selectedProject.milestones || []).map((m: any) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9F7] border border-[#E3EAE6]"
                    >
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!m.done}
                          onChange={() => toggleMilestone(m.id)}
                          className="w-4 h-4 accent-[#155B49]"
                        />
                        <span
                          className={`text-sm font-medium ${
                            m.done ? 'line-through text-slate-400' : 'text-[#26342F]'
                          }`}
                        >
                          {m.title}
                        </span>
                      </label>
                      <span className="text-xs text-slate-500">{formatDate(m.dueDate)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'team' && (
            <div className="space-y-2">
              <p className="text-sm">
                <strong>بەرپرسی پڕۆژە:</strong> {selectedProject.manager || '—'}
              </p>
              <p className="text-sm">
                <strong>ئەندامانی تیم:</strong> {selectedProject.teamMembers || '—'}
              </p>
            </div>
          )}

          {activeTab === 'activities' && (
            <div className="space-y-2">
              {relatedActivities.length === 0 ? (
                <p className="text-sm text-slate-400">
                  هیچ چالاکییەک بەم پڕۆژەیەوە نەبەستراوەتەوە.
                </p>
              ) : (
                relatedActivities.map((a: any) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-xl bg-[#F7F9F7] border border-[#E3EAE6] flex justify-between text-sm"
                  >
                    <span className="font-bold">{a.title}</span>
                    <span className="text-xs text-slate-500">{formatDate(a.date)}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-2">
              {relatedDocs.length === 0 ? (
                <p className="text-sm text-slate-400">
                  هیچ بەڵگەنامەیەک بەم پڕۆژەیەوە نەبەستراوەتەوە.
                </p>
              ) : (
                relatedDocs.map((d: any) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-xl bg-[#F7F9F7] border border-[#E3EAE6] flex justify-between text-sm"
                  >
                    <span className="font-bold">{d.title}</span>
                    <span className="text-xs text-slate-500">{d.category}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'updates' && (
            <div className="space-y-4">
              {perms.canEdit && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newUpdate}
                    onChange={(e: any) => setNewUpdate(e.target.value)}
                    placeholder="نوێکارییەکی نوێ بنووسە..."
                    className="flex-1 px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
                  />
                  <button
                    onClick={addProgressUpdate}
                    className="px-4 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
                  >
                    تۆمارکردن
                  </button>
                </div>
              )}
              {(selectedProject.updates || []).length === 0 ? (
                <p className="text-sm text-slate-400">هیچ نوێکارییەک تۆمار نەکراوە.</p>
              ) : (
                <div className="space-y-2">
                  {(selectedProject.updates || []).map((u: any) => (
                    <div
                      key={u.id}
                      className="p-3 rounded-xl bg-[#F7F9F7] border border-[#E3EAE6]"
                    >
                      <p className="text-sm text-[#26342F]">{u.text}</p>
                      <span className="text-xs text-slate-400">{u.date}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'report' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-extrabold text-base text-[#155B49]">
                  ڕاپۆرتی کۆتایی پڕۆژە: {selectedProject.title}
                </h4>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#155B49] text-white text-xs font-bold no-print"
                >
                  <Printer className="w-4 h-4" />
                  چاپکردنی ڕاپۆرت
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F7F9F7]">
                  <span className="text-slate-500 block">کۆد</span>
                  <strong className="font-mono">{selectedProject.code}</strong>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F9F7]">
                  <span className="text-slate-500 block">بەرەوپێشچوون</span>
                  <strong>{selectedProject.progress || 0}%</strong>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F9F7]">
                  <span className="text-slate-500 block">چالاکییەکان</span>
                  <strong>{relatedActivities.length}</strong>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F9F7]">
                  <span className="text-slate-500 block">بەڵگەنامەکان</span>
                  <strong>{relatedDocs.length}</strong>
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedProject.description}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
            بەڕێوەبردنی پڕۆژەکان
          </h2>
          <p className="text-sm text-slate-500">
            پلاندانان، بەدواداچوونی قۆناغەکان و ڕاپۆرتی پڕۆژەکان
          </p>
        </div>
        {perms.canCreate && (
          <button
            onClick={() => {
              setEditing(null);
              setForm({ ...emptyForm, code: generateProjectCode(projects) });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] hover:bg-[#218568] text-white text-sm font-bold"
          >
            <Plus className="w-4 h-4" />
            دروستکردنی پڕۆژەی نوێ
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-[#E3EAE6] p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            placeholder="گەڕان بەپێی ناو یان کۆدی پڕۆژە..."
            className="w-full pr-10 pl-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e: any) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
        >
          <option value="هەمووان">هەموو دۆخەکان</option>
          {PROJECT_STATUSES.map((s: string) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="هیچ پڕۆژەیەک نەدۆزرایەوە"
          actionLabel={perms.canCreate ? 'دروستکردنی پڕۆژە' : undefined}
          onAction={() => {
            setEditing(null);
            setForm({ ...emptyForm, code: generateProjectCode(projects) });
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((p: any) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-[#E3EAE6] p-5 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono font-bold text-[#C7A45B]">
                      {p.code}
                    </span>
                    <h3 className="text-base font-extrabold text-[#26342F] mt-0.5">
                      {p.title}
                    </h3>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                  {p.description || '—'}
                </p>
                <div className="mt-4">
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-slate-500">بەرەوپێشچوون</span>
                    <span className="text-[#155B49]">{p.progress || 0}%</span>
                  </div>
                  <div className="w-full h-2 bg-[#F7F9F7] rounded-full overflow-hidden border border-[#E3EAE6]">
                    <div
                      className="h-full bg-[#155B49] rounded-full"
                      style={{ width: `${p.progress || 0}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E3EAE6] flex items-center justify-between">
                <button
                  onClick={() => {
                    setSelectedProjectId(p.id);
                    setActiveTab('overview');
                  }}
                  className="text-xs font-bold text-[#155B49] hover:underline"
                >
                  کردنەوەی وردەکاری پڕۆژە ←
                </button>
                <div className="flex gap-1">
                  {perms.canEdit && (
                    <button
                      onClick={() => {
                        setEditing(p);
                        setForm({ ...emptyForm, ...p });
                        setModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                  {perms.canDelete && (
                    <button
                      onClick={() => setDeleteTarget(p)}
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'دەستکاریکردنی پڕۆژە' : 'دروستکردنی پڕۆژەی نوێ'}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">کۆدی پڕۆژە</label>
            <input
              type="text"
              value={form.code}
              onChange={(e: any) => setForm({ ...form, code: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">پۆلێن</label>
            <select
              value={form.category}
              onChange={(e: any) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              {PROJECT_CATEGORIES.map((c: string) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناونیشانی پڕۆژە *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e: any) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرپرسی پڕۆژە</label>
            <input
              type="text"
              value={form.manager}
              onChange={(e: any) => setForm({ ...form, manager: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">دۆخ</label>
            <select
              value={form.status}
              onChange={(e: any) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              {PROJECT_STATUSES.map((s: string) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرواری دەستپێک</label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e: any) => setForm({ ...form, startDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرواری کۆتایی</label>
            <input
              type="date"
              value={form.endDate}
              onChange={(e: any) => setForm({ ...form, endDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بودجە (ئارەزوومەندانە)</label>
            <input
              type="text"
              value={form.budget}
              onChange={(e: any) => setForm({ ...form, budget: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">
              ڕێژەی بەرەوپێشچوون ({form.progress}%)
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={form.progress}
              onChange={(e: any) => setForm({ ...form, progress: Number(e.target.value) })}
              className="w-full accent-[#155B49]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ئەندامانی تیم</label>
            <input
              type="text"
              value={form.teamMembers}
              onChange={(e: any) => setForm({ ...form, teamMembers: e.target.value })}
              placeholder="ناوی ئەندامان بە کۆما جیا بکەرەوە..."
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">وەسف</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e: any) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ئامانجەکان</label>
            <textarea
              rows={2}
              value={form.objectives}
              onChange={(e: any) => setForm({ ...form, objectives: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
            >
              پاشەکەوتکردن
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="سڕینەوەی پڕۆژە"
        message={`ئایا دڵنیایت لە سڕینەوەی پڕۆژەی "${deleteTarget?.title}"؟`}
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
// MODULE 6: ACTIVITIES & EVENTS (چالاکی و بۆنەکان - LIST + CALENDAR + ATTENDANCE)
// ============================================================================
function ActivitiesModule({
  activities,
  projects,
  members,
  perms,
  onSave,
  onDelete,
  onToast,
}: any) {
  const [viewMode, setViewMode] = useState('list');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [attendanceTarget, setAttendanceTarget] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());

  const emptyForm = {
    title: '',
    projectId: '',
    manager: '',
    location: '',
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    expectedParticipants: 0,
    actualParticipants: 0,
    outcomes: '',
    attendees: [],
  };
  const [form, setForm] = useState<any>(emptyForm);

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
      editing?.id
    );
    setModalOpen(false);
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
    setAttendanceTarget({ ...activity, attendees: updated, actualParticipants: updated.length });
  };

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
            چالاکی و بۆنەکان
          </h2>
          <p className="text-sm text-slate-500">
            ڕێکخستنی چالاکییەکان، تۆمارکردنی ئامادەبووان و ڕۆژژمێری بۆنەکان
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-white border border-[#E3EAE6] p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                viewMode === 'list' ? 'bg-[#155B49] text-white' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              لیست
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                viewMode === 'calendar' ? 'bg-[#155B49] text-white' : 'text-slate-600'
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
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] hover:bg-[#218568] text-white text-sm font-bold"
            >
              <Plus className="w-4 h-4" />
              چالاکی نوێ
            </button>
          )}
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-5">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => {
                if (calMonth === 0) {
                  setCalMonth(11);
                  setCalYear(calYear - 1);
                } else setCalMonth(calMonth - 1);
              }}
              className="p-2 rounded-xl border border-[#E3EAE6] hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h3 className="font-extrabold text-[#155B49]">
              {KURDISH_MONTHS[calMonth]} {calYear}
            </h3>
            <button
              onClick={() => {
                if (calMonth === 11) {
                  setCalMonth(0);
                  setCalYear(calYear + 1);
                } else setCalMonth(calMonth + 1);
              }}
              className="p-2 rounded-xl border border-[#E3EAE6] hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-500 mb-2">
            {KURDISH_DAYS.map((d: any) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: daysInMonth }, (_: any, i: number) => {
              const day = i + 1;
              const dateKey = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(
                day
              ).padStart(2, '0')}`;
              const dayActs = activities.filter((a: any) => a.date === dateKey);
              return (
                <div
                  key={day}
                  className="min-h-[76px] p-2 rounded-xl border border-[#E3EAE6] bg-[#F7F9F7]/50 flex flex-col"
                >
                  <span className="text-xs font-bold text-slate-600">{day}</span>
                  <div className="mt-1 space-y-1">
                    {dayActs.map((a: any) => (
                      <div
                        key={a.id}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[#155B49] text-white truncate"
                        title={a.title}
                      >
                        {a.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : activities.length === 0 ? (
        <EmptyState
          title="هیچ چالاکییەک تۆمار نەکراوە"
          actionLabel={perms.canCreate ? 'زیادکردنی چالاکی' : undefined}
          onAction={() => {
            setEditing(null);
            setForm(emptyForm);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activities.map((a: any) => {
            const proj = projects.find((p: any) => p.id === a.projectId);
            return (
              <div
                key={a.id}
                className="bg-white rounded-2xl border border-[#E3EAE6] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-extrabold text-[#26342F]">{a.title}</h3>
                    <span className="text-xs font-bold text-[#155B49] bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      {formatDate(a.date)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    شوێن: {a.location || '—'} • کاتژمێر: {a.time || '—'}
                  </p>
                  {proj && (
                    <p className="text-xs text-[#C7A45B] font-bold mt-1">
                      پڕۆژەی پەیوەندیدار: {proj.title}
                    </p>
                  )}
                  <div className="mt-3 flex gap-3 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-[#F7F9F7]">
                      پێشبینیکراو: <strong>{a.expectedParticipants || 0}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#F7F9F7]">
                      ئامادەبوو: <strong>{a.actualParticipants || 0}</strong>
                    </span>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E3EAE6] flex items-center justify-between">
                  <button
                    onClick={() => setAttendanceTarget(a)}
                    className="text-xs font-bold text-[#155B49] hover:underline"
                  >
                    بەڕێوەبردنی ئامادەبوون ({(a.attendees || []).length})
                  </button>
                  <div className="flex gap-1">
                    {perms.canEdit && (
                      <button
                        onClick={() => {
                          setEditing(a);
                          setForm({ ...emptyForm, ...a });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                    {perms.canDelete && (
                      <button
                        onClick={() => setDeleteTarget(a)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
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
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">پڕۆژەی پەیوەندیدار (ئارەزوومەندانە)</label>
            <select
              value={form.projectId}
              onChange={(e: any) => setForm({ ...form, projectId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              <option value="">چالاکی سەربەخۆ</option>
              {projects.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرپرسی چالاکی</label>
            <input
              type="text"
              value={form.manager}
              onChange={(e: any) => setForm({ ...form, manager: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەروار</label>
            <input
              type="date"
              value={form.date}
              onChange={(e: any) => setForm({ ...form, date: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">کاتژمێر</label>
            <input
              type="time"
              value={form.time}
              onChange={(e: any) => setForm({ ...form, time: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">شوێن</label>
            <input
              type="text"
              value={form.location}
              onChange={(e: any) => setForm({ ...form, location: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەشداربووانی پێشبینیکراو</label>
            <input
              type="number"
              value={form.expectedParticipants}
              onChange={(e: any) => setForm({ ...form, expectedParticipants: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئامادەبووانی ڕاستەقینە</label>
            <input
              type="number"
              value={form.actualParticipants}
              onChange={(e: any) => setForm({ ...form, actualParticipants: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ئەنجام و دەرەنجامەکان</label>
            <textarea
              rows={2}
              value={form.outcomes}
              onChange={(e: any) => setForm({ ...form, outcomes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
            >
              پاشەکەوتکردن
            </button>
          </div>
        </form>
      </Modal>

      {/* Attendance Manager Modal */}
      <Modal
        isOpen={!!attendanceTarget}
        onClose={() => setAttendanceTarget(null)}
        title={`تۆماری ئامادەبووان — ${attendanceTarget?.title || ''}`}
      >
        {attendanceTarget && (
          <div className="space-y-3">
            {members.length === 0 ? (
              <p className="text-sm text-slate-400">
                هیچ ئەندامێک تۆمار نەکراوە بۆ دیاریکردنی ئامادەبوون.
              </p>
            ) : (
              members.map((m: any) => {
                const checked = (attendanceTarget.attendees || []).includes(m.id);
                return (
                  <label
                    key={m.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-[#E3EAE6] hover:bg-[#F7F9F7] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAttendee(attendanceTarget, m.id)}
                        className="w-4 h-4 accent-[#155B49]"
                      />
                      <span className="text-sm font-bold">{m.fullName}</span>
                    </div>
                    <span className="text-xs font-mono text-slate-500">
                      {m.membershipNumber}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        )}
      </Modal>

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
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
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
                ? 'bg-[#155B49] text-white'
                : 'bg-white border border-[#E3EAE6] text-slate-600'
            }`}
          >
            ئەرکەکان ({tasks.length})
          </button>
          <button
            onClick={() => setSubTab('meetings')}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              subTab === 'meetings'
                ? 'bg-[#155B49] text-white'
                : 'bg-white border border-[#E3EAE6] text-slate-600'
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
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
                  className="bg-white rounded-2xl border border-[#E3EAE6] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-[#26342F]">{t.title}</h4>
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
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
                  className="bg-white rounded-2xl border border-[#E3EAE6] p-5 space-y-2.5"
                >
                  <div className="flex justify-between items-start">
                    <h4 className="font-extrabold text-[#26342F]">{m.title}</h4>
                    <span className="text-xs font-bold text-[#155B49]">{formatDate(m.date)}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    شوێن: {m.location || '—'} • بەشداربووان: {m.participants || '—'}
                  </p>
                  {m.decisions && (
                    <div className="p-2.5 rounded-xl bg-[#F7F9F7] text-xs text-slate-700">
                      <strong>بڕیارەکان:</strong> {m.decisions}
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#E3EAE6] flex items-center justify-between">
                    {perms.canCreate && (
                      <button
                        onClick={() => createFollowUpTask(m)}
                        className="text-xs font-bold text-[#155B49] hover:underline"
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
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">کەسی بەرپرس</label>
            <input
              type="text"
              value={taskForm.assignee}
              onChange={(e: any) => setTaskForm({ ...taskForm, assignee: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">دوا مۆڵەت</label>
            <input
              type="date"
              value={taskForm.deadline}
              onChange={(e: any) => setTaskForm({ ...taskForm, deadline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">لەپێشینەیی</label>
            <select
              value={taskForm.priority}
              onChange={(e: any) => setTaskForm({ ...taskForm, priority: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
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
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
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
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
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
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەروار</label>
            <input
              type="date"
              value={meetingForm.date}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, date: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">شوێن</label>
            <input
              type="text"
              value={meetingForm.location}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, location: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">بەشداربووان</label>
            <input
              type="text"
              value={meetingForm.participants}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, participants: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">بەرنامەی کار</label>
            <textarea
              rows={2}
              value={meetingForm.agenda}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, agenda: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">کۆنووسی کۆبوونەوە</label>
            <textarea
              rows={2}
              value={meetingForm.minutes}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, minutes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">بڕیارەکان</label>
            <textarea
              rows={2}
              value={meetingForm.decisions}
              onChange={(e: any) => setMeetingForm({ ...meetingForm, decisions: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMeetingModal(false)}
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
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
  projects,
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
    projectId: '',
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
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
          >
            <Upload className="w-4 h-4" />
            بارکردنی بەڵگەنامە
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-[#E3EAE6] p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            placeholder="گەڕان بەپێی ناونیشان یان ژمارەی نووسراو..."
            className="w-full pr-10 pl-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e: any) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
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
        <div className="bg-white rounded-2xl border border-[#E3EAE6] overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#F7F9F7] border-b border-[#E3EAE6] text-slate-600">
              <tr>
                <th className="py-3.5 px-4 font-bold">ناونیشان</th>
                <th className="py-3.5 px-4 font-bold">ژمارە</th>
                <th className="py-3.5 px-4 font-bold">پۆلێن</th>
                <th className="py-3.5 px-4 font-bold">بەروار</th>
                <th className="py-3.5 px-4 font-bold">نهێنیبوون</th>
                <th className="py-3.5 px-4 font-bold">وەشان</th>
                <th className="py-3.5 px-4 font-bold text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE6]">
              {filtered.map((d: any) => (
                <tr key={d.id} className="hover:bg-[#F7F9F7]/60">
                  <td className="py-3 px-4 font-bold text-[#26342F]">{d.title}</td>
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
                        className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#155B49]"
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
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ژمارەی نووسراو</label>
            <input
              type="text"
              value={form.docNumber}
              onChange={(e: any) => setForm({ ...form, docNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">پۆلێن</label>
            <select
              value={form.category}
              onChange={(e: any) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              {DOCUMENT_CATEGORIES.map((c: string) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">بەرواری بەڵگەنامە</label>
            <input
              type="date"
              value={form.docDate}
              onChange={(e: any) => setForm({ ...form, docDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئاستی نهێنیبوون</label>
            <select
              value={form.confidentiality}
              onChange={(e: any) => setForm({ ...form, confidentiality: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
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
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">وەرگر</label>
            <input
              type="text"
              value={form.recipient}
              onChange={(e: any) => setForm({ ...form, recipient: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">پڕۆژەی پەیوەندیدار</label>
            <select
              value={form.projectId}
              onChange={(e: any) => setForm({ ...form, projectId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              <option value="">هیچ پڕۆژەیەک</option>
              {projects.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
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
              <p className="text-xs text-[#155B49] mt-1">فایلی هەڵبژێردراو: {form.fileName}</p>
            )}
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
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
            <div className="grid grid-cols-2 gap-2 text-xs bg-[#F7F9F7] p-3 rounded-xl">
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
                  className="max-h-96 mx-auto rounded-xl border border-[#E3EAE6]"
                />
              ) : previewDoc.fileType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.fileData}
                  title={previewDoc.title}
                  className="w-full h-96 rounded-xl border border-[#E3EAE6]"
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
// MODULE 9: REPORTS & ANALYTICS (ڕاپۆرت و شیکارییەکان)
// ============================================================================
function ReportsModule({
  members,
  staff,
  projects,
  activities,
  documents,
  orgSettings,
  onToast,
}: any) {
  const [reportType, setReportType] = useState('annual');

  const reportOptions = [
    { id: 'annual', label: 'ڕاپۆرتی ساڵانەی گشتی' },
    { id: 'members', label: 'ڕاپۆرتی ئەندامان' },
    { id: 'staff', label: 'ڕاپۆرتی کارمەندان' },
    { id: 'projects', label: 'ڕاپۆرتی پڕۆژەکان' },
    { id: 'activities', label: 'ڕاپۆرتی چالاکییەکان' },
    { id: 'archive', label: 'ڕاپۆرتی ئەرشیف' },
  ];

  const memberStatusPie = useMemo(
    () =>
      MEMBER_STATUSES.map((s: string) => ({
        name: s,
        value: members.filter((m: any) => m.status === s).length,
      })),
    [members]
  );

  const projectStatusBar = useMemo(
    () =>
      PROJECT_STATUSES.map((s: string) => ({
        دۆخ: s,
        ژمارە: projects.filter((p: any) => p.status === s).length,
      })),
    [projects]
  );

  const handleExportCurrent = () => {
    if (reportType === 'members') {
      exportToExcelCSV(
        'ڕاپۆرتی-ئەندامان',
        ['ژمارە', 'ناو', 'جۆر', 'دۆخ'],
        members.map((m: any) => [m.membershipNumber, m.fullName, m.membershipType, m.status])
      );
    } else if (reportType === 'projects') {
      exportToExcelCSV(
        'ڕاپۆرتی-پڕۆژەکان',
        ['کۆد', 'ناونیشان', 'بەرپرس', 'بەرەوپێشچوون', 'دۆخ'],
        projects.map((p: any) => [p.code, p.title, p.manager, `${p.progress}%`, p.status])
      );
    } else {
      exportToExcelCSV(
        'ڕاپۆرتی-گشتی-ژیار',
        ['بەش', 'کۆی گشتی'],
        [
          ['ئەندامان', members.length],
          ['کارمەندان و خۆبەخشان', staff.length],
          ['پڕۆژەکان', projects.length],
          ['چالاکییەکان', activities.length],
          ['بەڵگەنامەکان', documents.length],
        ]
      );
    }
    onToast('ڕاپۆرت بە فۆرماتی ئێکسڵ دابەزێنرا.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
            ڕاپۆرت و شیکارییەکان
          </h2>
          <p className="text-sm text-slate-500">
            دروستکردنی ڕاپۆرتی فەرمی، چاپکردن و هەناردەکردن بۆ ئێکسڵ
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportCurrent}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E3EAE6] bg-white text-sm font-bold text-[#26342F]"
          >
            <Download className="w-4 h-4 text-[#155B49]" />
            هەناردەکردن بۆ ئێکسڵ
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
          >
            <Printer className="w-4 h-4" />
            چاپکردن / PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 no-print">
        {reportOptions.map((opt: any) => (
          <button
            key={opt.id}
            onClick={() => setReportType(opt.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
              reportType === opt.id
                ? 'bg-[#155B49] text-white'
                : 'bg-white border border-[#E3EAE6] text-slate-600'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Printable Report Header */}
      <div className="bg-white rounded-2xl border border-[#E3EAE6] p-6 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#E3EAE6]">
          <div className="flex items-center gap-3">
            <OrgLogo logoUrl={orgSettings.logoUrl} size="md" showLabel={false} />
            <div>
              <h3 className="text-lg font-extrabold text-[#155B49]">
                {orgSettings.orgName || 'ڕێکخراوی ژیار'} — {orgSettings.branchName || 'لقی ڕاپەڕین'}
              </h3>
              <p className="text-xs text-slate-500">
                {reportOptions.find((r: any) => r.id === reportType)?.label}
              </p>
            </div>
          </div>
          <span className="text-xs text-slate-500">
            بەروار: {new Date().toISOString().split('T')[0]}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          <div className="p-3 rounded-xl bg-[#F7F9F7]">
            <span className="text-xs text-slate-500 block">ئەندامان</span>
            <strong className="text-xl text-[#155B49]">{members.length}</strong>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F9F7]">
            <span className="text-xs text-slate-500 block">ستاف</span>
            <strong className="text-xl text-[#155B49]">{staff.length}</strong>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F9F7]">
            <span className="text-xs text-slate-500 block">پڕۆژەکان</span>
            <strong className="text-xl text-[#155B49]">{projects.length}</strong>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F9F7]">
            <span className="text-xs text-slate-500 block">چالاکییەکان</span>
            <strong className="text-xl text-[#155B49]">{activities.length}</strong>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F9F7]">
            <span className="text-xs text-slate-500 block">بەڵگەنامەکان</span>
            <strong className="text-xl text-[#155B49]">{documents.length}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-bold text-[#26342F] mb-3">دابەشبوونی دۆخی ئەندامان</h4>
            <div className="h-60" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={memberStatusPie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {memberStatusPie.map((_: any, i: number) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#26342F] mb-3">پڕۆژەکان بەپێی دۆخ</h4>
            <div className="h-60" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={projectStatusBar}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3EAE6" />
                  <XAxis dataKey="دۆخ" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="ژمارە" fill="#218568" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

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
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
            ناوەندی ئاگادارکردنەوەکان
          </h2>
          <p className="text-sm text-slate-500">ئاگاداربوون لە نوێکاری و چالاکییەکانی سیستەم</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter(filter === 'all' ? 'unread' : 'all')}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E3EAE6] text-xs font-bold"
          >
            {filter === 'all' ? 'تەنها نەخوێنراوەکان' : 'پیشاندانی هەمووان'}
          </button>
          <button
            onClick={onMarkAllRead}
            className="px-4 py-2 rounded-xl bg-[#155B49] text-white text-xs font-bold"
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
                  ? 'bg-white border-[#E3EAE6]'
                  : 'bg-emerald-50/70 border-emerald-200'
              }`}
            >
              <div>
                <h4 className="text-sm font-bold text-[#26342F]">{n.title}</h4>
                <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  {n.createdAt ? new Date(n.createdAt).toLocaleString('ku') : ''}
                </span>
              </div>
              {!n.read && (
                <button
                  onClick={() => onMarkRead(n.id)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#E3EAE6] text-xs font-bold text-[#155B49]"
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
// MODULE 11: USERS, ROLES & AUDIT LOGS (بەکارهێنەران و دەسەڵاتەکان)
// ============================================================================
function UsersModule({ users, auditLogs, perms, onSaveUser, onToast }: any) {
  const [tab, setTab] = useState('users');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: ROLES[6],
    active: true,
  });

  if (!perms.canManageUsers) {
    return (
      <EmptyState
        title="دەسەڵاتی پێویستت نییە"
        subtitle="تەنها بەڕێوەبەری سیستەم و بەرپرسی لق دەتوانن بەکارهێنەران بەڕێوەببەن."
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
            بەکارهێنەران، دەسەڵاتەکان و تۆماری چالاکی
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTab('users')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
              tab === 'users'
                ? 'bg-[#155B49] text-white'
                : 'bg-white border border-[#E3EAE6]'
            }`}
          >
            بەکارهێنەران ({users.length})
          </button>
          <button
            onClick={() => setTab('roles')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
              tab === 'roles'
                ? 'bg-[#155B49] text-white'
                : 'bg-white border border-[#E3EAE6]'
            }`}
          >
            خشتەی دەسەڵاتەکان
          </button>
          <button
            onClick={() => setTab('audit')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
              tab === 'audit'
                ? 'bg-[#155B49] text-white'
                : 'bg-white border border-[#E3EAE6]'
            }`}
          >
            تۆماری چالاکی سیستەم
          </button>
        </div>
      </div>

      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setEditing(null);
                setForm({
                  fullName: '',
                  email: '',
                  password: '',
                  role: ROLES[6],
                  active: true,
                });
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
            >
              <UserPlus className="w-4 h-4" />
              دروستکردنی هەژماری نوێ
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-[#E3EAE6] overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F7F9F7] border-b border-[#E3EAE6] text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-bold">ناوی تەواو</th>
                  <th className="py-3 px-4 font-bold">ئیمەیڵ</th>
                  <th className="py-3 px-4 font-bold">ڕۆڵ</th>
                  <th className="py-3 px-4 font-bold">دۆخ</th>
                  <th className="py-3 px-4 font-bold text-center">کردارەکان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAE6]">
                {users.map((u: any) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4 font-bold">{u.fullName}</td>
                    <td className="py-3 px-4 text-xs">{u.email}</td>
                    <td className="py-3 px-4 text-xs font-bold text-[#155B49]">{u.role}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={u.active !== false ? 'چالاک' : 'ناچالاک'} />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => {
                          setEditing(u);
                          setForm({ ...u });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div className="bg-white rounded-2xl border border-[#E3EAE6] overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#F7F9F7] border-b border-[#E3EAE6]">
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
        <div className="bg-white rounded-2xl border border-[#E3EAE6] p-4 space-y-2">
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
                  className="p-3 rounded-xl bg-[#F7F9F7] border border-[#E3EAE6] flex flex-wrap justify-between text-xs gap-2"
                >
                  <div>
                    <strong className="text-[#155B49]">{log.actor}</strong>: {log.action}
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
        title={editing ? 'دەستکاریکردنی هەژمار' : 'دروستکردنی هەژماری نوێ'}
      >
        <form
          onSubmit={async (e: any) => {
            e.preventDefault();
            if (!form.fullName || !form.email || !form.password) {
              onToast('تکایە هەموو خانە پێویستەکان پڕبکەرەوە.', 'error');
              return;
            }
            await onSaveUser(
              { ...form, email: form.email.trim().toLowerCase() },
              editing?.id
            );
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-bold mb-1">ناوی تەواو *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e: any) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئیمەیڵ *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e: any) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">وشەی نهێنی *</label>
            <input
              type="password"
              value={form.password}
              onChange={(e: any) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ڕۆڵ و دەسەڵات</label>
            <select
              value={form.role}
              onChange={(e: any) => setForm({ ...form, role: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              {ROLES.map((r: any) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={form.active !== false}
              onChange={(e: any) => setForm({ ...form, active: e.target.checked })}
              className="accent-[#155B49]"
            />
            هەژمار چالاکە
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            >
              پاشگەزبوونەوە
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#155B49] text-white text-sm font-bold"
            >
              پاشەکەوتکردن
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
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#26342F]">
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
        className="bg-white rounded-2xl border border-[#E3EAE6] p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center gap-5 pb-5 border-b border-[#E3EAE6]">
          <OrgLogo logoUrl={form.logoUrl} size="lg" />
          <div className="space-y-2">
            <h4 className="font-bold text-sm text-[#26342F]">لۆگۆی فەرمی ڕێکخراو</h4>
            <p className="text-xs text-slate-500">
              لۆگۆی فەرمی بە فۆرماتی PNG یان SVG باربکە بۆ پیشاندانی لە هەموو بەشەکان و کارتەکاندا.
            </p>
            {perms.canManageSettings && (
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#155B49] text-white text-xs font-bold">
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
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ناوی لق</label>
            <input
              type="text"
              value={form.branchName || ''}
              onChange={(e: any) => setForm({ ...form, branchName: e.target.value })}
              disabled={!perms.canManageSettings}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ژمارە مۆبایل</label>
            <input
              type="text"
              value={form.phone || ''}
              onChange={(e: any) => setForm({ ...form, phone: e.target.value })}
              disabled={!perms.canManageSettings}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ئیمەیڵی فەرمی</label>
            <input
              type="email"
              value={form.email || ''}
              onChange={(e: any) => setForm({ ...form, email: e.target.value })}
              disabled={!perms.canManageSettings}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">ناونیشان</label>
            <input
              type="text"
              value={form.address || ''}
              onChange={(e: any) => setForm({ ...form, address: e.target.value })}
              disabled={!perms.canManageSettings}
              className="w-full px-3 py-2 rounded-xl border border-[#E3EAE6] text-sm"
            />
          </div>
        </div>

        {perms.canManageSettings && (
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#155B49] hover:bg-[#218568] text-white text-sm font-bold"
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
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeModule, setActiveModule] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<any[]>([]);

  // Firestore Collections State
  const [members, setMembers] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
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

  const addToast = useCallback((message: string, type: string = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev: any[]) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev: any[]) => prev.filter((t: any) => t.id !== id));
    }, 3500);
  }, []);

  // 1) Firebase Auth Init (MANDATORY RULE 3)
  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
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

  // 2) Firestore Real-time Subscriptions (Guarded by fbUser)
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
      bindCol('staff', setStaff),
      bindCol('departments', setDepartments),
      bindCol('projects', setProjects),
      bindCol('activities', setActivities),
      bindCol('tasks', setTasks),
      bindCol('meetings', setMeetings),
      bindCol('documents', setDocuments),
      bindCol('notifications', setNotifications),
      bindCol('users', setUsers),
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

  // Audit & Notification Helpers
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

  // Generic CRUD helper
  const saveRecord = async (colName: string, data: any, id: string | null, label: string, notifyTitle: string | null = null) => {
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
          await pushNotification(notifyTitle, `${label} لەلایەن ${currentUser?.fullName || 'سیستەم'} تۆمارکرا.`);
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

  const handleLogin = (email: string, password: string) => {
    const found = users.find(
      (u: any) => u.email === email && u.password === password && u.active !== false
    );
    if (found) {
      setCurrentUser(found);
      addToast(`بەخێربێیتەوە، ${found.fullName}`);
      return true;
    }
    return false;
  };

  const handleRegisterFirstAdmin = async ({ fullName, email, password }: any) => {
    const role = users.length === 0 ? 'بەڕێوەبەری سیستەم' : 'ئەندام / کارمەند';
    const newUser = {
      fullName,
      email,
      password,
      role,
      active: true,
      createdAt: new Date().toISOString(),
    };
    const ref = await addDoc(getPublicCol('users'), newUser);
    setCurrentUser({ id: ref.id, ...newUser });
    addToast(`هەژمارەکەت بە ڕۆڵی "${role}" دروستکرا.`);
  };

  const perms = useMemo(() => {
    if (!currentUser) return DEFAULT_ROLE_PERMISSIONS['ئەندام / کارمەند'];
    return (
      DEFAULT_ROLE_PERMISSIONS[currentUser.role] ||
      DEFAULT_ROLE_PERMISSIONS['ئەندام / کارمەند']
    );
  }, [currentUser]);

  const unreadCount = useMemo(
    () => notifications.filter((n: any) => !n.read).length,
    [notifications]
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@300;400;500;600;700;800&display=swap');
        html, body, #root {
          font-family: 'Noto Sans Arabic', sans-serif;
          background-color: #F7F9F7;
          color: #26342F;
        }
        @media print {
          .no-print { display: none !important; }
          body { background: #FFFFFF !important; }
        }
      `}</style>

      {!currentUser ? (
        <LoginScreen
          orgSettings={orgSettings}
          users={users}
          onLogin={handleLogin}
          onRegisterFirstAdmin={handleRegisterFirstAdmin}
          loadingAuth={!authReady}
        />
      ) : (
        <div dir="rtl" lang="ckb" className="min-h-screen flex bg-[#F7F9F7] text-[#26342F]">
          {/* Mobile Overlay */}
          {sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/40 z-30 lg:hidden no-print"
            />
          )}

          {/* Right Sidebar */}
          <aside
            className={`fixed lg:sticky top-0 right-0 z-40 h-screen w-72 bg-[#155B49] text-white flex flex-col transition-transform duration-200 no-print ${
              sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
            }`}
          >
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <OrgLogo logoUrl={orgSettings.logoUrl} size="sm" showLabel={false} />
                <div>
                  <h1 className="font-extrabold text-sm leading-tight">
                    {orgSettings.orgName || 'ڕێکخراوی ژیار'}
                  </h1>
                  <p className="text-[11px] text-emerald-200">
                    {orgSettings.branchName || 'لقی ڕاپەڕین'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item: any) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveModule(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#155B49] font-bold shadow-xs'
                        : 'text-emerald-50 hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </span>
                    {item.id === 'notifications' && unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#C7A45B] text-[#26342F]">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-white/10">
              <div className="flex items-center justify-between gap-2">
                <div className="truncate">
                  <p className="text-xs font-bold truncate">{currentUser.fullName}</p>
                  <p className="text-[11px] text-emerald-200 truncate">{currentUser.role}</p>
                </div>
                <button
                  onClick={() => setCurrentUser(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/80 transition-colors"
                  title="چوونەدەرەوە"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Top Bar */}
            <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-[#E3EAE6] px-4 sm:px-6 py-3 flex items-center justify-between no-print">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden p-2 rounded-xl border border-[#E3EAE6] text-[#26342F]"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <span className="text-sm font-bold text-[#155B49]">
                  {NAV_ITEMS.find((i: any) => i.id === activeModule)?.label}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveModule('notifications')}
                  className="relative p-2 rounded-xl border border-[#E3EAE6] hover:bg-[#F7F9F7] text-[#26342F]"
                  aria-label="ئاگادارکردنەوەکان"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-[#26342F]">{currentUser.fullName}</p>
                  <p className="text-[11px] text-slate-500">{currentUser.role}</p>
                </div>
              </div>
            </header>

            {/* Module View */}
            <main className="p-4 sm:p-6 flex-1 max-w-7xl w-full mx-auto">
              {activeModule === 'dashboard' && (
                <DashboardModule
                  members={members}
                  staff={staff}
                  projects={projects}
                  activities={activities}
                  documents={documents}
                  tasks={tasks}
                  notifications={notifications}
                  onNavigate={setActiveModule}
                />
              )}

              {activeModule === 'members' && (
                <MembersModule
                  members={members}
                  activities={activities}
                  orgSettings={orgSettings}
                  perms={perms}
                  onToast={addToast}
                  onSave={(data: any, id: string | null) =>
                    saveRecord('members', data, id, `ئەندام (${data.fullName})`)
                  }
                  onDelete={(id: string, name: string) => deleteRecord('members', id, `ئەندام (${name})`)} 
                />
              )}

              {activeModule === 'staff' && (
                <StaffModule
                  staff={staff}
                  departments={departments}
                  projects={projects}
                  tasks={tasks}
                  perms={perms}
                  onToast={addToast}
                  onSave={(data: any, id: string | null) =>
                    saveRecord('staff', data, id, `کارمەند/خۆبەخش (${data.fullName})`)
                  }
                  onDelete={(id: string, name: string) => deleteRecord('staff', id, `ستاف (${name})`)} 
                />
              )}

              {activeModule === 'departments' && (
                <DepartmentsModule
                  departments={departments}
                  staff={staff}
                  perms={perms}
                  onToast={addToast}
                  onSave={(data: any, id: string | null) =>
                    saveRecord('departments', data, id, `بەشی (${data.name})`)
                  }
                  onDelete={(id: string, name: string) => deleteRecord('departments', id, `بەشی (${name})`)} 
                />
              )}

              {activeModule === 'projects' && (
                <ProjectsModule
                  projects={projects}
                  activities={activities}
                  documents={documents}
                  perms={perms}
                  onToast={addToast}
                  onSave={(data: any, id: string | null) =>
                    saveRecord(
                      'projects',
                      data,
                      id,
                      `پڕۆژەی (${data.title})`,
                      'پڕۆژەی نوێ تۆمارکرا'
                    )
                  }
                  onDelete={(id: string, title: string) => deleteRecord('projects', id, `پڕۆژەی (${title})`)} 
                />
              )}

              {activeModule === 'activities' && (
                <ActivitiesModule
                  activities={activities}
                  projects={projects}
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
                  onDelete={(id: string, title: string) => deleteRecord('activities', id, `چالاکی (${title})`)} 
                />
              )}

              {activeModule === 'tasks_meetings' && (
                <TasksMeetingsModule
                  tasks={tasks}
                  meetings={meetings}
                  perms={perms}
                  onToast={addToast}
                  onSaveTask={(data: any, id: string | null) =>
                    saveRecord('tasks', data, id, `ئەرکی (${data.title})`, 'ئەرکی نوێ ڕاسپێردرا')
                  }
                  onDeleteTask={(id: string, title: string) => deleteRecord('tasks', id, `ئەرکی (${title})`)} 
                  onSaveMeeting={(data: any, id: string | null) =>
                    saveRecord('meetings', data, id, `کۆبوونەوەی (${data.title})`)
                  }
                  onDeleteMeeting={(id: string, title: string) =>
                    deleteRecord('meetings', id, `کۆبوونەوەی (${title})`)
                  }
                />
              )}

              {activeModule === 'archive' && (
                <ArchiveModule
                  documents={documents}
                  projects={projects}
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

              {activeModule === 'reports' && (
                <ReportsModule
                  members={members}
                  staff={staff}
                  projects={projects}
                  activities={activities}
                  documents={documents}
                  orgSettings={orgSettings}
                  onToast={addToast}
                />
              )}

              {activeModule === 'notifications' && (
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

              {activeModule === 'users' && (
                <UsersModule
                  users={users}
                  auditLogs={auditLogs}
                  perms={perms}
                  onToast={addToast}
                  onSaveUser={(data: any, id: string | null) =>
                    saveRecord('users', data, id, `هەژماری (${data.fullName})`)
                  }
                />
              )}

              {activeModule === 'settings' && (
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
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="fixed bottom-4 left-4 z-[70] space-y-2 no-print" dir="rtl">
        {toasts.map((t: any) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg text-sm font-bold text-white flex items-center gap-2 ${
              t.type === 'error' ? 'bg-rose-600' : 'bg-[#155B49]'
            }`}
          >
            {t.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
}