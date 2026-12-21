import { useState, useMemo } from 'react';
import {
  Sparkles,
  UserCircle,
  CalendarCheck,
  MessageSquarePlus,
  MessageSquare,
  MessageCircle,
  Printer,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
  Search,
  Send,
  Edit3,
  Trash2,
  Eye,
  Smartphone,
  Monitor,
  Share2,
  Download,
  X,
  Upload,
  Building2,
  Calendar,
  List,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { getActivityStatus, isActivityConducted } from '../utils/activityHelpers';
import { printMembershipCards } from '../utils/printCards';

const FEEDBACK_CATEGORIES = [
  'پێشنیار',
  'ڕەخنەی بنیاتنەر',
  'دەستخۆشی',
  'کێشەی کارگێڕی / تەکنیکی',
  'هی تر',
];

const FEEDBACK_STATUSES = ['نوێ', 'لە ژێر پێداچوونەوە', 'وەڵامدراوەتەوە'];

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

const KURDISH_DAYS_SHORT = ['شەممە', 'یەکشەم', 'دووشەم', 'سێشەم', 'چوارشەم', 'پێنجشەم', 'هەینی'];

function formatDate(dateStr?: string) {
  if (!dateStr) return '—';
  return dateStr;
}

function FeedbackStatusBadge({ status }: { status: string }) {
  const styles: Record<string, { badge: string; dot: string }> = {
    نوێ: { badge: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
    'لە ژێر پێداچوونەوە': { badge: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
    وەڵامدراوەتەوە: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  };
  const cfg = styles[status] || styles['نوێ'];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${cfg.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {status || 'نوێ'}
    </span>
  );
}

// ============================================================================
// MEMBER SECTION 1: سەرەتا (MemberHomeModule)
// ============================================================================
export function MemberHomeModule({
  currentUser,
  myMemberRecord,
  departments,
  activities,
  myFeedbacks,
  unreadChatCount,
  orgSettings,
  unlockedAdminCount,
  onNavigate,
  StatusBadge,
}: any) {
  const getDeptName = (id?: string) => {
    if (!id) return 'گشتی';
    return departments.find((d: any) => d.id === id)?.name || 'گشتی';
  };

  const myDepartmentName = useMemo(() => {
    if (!myMemberRecord?.departmentId) return 'بەش دیارینەکراوە';
    return (
      departments.find((d: any) => d.id === myMemberRecord.departmentId)?.name ||
      'بەش دیارینەکراوە'
    );
  }, [departments, myMemberRecord]);

  const conductedActivities = useMemo(
    () =>
      activities
        .filter((a: any) => isActivityConducted(a))
        .sort((a: any, b: any) => (b.date || '').localeCompare(a.date || '')),
    [activities]
  );

  const myAttendedCount = useMemo(() => {
    if (!myMemberRecord) return 0;
    return activities.filter(
      (a: any) =>
        getActivityStatus(a) !== 'ئەنجامنەدراوە' &&
        Array.isArray(a.attendees) &&
        a.attendees.includes(myMemberRecord.id)
    ).length;
  }, [activities, myMemberRecord]);

  const repliedFeedbacks = useMemo(
    () => myFeedbacks.filter((f: any) => f.adminReply),
    [myFeedbacks]
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="relative rounded-3xl bg-gradient-to-l from-[#047857] via-[#059669] to-[#10B981] text-white p-6 sm:p-8 shadow-[0_14px_34px_-16px_rgba(5,150,105,0.34)] overflow-hidden">
        <div className="pointer-events-none absolute -top-16 -left-16 w-64 h-64 rounded-full bg-[#6EE7B7]/25 blur-3xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15 text-[11px] font-semibold text-[#A7F3D0] mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              پۆرتاڵی ئەندامان • {orgSettings?.orgName || 'ڕێکخراوی ژیار'}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              بەخێربێیت، {currentUser?.fullName}
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 mt-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 bg-white/12 px-2.5 py-0.5 rounded-lg border border-white/15">
                <Building2 className="w-3.5 h-3.5 text-[#A7F3D0]" />
                ئەندامی بەش: {myDepartmentName}
              </span>
              {myMemberRecord?.membershipNumber && (
                <span className="bg-white/12 px-2.5 py-0.5 rounded-lg font-mono text-xs" dir="ltr">
                  {myMemberRecord.membershipNumber}
                </span>
              )}
              {unlockedAdminCount > 0 && (
                <span className="bg-white/20 text-white px-2.5 py-0.5 rounded-lg text-xs font-bold">
                  {unlockedAdminCount} بەشی کارگێڕیت بۆ کراوەتەوە
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              گفتوگۆ
              {unreadChatCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#112A22] text-[10px] font-extrabold">
                  {unreadChatCount}
                </span>
              )}
            </button>
            <button
              onClick={() => onNavigate('member_profile')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer"
            >
              <UserCircle className="w-4 h-4" />
              پڕۆفایلی من
            </button>
            <button
              onClick={() => onNavigate('member_feedback')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-[#047857] text-xs sm:text-sm font-extrabold shadow-sm transition-all cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              ناردنی پێشنیار
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">ئەندامی بەش</p>
          <p className="text-base font-extrabold text-[#059669] mt-2 truncate">{myDepartmentName}</p>
          <div className="mt-2">
            <StatusBadge status={myMemberRecord?.status || 'چالاک'} />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">بەشداربوونەکانم</p>
          <p className="text-3xl font-extrabold text-[#059669] mt-2 tabular-nums">{myAttendedCount}</p>
          <p className="text-xs text-slate-400 mt-1">چالاکی بەشداربوو</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">چالاکییە ئەنجامدراوەکان</p>
          <p className="text-3xl font-extrabold text-[#0F2620] mt-2 tabular-nums">{conductedActivities.length}</p>
          <p className="text-xs text-slate-400 mt-1">کۆی ڕاپۆرتی چالاکییەکان</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2ECE7] p-5 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">فیدباک و پێشنیارەکانم</p>
          <p className="text-3xl font-extrabold text-[#98762E] mt-2 tabular-nums">{myFeedbacks.length}</p>
          <p className="text-xs text-slate-400 mt-1">{repliedFeedbacks.length} وەڵامدراوەتەوە</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#059669] flex items-center justify-center">
                <CalendarCheck className="w-4 h-4" />
              </div>
              <h3 className="text-base font-extrabold text-[#0F2620]">دوایین چالاکییە ئەنجامدراوەکان</h3>
            </div>
            <button
              onClick={() => onNavigate('member_activities')}
              className="text-xs font-bold text-[#059669] hover:bg-emerald-50 px-2.5 py-1 rounded-lg cursor-pointer"
            >
              بینینی هەمووان
            </button>
          </div>
          {conductedActivities.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">هیچ چالاکییەکی ئەنجامدراو تۆمار نەکراوە.</p>
          ) : (
            <div className="space-y-3">
              {conductedActivities.slice(0, 4).map((act: any) => {
                const attended = myMemberRecord && Array.isArray(act.attendees) && act.attendees.includes(myMemberRecord.id);
                return (
                  <div
                    key={act.id}
                    className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F2620] truncate">{act.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        بەشی {getDeptName(act.departmentId)} • {formatDate(act.date)}
                      </p>
                    </div>
                    {attended ? (
                      <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                        بەشداربوویت
                      </span>
                    ) : (
                      <span className="shrink-0 text-xs font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-xl border border-[#D9E7E0]">
                        {Array.isArray(act.attendees) ? act.attendees.length : (act.actualParticipants || 0)} ئامادەبوو
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#98762E] flex items-center justify-center">
                <MessageSquare className="w-4 h-4" />
              </div>
              <h3 className="text-base font-extrabold text-[#0F2620]">دوایین فیدباک و پێشنیارەکانم</h3>
            </div>
            <button
              onClick={() => onNavigate('member_feedback')}
              className="text-xs font-bold text-[#059669] hover:bg-emerald-50 px-2.5 py-1 rounded-lg cursor-pointer"
            >
              ناردنی نوێ
            </button>
          </div>
          {myFeedbacks.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-slate-400">هێشتا هیچ فیدباک یان پێشنیارێکت نەناردووە.</p>
              <button
                onClick={() => onNavigate('member_feedback')}
                className="mt-3 px-4 py-2 rounded-xl bg-[#059669] text-white text-xs font-bold cursor-pointer"
              >
                ناردنی یەکەمین پێشنیار
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myFeedbacks.slice(0, 4).map((fb: any) => (
                <div key={fb.id} className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0F2620] truncate">{fb.title}</p>
                    <FeedbackStatusBadge status={fb.status} />
                  </div>
                  {fb.adminReply && (
                    <p className="text-xs text-emerald-800 bg-emerald-50/80 border border-emerald-200/70 rounded-xl p-2 mt-2">
                      <strong>وەڵام:</strong> {fb.adminReply}
                    </p>
                  )}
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
// MEMBER & ADMIN SECTION: پڕۆفایلی من (MemberProfileModule)
// ============================================================================
export function MemberProfileModule({
  currentUser,
  myMemberRecord,
  departments,
  activities,
  orgSettings,
  onUpdateMyProfile,
  onToast,
  OrgLogo,
  QRCodeSVG,
  StatusBadge,
}: any) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const getDeptName = (id?: string) => {
    if (!id) return 'دیارینەکراوە';
    return departments.find((d: any) => d.id === id)?.name || 'دیارینەکراوە';
  };

  const buildForm = () => ({
    fullName: myMemberRecord?.fullName || currentUser?.fullName || '',
    phone: myMemberRecord?.phone || '',
    departmentId: myMemberRecord?.departmentId || '',
    zhyarRole: myMemberRecord?.zhyarRole || '',
    address: myMemberRecord?.address || '',
    birthDate: myMemberRecord?.birthDate || '',
    certificate: myMemberRecord?.certificate || '',
    specialty: myMemberRecord?.specialty || '',
    occupationWorkplace: myMemberRecord?.occupationWorkplace || '',
    joiningYear:
      myMemberRecord?.joiningYear ||
      (myMemberRecord?.joiningDate ? String(myMemberRecord.joiningDate).slice(0, 4) : String(new Date().getFullYear())),
    photoUrl: myMemberRecord?.photoUrl || '',
  });

  const [form, setForm] = useState(buildForm);

  const myDepartmentName = useMemo(
    () => getDeptName(myMemberRecord?.departmentId),
    [departments, myMemberRecord]
  );

  const myHistory = useMemo(() => {
    if (!myMemberRecord) return [];
    return activities
      .filter(
        (a: any) =>
          getActivityStatus(a) !== 'ئەنجامنەدراوە' &&
          Array.isArray(a.attendees) &&
          a.attendees.includes(myMemberRecord.id)
      )
      .sort((a: any, b: any) => (b.date || '').localeCompare(a.date || ''));
  }, [activities, myMemberRecord]);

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

  const handleSave = async (e: any) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      onToast('تکایە ناوی سیانی بنووسە.', 'error');
      return;
    }
    setSaving(true);
    try {
      await onUpdateMyProfile(form);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handlePrintMyCard = () => {
    const resolvedMemNum =
      myMemberRecord?.membershipNumber || currentUser?.membershipNumber || '—';
    const resolvedPass =
      myMemberRecord?.loginPassword || currentUser?.loginPassword || '—';
    const cardRecord = {
      ...(myMemberRecord || {}),
      id: myMemberRecord?.id || currentUser?.id,
      fullName: myMemberRecord?.fullName || currentUser?.fullName || '—',
      membershipNumber: resolvedMemNum,
      loginPassword: resolvedPass,
      departmentId: myMemberRecord?.departmentId || '',
      zhyarRole: myMemberRecord?.zhyarRole || currentUser?.role || 'ئەندام',
      joiningYear:
        myMemberRecord?.joiningYear ||
        (myMemberRecord?.joiningDate
          ? String(myMemberRecord.joiningDate).slice(0, 4)
          : String(new Date().getFullYear())),
    };
    const ok = printMembershipCards(
      [cardRecord],
      getDeptName,
      orgSettings,
      `کارتی ئەندامێتی — ${cardRecord.fullName}`
    );
    if (!ok) {
      onToast('تکایە ڕێگە بدە بە کردنەوەی پەنجەرەی چاپکردن (Pop-up).', 'error');
    }
  };

  const displayMembershipNum =
    myMemberRecord?.membershipNumber || currentUser?.membershipNumber || '—';
  const displayPassword =
    myMemberRecord?.loginPassword || currentUser?.loginPassword || '••••••••';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">پڕۆفایلی من</h2>
          <p className="text-sm text-slate-500">
            زانیارییە کەسییەکان، هەڵبژاردنی بەش و کارتی فەرمی ئەندامێتیت
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrintMyCard}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D9E7E0] bg-white hover:bg-[#ECFDF5] text-sm font-bold text-[#0F2620] cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#059669]" />
            چاپکردنی کارت
          </button>
          <button
            onClick={() => {
              setForm(buildForm());
              setEditing(!editing);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-sm font-bold shadow-sm cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            {editing ? 'پاشگەزبوونەوە' : 'نوێکردنەوەی زانیارییەکانم'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Official Printable Membership Card Preview */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border-2 border-[#059669] overflow-hidden bg-white shadow-lg">
            <div className="bg-gradient-to-l from-[#07241D] via-[#047857] to-[#10B981] text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <OrgLogo logoUrl={orgSettings?.logoUrl} size="sm" showLabel={false} />
                <div>
                  <h4 className="font-extrabold text-sm">{orgSettings?.orgName || 'ڕێکخراوی ژیار'}</h4>
                  <p className="text-xs text-emerald-100">{orgSettings?.branchName || 'لقی ڕاپەڕین'}</p>
                </div>
              </div>
              <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-white/20 text-white border border-white/30">
                کارتی ئەندامێتی
              </span>
            </div>
            <div className="p-5 flex items-center justify-between gap-4">
              <div className="space-y-2 text-sm min-w-0 flex-1">
                <div className="flex items-center gap-3 mb-2">
                  {myMemberRecord?.photoUrl ? (
                    <img
                      src={myMemberRecord.photoUrl}
                      alt={myMemberRecord.fullName}
                      className="w-14 h-14 rounded-2xl object-cover border border-[#D9E7E0]"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#059669] to-[#10B981] text-white text-xl font-extrabold flex items-center justify-center shrink-0">
                      {(myMemberRecord?.fullName || currentUser?.fullName || 'ئ')[0]}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-base font-extrabold text-[#0F2620] truncate">
                      {myMemberRecord?.fullName || currentUser?.fullName}
                    </p>
                    <div className="mt-1">
                      <StatusBadge status={myMemberRecord?.status || 'چالاک'} />
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">ژمارەی ئەندامێتی:</span>
                    <strong className="font-mono text-[#047857]" dir="ltr">
                      {displayMembershipNum}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">پاسوۆردی داخڵبوون:</span>
                    <strong className="font-mono text-[#047857] bg-white px-2 py-0.5 rounded border border-emerald-200" dir="ltr">
                      {displayPassword}
                    </strong>
                  </div>
                </div>

                <p className="text-xs text-slate-600">
                  ئەندامی بەش: <strong>{myDepartmentName}</strong>
                </p>
                <p className="text-xs text-slate-600">
                  ئەرک لە ژیار: <strong>{myMemberRecord?.zhyarRole || currentUser?.role || '—'}</strong>
                </p>
              </div>
              <QRCodeSVG
                value={String(displayMembershipNum !== '—' ? displayMembershipNum : currentUser?.id || 'ZHYAR')}
                size={88}
              />
            </div>
          </div>
        </div>

        {/* Personal Details or Edit Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)] no-print">
          {editing ? (
            <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1.5">ناوی سیانی *</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e: any) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">ژ.مۆبایل</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e: any) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm text-left"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">ئەندامی بەش</label>
                <select
                  value={form.departmentId}
                  onChange={(e: any) => setForm({ ...form, departmentId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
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
                <label className="block text-xs font-bold mb-1.5">ئەرک لە ژیار</label>
                <input
                  type="text"
                  value={form.zhyarRole}
                  onChange={(e: any) => setForm({ ...form, zhyarRole: e.target.value })}
                  placeholder="بۆ نموونە: ئەندامی بەش، سەرپەرشتیار..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">ناونیشان</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e: any) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">ڕێکەوتی لەدایکبوون</label>
                <input
                  type="date"
                  value={form.birthDate}
                  onChange={(e: any) => setForm({ ...form, birthDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">بڕوانامە</label>
                <input
                  type="text"
                  value={form.certificate}
                  onChange={(e: any) => setForm({ ...form, certificate: e.target.value })}
                  placeholder="بەکالۆریۆس، دبلۆم، ماستەر..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">پسپۆڕی</label>
                <input
                  type="text"
                  value={form.specialty}
                  onChange={(e: any) => setForm({ ...form, specialty: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">پیشە و شوێنی کارکردن</label>
                <input
                  type="text"
                  value={form.occupationWorkplace}
                  onChange={(e: any) => setForm({ ...form, occupationWorkplace: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">ساڵی پەیوەندی بە ڕێکخراو</label>
                <input
                  type="text"
                  value={form.joiningYear}
                  onChange={(e: any) => setForm({ ...form, joiningYear: e.target.value })}
                  placeholder="بۆ نموونە: 2024"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm text-left"
                  dir="ltr"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1.5">وێنەی کەسی</label>
                <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F0F7F4] border border-[#D9E7E0] text-xs font-bold text-[#059669]">
                  <Upload className="w-3.5 h-3.5" />
                  هەڵبژاردنی وێنە (تا ٤٠٠ کیلۆبایت)
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-xl border border-[#D9E7E0] text-sm font-semibold cursor-pointer"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-sm font-bold cursor-pointer"
                >
                  {saving ? 'پاشەکەوت دەکرێت...' : 'پاشەکەوتکردن'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <h3 className="text-base font-extrabold text-[#0F2620]">زانیارییە کەسییەکانم</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">ناوی سیانی</span>
                  <strong className="text-[#0F2620]">{myMemberRecord?.fullName || currentUser?.fullName}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">ژ.مۆبایل</span>
                  <strong className="text-[#0F2620]" dir="ltr">{myMemberRecord?.phone || '—'}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">ئەندامی بەش</span>
                  <strong className="text-[#059669]">{myDepartmentName}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">ئەرک لە ژیار</span>
                  <strong className="text-[#0F2620]">{myMemberRecord?.zhyarRole || currentUser?.role || '—'}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">ناونیشان</span>
                  <strong className="text-[#0F2620]">{myMemberRecord?.address || '—'}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">ڕێکەوتی لەدایکبوون</span>
                  <strong className="text-[#0F2620]">{formatDate(myMemberRecord?.birthDate)}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">بڕوانامە</span>
                  <strong className="text-[#0F2620]">{myMemberRecord?.certificate || '—'}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">پسپۆڕی</span>
                  <strong className="text-[#0F2620]">{myMemberRecord?.specialty || '—'}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">پیشە و شوێنی کارکردن</span>
                  <strong className="text-[#0F2620]">{myMemberRecord?.occupationWorkplace || '—'}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                  <span className="text-xs text-slate-500 block">ساڵی پەیوەندی بە ڕێکخراو</span>
                  <strong className="text-[#0F2620]">{myMemberRecord?.joiningYear || '—'}</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)] no-print">
        <h3 className="text-base font-extrabold text-[#0F2620] mb-4">
          تۆماری بەشداربوونم لە چالاکییەکان ({myHistory.length})
        </h3>
        {myHistory.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">
            هێشتا بەشداربوونت لە هیچ چالاکییەکدا تۆمار نەکراوە.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myHistory.map((act: any) => (
              <div
                key={act.id}
                className="p-4 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#0F2620]">{act.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {act.location || '—'} • {formatDate(act.date)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  ئامادەبوویت
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// MEMBER SECTION 3: ڕاپۆرتی چالاکییەکان (LIST + MOBILE-RESPONSIVE CALENDAR)
// ============================================================================
export function MemberActivitiesModule({
  activities,
  departments,
  myMemberRecord,
  Modal,
  EmptyState,
  StatusBadge,
}: any) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'conducted' | 'mine' | 'all'>('all');
  const [deptFilter, setDeptFilter] = useState('هەمووان');
  const [selectedActivity, setSelectedActivity] = useState<any>(null);

  // Calendar state
  const now = new Date();
  const [calYear, setCalYear] = useState<number>(now.getFullYear());
  const [calMonth, setCalMonth] = useState<number>(now.getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState<string>(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  );

  const getDeptName = (id?: string) => {
    if (!id) return 'گشتی';
    return departments.find((d: any) => d.id === id)?.name || 'گشتی';
  };

  const filtered = useMemo(() => {
    return [...activities]
      .filter((a: any) => {
        const status = getActivityStatus(a);
        const attended =
          myMemberRecord && Array.isArray(a.attendees) && a.attendees.includes(myMemberRecord.id);

        if (filterMode === 'conducted' && status !== 'ئەنجامدراوە') return false;
        if (filterMode === 'mine' && !attended) return false;
        if (deptFilter !== 'هەمووان' && (a.departmentId || '') !== deptFilter) return false;

        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          (a.title || '').toLowerCase().includes(q) ||
          (a.location || '').toLowerCase().includes(q) ||
          (a.outcomes || '').toLowerCase().includes(q) ||
          getDeptName(a.departmentId).toLowerCase().includes(q)
        );
      })
      .sort((a: any, b: any) => (b.date || '').localeCompare(a.date || ''));
  }, [activities, filterMode, deptFilter, search, myMemberRecord, departments]);

  // Calendar calculations (Saturday-first Kurdish week: Sat=0, Sun=1, ..., Fri=6)
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayJs = new Date(calYear, calMonth, 1).getDay(); // 0=Sun..6=Sat
  const startOffset = (firstDayJs + 1) % 7; // Sat=0, Sun=1, ..., Fri=6

  const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;
  const monthActivities = useMemo(
    () =>
      filtered
        .filter((a: any) => (a.date || '').startsWith(monthPrefix))
        .sort((a: any, b: any) => (a.date || '').localeCompare(b.date || '')),
    [filtered, monthPrefix]
  );

  const selectedDayActivities = useMemo(
    () => filtered.filter((a: any) => a.date === selectedDayKey),
    [filtered, selectedDayKey]
  );

  const stepCalMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">ڕاپۆرتی چالاکییەکان</h2>
          <p className="text-sm text-slate-500">
            بینینی چالاکییەکان بە شێوەی لیست یان ڕۆژژمێر لەسەر مۆبایل و کۆمپیوتەر
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* List / Calendar Toggle */}
          <div className="flex rounded-2xl bg-white border border-[#D9E7E0] p-1 shadow-2xs">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list' ? 'bg-[#059669] text-white' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              لیست
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'calendar' ? 'bg-[#059669] text-white' : 'text-slate-600'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              ڕۆژژمێر
            </button>
          </div>

          <div className="flex rounded-2xl bg-white border border-[#D9E7E0] p-1">
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                filterMode === 'all' ? 'bg-[#059669] text-white' : 'text-slate-600'
              }`}
            >
              هەمووان
            </button>
            <button
              onClick={() => setFilterMode('conducted')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                filterMode === 'conducted' ? 'bg-[#059669] text-white' : 'text-slate-600'
              }`}
            >
              ئەنجامدراوەکان
            </button>
            <button
              onClick={() => setFilterMode('mine')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                filterMode === 'mine' ? 'bg-[#059669] text-white' : 'text-slate-600'
              }`}
            >
              بەشداربوونەکانم
            </button>
          </div>
        </div>
      </div>

      {/* Search & Department Filter */}
      <div className="bg-white rounded-2xl border border-[#E2ECE7] p-4 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            placeholder="گەڕان لە ناونیشان، شوێن، بەش یان دەرەنجامی چالاکییەکان..."
            className="w-full pr-10 pl-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e: any) => setDeptFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
        >
          <option value="هەمووان">هەموو بەشەکان</option>
          {departments.map((d: any) => (
            <option key={d.id} value={d.id}>
              بەشی {d.name}
            </option>
          ))}
        </select>
      </div>

      {viewMode === 'calendar' ? (
        <div className="space-y-4">
          {/* Responsive Calendar Card */}
          <div className="bg-white rounded-3xl border border-[#E2ECE7] p-4 sm:p-5 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
            <div className="flex items-center justify-between gap-2 mb-4">
              <button
                onClick={() => stepCalMonth(-1)}
                className="p-2 rounded-xl border border-[#D9E7E0] hover:bg-[#ECFDF5] cursor-pointer"
                aria-label="مانگی پێشوو"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="text-center">
                <h3 className="font-extrabold text-sm sm:text-base text-[#059669]">
                  {KURDISH_MONTHS[calMonth]} {calYear}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {monthActivities.length} چالاکی لەم مانگەدا
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    const t = new Date();
                    setCalYear(t.getFullYear());
                    setCalMonth(t.getMonth());
                    setSelectedDayKey(
                      `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
                    );
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-[#ECFDF5] text-[#059669] text-[11px] font-bold cursor-pointer hidden sm:inline-block"
                >
                  ئەمڕۆ
                </button>
                <button
                  onClick={() => stepCalMonth(1)}
                  className="p-2 rounded-xl border border-[#D9E7E0] hover:bg-[#ECFDF5] cursor-pointer"
                  aria-label="مانگی دواتر"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[10px] sm:text-xs font-bold text-slate-500 mb-2">
              {KURDISH_DAYS_SHORT.map((d: string) => (
                <div key={d} className="py-1 truncate">
                  {d}
                </div>
              ))}
            </div>

            {/* Day Cells Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {Array.from({ length: startOffset }, (_: any, idx: number) => (
                <div key={`empty-${idx}`} className="min-h-[46px] sm:min-h-[82px]" />
              ))}

              {Array.from({ length: daysInMonth }, (_: any, i: number) => {
                const day = i + 1;
                const dateKey = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(
                  day
                ).padStart(2, '0')}`;
                const dayActs = filtered.filter((a: any) => a.date === dateKey);
                const isSelected = selectedDayKey === dateKey;
                const isToday =
                  dateKey ===
                  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
                    now.getDate()
                  ).padStart(2, '0')}`;

                return (
                  <button
                    type="button"
                    key={day}
                    onClick={() => setSelectedDayKey(dateKey)}
                    className={`min-h-[48px] sm:min-h-[84px] p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border text-right flex flex-col justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#ECFDF5] border-[#059669] ring-2 ring-[#059669]/25'
                        : dayActs.length > 0
                        ? 'bg-[#F6FAF8] border-[#A7F3D0] hover:bg-[#ECFDF5]'
                        : 'bg-white border-[#EEF3F0] hover:bg-[#F6FAF8]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-[11px] sm:text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                          isToday
                            ? 'bg-[#059669] text-white'
                            : isSelected
                            ? 'text-[#047857]'
                            : 'text-slate-600'
                        }`}
                      >
                        {day}
                      </span>
                      {dayActs.length > 0 && (
                        <span className="sm:hidden flex gap-0.5">
                          {dayActs.slice(0, 3).map((a: any) => {
                            const st = getActivityStatus(a);
                            return (
                              <span
                                key={a.id}
                                className={`w-1.5 h-1.5 rounded-full ${
                                  st === 'ئەنجامنەدراوە'
                                    ? 'bg-rose-500'
                                    : st === 'ئەنجامدراوە'
                                    ? 'bg-emerald-600'
                                    : 'bg-sky-500'
                                }`}
                              />
                            );
                          })}
                        </span>
                      )}
                    </div>

                    {/* Desktop activity pills */}
                    <div className="hidden sm:block mt-1 space-y-1 w-full">
                      {dayActs.slice(0, 2).map((a: any) => {
                        const st = getActivityStatus(a);
                        return (
                          <div
                            key={a.id}
                            onClick={(e: any) => {
                              e.stopPropagation();
                              setSelectedActivity(a);
                            }}
                            className={`text-[10px] px-1.5 py-0.5 rounded-md text-white truncate font-semibold ${
                              st === 'ئەنجامنەدراوە'
                                ? 'bg-rose-500'
                                : st === 'ئەنجامدراوە'
                                ? 'bg-[#059669]'
                                : 'bg-sky-600'
                            }`}
                            title={a.title}
                          >
                            {a.title}
                          </div>
                        );
                      })}
                      {dayActs.length > 2 && (
                        <span className="text-[10px] font-bold text-[#059669] block">
                          + {dayActs.length - 2} تر
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day / Month Details Panel (Makes Mobile Experience Crisp & Effortless) */}
          <div className="bg-white rounded-3xl border border-[#E2ECE7] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-[#0F2620]">
                {selectedDayActivities.length > 0
                  ? `چالاکییەکانی ڕێکەوتی ${selectedDayKey}`
                  : `چالاکییەکانی مانگی ${KURDISH_MONTHS[calMonth]} ${calYear}`}
              </h4>
              <span className="text-xs font-bold text-[#059669]">
                {(selectedDayActivities.length > 0 ? selectedDayActivities : monthActivities).length} چالاکی
              </span>
            </div>

            {(selectedDayActivities.length > 0 ? selectedDayActivities : monthActivities).length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                هیچ چالاکییەک لەم ڕێکەوت و مانگەدا تۆمار نەکراوە.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(selectedDayActivities.length > 0 ? selectedDayActivities : monthActivities).map((act: any) => {
                  const status = getActivityStatus(act);
                  return (
                    <div
                      key={act.id}
                      onClick={() => setSelectedActivity(act)}
                      className="p-4 rounded-2xl bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-[#E6F0EB] transition-colors cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#059669] bg-white px-2 py-0.5 rounded-lg border border-[#D9E7E0]">
                          بەشی {getDeptName(act.departmentId)}
                        </span>
                        <StatusBadge status={status} />
                      </div>
                      <p className="font-extrabold text-sm text-[#0F2620]">{act.title}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(act.date)} • {act.time || '—'} • {act.location || '—'}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="هیچ چالاکییەک نەدۆزرایەوە"
          subtitle="چالاکییە تۆمارکراوەکانی ڕێکخراو لێرەدا دەردەکەون."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((act: any) => {
            const status = getActivityStatus(act);
            const attended =
              myMemberRecord && Array.isArray(act.attendees) && act.attendees.includes(myMemberRecord.id);
            return (
              <div
                key={act.id}
                className="bg-white rounded-3xl border border-[#E2ECE7] p-5 shadow-[0_2px_12px_-6px_rgba(10,45,35,0.06)] hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#059669] bg-[#ECFDF5] px-2.5 py-0.5 rounded-lg border border-emerald-200/70">
                      <Building2 className="w-3 h-3" />
                      بەشی {getDeptName(act.departmentId)}
                    </span>
                    <StatusBadge status={status} />
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-extrabold text-base text-[#0F2620]">{act.title}</h3>
                    <span className="shrink-0 text-xs font-bold text-slate-600 bg-[#F6FAF8] px-2.5 py-1 rounded-xl border border-[#E6F0EB] tabular-nums">
                      {formatDate(act.date)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#059669]" />
                      {act.location || 'دیارینەکراوە'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#059669]" />
                      {act.time || '—'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#059669]" />
                      {Array.isArray(act.attendees) ? act.attendees.length : (act.actualParticipants || 0)} ئامادەبوو
                    </span>
                  </div>
                  {act.outcomes && (
                    <p className="text-xs text-slate-600 mt-3 p-3 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB] line-clamp-3 leading-relaxed">
                      {act.outcomes}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#E6F0EB] flex items-center justify-between">
                  {attended ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      تۆ بەشداربوویت
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">
                      {Array.isArray(act.attendees) ? act.attendees.length : (act.actualParticipants || 0)} بەشداربوو
                    </span>
                  )}
                  <button
                    onClick={() => setSelectedActivity(act)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:underline cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    خوێندنەوەی ڕاپۆرت
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={!!selectedActivity}
        onClose={() => setSelectedActivity(null)}
        title={selectedActivity?.title || 'ڕاپۆرتی چالاکی'}
      >
        {selectedActivity && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold px-3 py-1 rounded-xl bg-[#ECFDF5] text-[#059669]">
                بەشی {getDeptName(selectedActivity.departmentId)}
              </span>
              <StatusBadge status={getActivityStatus(selectedActivity)} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#F6FAF8]">
                <span className="text-slate-500 block">ڕێکەوت</span>
                <strong>{formatDate(selectedActivity.date)}</strong>
              </div>
              <div className="p-3 rounded-2xl bg-[#F6FAF8]">
                <span className="text-slate-500 block">کاتژمێر</span>
                <strong>{selectedActivity.time || '—'}</strong>
              </div>
              <div className="p-3 rounded-2xl bg-[#F6FAF8]">
                <span className="text-slate-500 block">شوێن</span>
                <strong>{selectedActivity.location || '—'}</strong>
              </div>
              <div className="p-3 rounded-2xl bg-[#F6FAF8]">
                <span className="text-slate-500 block">ئامادەبووان</span>
                <strong>{Array.isArray(selectedActivity.attendees) ? selectedActivity.attendees.length : (selectedActivity.actualParticipants || 0)} کەس</strong>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-[#059669] mb-2">پوختە و دەرەنجامەکان</h4>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-[#F6FAF8] p-4 rounded-2xl border border-[#E6F0EB]">
                {selectedActivity.outcomes || 'هیچ ڕاپۆرتێکی نووسراو بۆ ئەم چالاکییە تۆمار نەکراوە.'}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// MEMBER SECTION 4: فیدباک و پێشنیار (MemberFeedbackModule)
// ============================================================================
export function MemberFeedbackModule({
  currentUser,
  myFeedbacks,
  onSubmitFeedback,
  onToast,
  EmptyState,
}: any) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(FEEDBACK_CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      onToast('تکایە ناونیشان و ناوەڕۆکی پێشنیار یان فیدباکەکەت بنووسە.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitFeedback({
        title: title.trim(),
        category,
        message: message.trim(),
        anonymous,
        userId: currentUser.id,
        senderName: anonymous ? 'ئەندامی نهێنی' : currentUser.fullName,
        senderEmail: anonymous ? '' : currentUser.membershipNumber || currentUser.email || '',
        status: 'نوێ',
        adminReply: '',
        repliedBy: '',
        repliedAt: '',
      });
      setTitle('');
      setMessage('');
      setAnonymous(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">فیدباک و پێشنیار</h2>
        <p className="text-sm text-slate-500">
          بۆچوون، پێشنیار و ڕەخنە بنیاتنەرەکانت ڕاستەوخۆ بۆ بەڕێوەبەری سیستەم بنێرە
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-3xl border border-[#E2ECE7] p-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)] space-y-4 h-fit"
        >
          <h3 className="text-base font-extrabold text-[#059669]">ناردنی فیدباک یان پێشنیاری نوێ</h3>

          <div>
            <label className="block text-xs font-bold mb-1.5">ناونیشان *</label>
            <input
              type="text"
              value={title}
              onChange={(e: any) => setTitle(e.target.value)}
              placeholder="بۆ نموونە: پێشنیار بۆ خولی هاوینە..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">جۆر</label>
            <select
              value={category}
              onChange={(e: any) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
            >
              {FEEDBACK_CATEGORIES.map((c: string) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">ناوەڕۆک *</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e: any) => setMessage(e.target.value)}
              placeholder="پێشنیار یان فیدباکەکەت بە ڕوونی بنووسە..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
              required
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e: any) => setAnonymous(e.target.checked)}
              className="w-4 h-4 accent-[#059669]"
            />
            ناردن بە نهێنی (بەبێ پیشاندانی ناوەکەم)
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] shadow-emerald-500/20 text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'دەنێردرێت...' : 'ناردنی فیدباک'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-base font-extrabold text-[#0F2620]">
            فیدباک و پێشنیارە نێردراوەکانم ({myFeedbacks.length})
          </h3>
          {myFeedbacks.length === 0 ? (
            <EmptyState
              title="هیچ فیدباکێکت نەناردووە"
              subtitle="هەر فیدباکێک بنێریت لێرەدا دۆخەکەی و وەڵامەکەی دەبینیت."
            />
          ) : (
            <div className="space-y-3">
              {myFeedbacks.map((fb: any) => (
                <div
                  key={fb.id}
                  className="bg-white rounded-3xl border border-[#E2ECE7] p-5 shadow-xs space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-[#98762E] bg-amber-50 px-2.5 py-0.5 rounded-lg">
                        {fb.category}
                      </span>
                      <h4 className="font-extrabold text-[#0F2620] mt-1">{fb.title}</h4>
                    </div>
                    <FeedbackStatusBadge status={fb.status} />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {fb.message}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {fb.createdAt ? new Date(fb.createdAt).toLocaleString('ku') : ''}
                  </p>
                  {fb.adminReply && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 text-xs text-emerald-950 space-y-1">
                      <p className="font-extrabold text-[#059669]">وەڵامی کارگێڕی:</p>
                      <p className="leading-relaxed whitespace-pre-line">{fb.adminReply}</p>
                    </div>
                  )}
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
// ADMIN SECTION: فیدباک (AdminFeedbackModule)
// ============================================================================
export function AdminFeedbackModule({
  feedbacks,
  perms,
  currentUser,
  onUpdateFeedback,
  onDeleteFeedback,
  Modal,
  ConfirmDialog,
  EmptyState,
}: any) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('هەمووان');
  const [replyTarget, setReplyTarget] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('وەڵامدراوەتەوە');
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const filtered = useMemo(() => {
    return [...feedbacks]
      .filter((fb: any) => {
        const matchS = statusFilter === 'هەمووان' || fb.status === statusFilter;
        const q = search.trim().toLowerCase();
        const matchQ =
          !q ||
          (fb.title || '').toLowerCase().includes(q) ||
          (fb.message || '').toLowerCase().includes(q) ||
          (fb.senderName || '').toLowerCase().includes(q);
        return matchS && matchQ;
      })
      .sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [feedbacks, search, statusFilter]);

  const counts = useMemo(
    () => ({
      total: feedbacks.length,
      newCount: feedbacks.filter((f: any) => f.status === 'نوێ' || !f.status).length,
      reviewing: feedbacks.filter((f: any) => f.status === 'لە ژێر پێداچوونەوە').length,
      replied: feedbacks.filter((f: any) => f.status === 'وەڵامدراوەتەوە').length,
    }),
    [feedbacks]
  );

  const openReply = (fb: any) => {
    setReplyTarget(fb);
    setReplyText(fb.adminReply || '');
    setReplyStatus(fb.status === 'نوێ' ? 'وەڵامدراوەتەوە' : fb.status || 'وەڵامدراوەتەوە');
  };

  const handleSaveReply = async (e: any) => {
    e.preventDefault();
    if (!replyTarget) return;
    await onUpdateFeedback(
      {
        ...replyTarget,
        status: replyStatus,
        adminReply: replyText.trim(),
        repliedBy: currentUser?.fullName || 'کارگێڕی',
        repliedAt: new Date().toISOString(),
      },
      replyTarget.id
    );
    setReplyTarget(null);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">فیدباک و پێشنیاری ئەندامان</h2>
        <p className="text-sm text-slate-500">
          پێداچوونەوە، بەدواداچوون و وەڵامدانەوەی فیدباکی ئەندامانی ڕێکخراو (ناوی وەڵامدەرەوە لای ئەندام نیشان نادرێت)
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#E2ECE7] p-4">
          <span className="text-xs text-slate-500 block">کۆی گشتی</span>
          <strong className="text-2xl font-extrabold text-[#0F2620]">{counts.total}</strong>
        </div>
        <div className="bg-amber-50/70 rounded-2xl border border-amber-200/80 p-4">
          <span className="text-xs text-amber-800 block">نوێ (نەخوێنراو)</span>
          <strong className="text-2xl font-extrabold text-amber-900">{counts.newCount}</strong>
        </div>
        <div className="bg-sky-50/70 rounded-2xl border border-sky-200/80 p-4">
          <span className="text-xs text-sky-800 block">لە ژێر پێداچوونەوە</span>
          <strong className="text-2xl font-extrabold text-sky-900">{counts.reviewing}</strong>
        </div>
        <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200/80 p-4">
          <span className="text-xs text-emerald-800 block">وەڵامدراوەتەوە</span>
          <strong className="text-2xl font-extrabold text-emerald-900">{counts.replied}</strong>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2ECE7] p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            placeholder="گەڕان بەپێی ناونیشان، ناوەڕۆک یان ناوی ئەندام..."
            className="w-full pr-10 pl-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e: any) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#D9E7E0] text-sm"
        >
          <option value="هەمووان">هەموو دۆخەکان</option>
          {FEEDBACK_STATUSES.map((s: string) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="هیچ فیدباکێک نەدۆزرایەوە"
          subtitle="هەر کاتێک ئەندامان پێشنیار یان فیدباک بنێرن، لێرەدا دەردەکەوێت."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((fb: any) => (
            <div
              key={fb.id}
              className={`bg-white rounded-3xl border p-5 shadow-xs space-y-3 ${
                fb.status === 'نوێ' ? 'border-amber-300/80' : 'border-[#E2ECE7]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-[#98762E] bg-amber-50 px-2.5 py-0.5 rounded-lg">
                      {fb.category}
                    </span>
                    <FeedbackStatusBadge status={fb.status} />
                  </div>
                  <h4 className="font-extrabold text-base text-[#0F2620] mt-1.5">{fb.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    نێردەر: <strong>{fb.senderName || 'ئەندام'}</strong>
                    {fb.senderEmail ? ` (${fb.senderEmail})` : ''} •{' '}
                    {fb.createdAt ? new Date(fb.createdAt).toLocaleString('ku') : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {perms.canEdit && (
                    <button
                      onClick={() => openReply(fb)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-xs font-bold cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {fb.adminReply ? 'دەستکاری وەڵام' : 'وەڵامدانەوە'}
                    </button>
                  )}
                  {perms.canDelete && (
                    <button
                      onClick={() => setDeleteTarget(fb)}
                      className="p-2 rounded-xl hover:bg-rose-50 text-rose-600 cursor-pointer"
                      title="سڕینەوە"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-sm text-slate-700 bg-[#F6FAF8] p-4 rounded-2xl border border-[#E6F0EB] leading-relaxed whitespace-pre-line">
                {fb.message}
              </p>

              {fb.adminReply && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/75 border border-emerald-200/80 text-xs text-emerald-950">
                  <strong className="text-[#059669]">وەڵامی تۆمارکراو:</strong> {fb.adminReply}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!replyTarget}
        onClose={() => setReplyTarget(null)}
        title={`وەڵامدانەوەی فیدباک: ${replyTarget?.title || ''}`}
      >
        {replyTarget && (
          <form onSubmit={handleSaveReply} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB] text-xs text-slate-700 leading-relaxed">
              <strong>پەیامی ئەندام ({replyTarget.senderName}):</strong>
              <p className="mt-1 whitespace-pre-line">{replyTarget.message}</p>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">دۆخی فیدباک</label>
              <select
                value={replyStatus}
                onChange={(e: any) => setReplyStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
              >
                {FEEDBACK_STATUSES.map((s: string) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">
                وەڵام (بەبێ دەرکەوتنی ناوی تۆ لای ئەندام پیشان دەدرێت)
              </label>
              <textarea
                rows={4}
                value={replyText}
                onChange={(e: any) => setReplyText(e.target.value)}
                placeholder="وەڵامی فەرمی یان ڕوونکردنەوەکەت لێرە بنووسە..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E7E0] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#D9E7E0] text-sm cursor-pointer"
              >
                پاشگەزبوونەوە
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] text-white text-sm font-bold cursor-pointer"
              >
                پاشەکەوتکردن و ناردنی وەڵام
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="سڕینەوەی فیدباک"
        message={`ئایا دڵنیایت لە سڕینەوەی فیدباکی "${deleteTarget?.title}"؟`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await onDeleteFeedback(deleteTarget.id, deleteTarget.title);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

// ============================================================================
// PWA INSTALL GUIDE MODAL
// ============================================================================
export function PwaInstallModal({
  isOpen,
  onClose,
  canDirectInstall,
  onDirectInstall,
}: {
  isOpen: boolean;
  onClose: () => void;
  canDirectInstall: boolean;
  onDirectInstall: () => void;
}) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4 no-print animate-fade-in">
      <div className="bg-white rounded-3xl border border-[#D9E7E0] shadow-2xl max-w-lg w-full overflow-hidden animate-modal-pop">
        <div className="px-6 py-4 border-b border-[#E6F0EB] bg-gradient-to-l from-[#07241D] via-[#047857] to-[#10B981] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-[#A7F3D0]" />
            <h3 className="text-base font-extrabold">دابەزاندنی سیستەم وەک ئەپ / بەرنامە</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/15 text-white cursor-pointer"
            aria-label="داخستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {canDirectInstall && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
              <p className="text-xs font-bold text-emerald-950">
                ئامێرەکەت پشتگیری دابەزاندنی ڕاستەوخۆ دەکات!
              </p>
              <button
                onClick={onDirectInstall}
                className="shrink-0 px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold cursor-pointer"
              >
                ئێستا دایبەزێنە
              </button>
            </div>
          )}

          <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
            <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
              <p className="font-extrabold text-[#059669] flex items-center gap-2 mb-1.5">
                <Monitor className="w-4 h-4" />
                لەسەر کۆمپیوتەر (Windows / Mac — Chrome یان Edge)
              </p>
              <p>
                لە بەشی سەرەوەی براوزەر لە ناو شریتی ناونیشان، کرتە لە ئایکۆنی <strong>Install / دابەزاندن</strong> بکە و پاشان <strong>Install</strong> هەڵبژێرە تا وەک بەرنامەی سەربەخۆ لەسەر Desktop دابنرێت.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
              <p className="font-extrabold text-[#059669] flex items-center gap-2 mb-1.5">
                <Smartphone className="w-4 h-4" />
                لەسەر مۆبایلی Android (Chrome)
              </p>
              <p>
                کرتە لە مێنووی سێ خاڵەکەی سەرەوە بکە، پاشان <strong>Install app</strong> یان <strong>Add to Home screen</strong> هەڵبژێرە.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
              <p className="font-extrabold text-[#059669] flex items-center gap-2 mb-1.5">
                <Share2 className="w-4 h-4" />
                لەسەر ئایفۆن و ئایپاد (iOS Safari)
              </p>
              <p>
                لە براوزەری Safari کرتە لە دوگمەی <strong>Share (هاوبەشکردن)</strong> بکە، پاشان بڕۆ خوارەوە و <strong>Add to Home Screen</strong> هەڵبژێرە.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-[#059669] text-white text-xs font-bold cursor-pointer"
            >
              تێگەیشتم
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
