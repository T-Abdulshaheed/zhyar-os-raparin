import { useState, useMemo } from 'react';
import {
  Download,
  Printer,
  ChevronRight,
  ChevronLeft,
  Calendar,
  Award,
  Building2,
  Users,
  CalendarDays,
  MessageSquare,
  Archive,
  BarChart3,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  getActivityStatus,
  getMemberParticipationMap,
  getMostActiveMember,
  matchesMonthYear,
} from '../utils/activityHelpers';
import { exportTableToExcel } from '../utils/importMembers';

const CHART_COLORS = ['#059669', '#10B981', '#14B8A6', '#0EA5E9', '#F59E0B', '#047857'];
const MEMBER_STATUSES = ['چالاک', 'ناچالاک', 'هەڵپەسێردراو'];

const KURDISH_MONTHS = [
  { num: '01', label: 'کانوونی دووەم' },
  { num: '02', label: 'شوبات' },
  { num: '03', label: 'ئازار' },
  { num: '04', label: 'نیسان' },
  { num: '05', label: 'ئایار' },
  { num: '06', label: 'حوزەیران' },
  { num: '07', label: 'تەمموز' },
  { num: '08', label: 'ئاب' },
  { num: '09', label: 'ئەیلوول' },
  { num: '10', label: 'تشرینی یەکەم' },
  { num: '11', label: 'تشرینی دووەم' },
  { num: '12', label: 'کانوونی یەکەم' },
];

function formatDate(d?: string) {
  return d ? String(d).slice(0, 10) : '—';
}

export function ReportsModule({
  members,
  departments,
  activities,
  documents,
  feedbacks,
  orgSettings,
  onToast,
  OrgLogo,
  StatusBadge,
}: any) {
  const [reportType, setReportType] = useState<string>('overview');
  const [selectedYear, setSelectedYear] = useState<string>(String(new Date().getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  const getDeptName = (id?: string) => {
    if (!id) return 'گشتی / دیارینەکراو';
    return departments.find((d: any) => d.id === id)?.name || 'گشتی / دیارینەکراو';
  };

  // Dynamic list of available years
  const availableYears = useMemo(() => {
    const set = new Set<string>([
      String(new Date().getFullYear()),
      String(new Date().getFullYear() - 1),
      String(new Date().getFullYear() + 1),
    ]);
    activities.forEach((a: any) => {
      if (a.date && String(a.date).length >= 4) set.add(String(a.date).slice(0, 4));
    });
    documents.forEach((d: any) => {
      if (d.docDate && String(d.docDate).length >= 4) set.add(String(d.docDate).slice(0, 4));
    });
    feedbacks.forEach((f: any) => {
      if (f.createdAt && String(f.createdAt).length >= 4) set.add(String(f.createdAt).slice(0, 4));
    });
    return Array.from(set).sort((a: string, b: string) => b.localeCompare(a));
  }, [activities, documents, feedbacks]);

  // Month navigation helpers
  const stepMonth = (delta: number) => {
    if (selectedMonth === 'all') {
      const nowM = new Date().getMonth() + 1;
      setSelectedMonth(String(nowM).padStart(2, '0'));
      if (selectedYear === 'all') setSelectedYear(String(new Date().getFullYear()));
      return;
    }
    const y = selectedYear === 'all' ? new Date().getFullYear() : parseInt(selectedYear, 10);
    const m = parseInt(selectedMonth, 10);
    const nextDate = new Date(y, m - 1 + delta, 1);
    setSelectedYear(String(nextDate.getFullYear()));
    setSelectedMonth(String(nextDate.getMonth() + 1).padStart(2, '0'));
  };

  const periodLabel = useMemo(() => {
    if (selectedYear === 'all' && selectedMonth === 'all') return 'هەموو ساڵ و مانگەکان';
    const monthObj = KURDISH_MONTHS.find((m: any) => m.num === selectedMonth);
    if (selectedMonth !== 'all' && selectedYear !== 'all') {
      return `مانگی ${monthObj?.label || selectedMonth} ${selectedYear}`;
    }
    if (selectedMonth !== 'all') {
      return `مانگی ${monthObj?.label || selectedMonth} (هەموو ساڵەکان)`;
    }
    return `ساڵی ${selectedYear} (هەموو مانگەکان)`;
  }, [selectedYear, selectedMonth]);

  // Filtered datasets for the selected Month & Year
  const filteredActivities = useMemo(
    () =>
      activities
        .filter((a: any) => matchesMonthYear(a.date || a.createdAt, selectedYear, selectedMonth))
        .sort((a: any, b: any) => (b.date || '').localeCompare(a.date || '')),
    [activities, selectedYear, selectedMonth]
  );

  const filteredDocuments = useMemo(
    () =>
      documents
        .filter((d: any) => matchesMonthYear(d.docDate || d.createdAt, selectedYear, selectedMonth))
        .sort((a: any, b: any) => (b.docDate || b.createdAt || '').localeCompare(a.docDate || a.createdAt || '')),
    [documents, selectedYear, selectedMonth]
  );

  const filteredFeedbacks = useMemo(
    () =>
      feedbacks
        .filter((f: any) => matchesMonthYear(f.createdAt, selectedYear, selectedMonth))
        .sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    [feedbacks, selectedYear, selectedMonth]
  );

  // Activity breakdown counters
  const activityStats = useMemo(() => {
    let conducted = 0;
    let notConducted = 0;
    let upcoming = 0;
    let totalAttendees = 0;
    filteredActivities.forEach((a: any) => {
      const st = getActivityStatus(a);
      if (st === 'ئەنجامدراوە') {
        conducted += 1;
        totalAttendees += Array.isArray(a.attendees) ? a.attendees.length : Number(a.actualParticipants || 0);
      } else if (st === 'ئەنجامنەدراوە') {
        notConducted += 1;
      } else {
        upcoming += 1;
      }
    });
    return { total: filteredActivities.length, conducted, notConducted, upcoming, totalAttendees };
  }, [filteredActivities]);

  // Participation counts for the selected period
  const participationMap = useMemo(
    () => getMemberParticipationMap(filteredActivities),
    [filteredActivities]
  );

  // Ranked Active Members Leaderboard
  const rankedMembers = useMemo(() => {
    return members
      .map((m: any) => ({
        member: m,
        count: participationMap[m.id] || 0,
        deptName: getDeptName(m.departmentId),
      }))
      .filter((item: any) => item.count > 0)
      .sort((a: any, b: any) => b.count - a.count);
  }, [members, participationMap, departments]);

  // Department analytics table (including conducted activities & most active member per department!)
  const departmentSummary = useMemo(() => {
    return departments.map((dept: any) => {
      const deptMembers = members.filter((m: any) => m.departmentId === dept.id);
      const deptActs = filteredActivities.filter((a: any) => a.departmentId === dept.id);
      const conducted = deptActs.filter((a: any) => getActivityStatus(a) === 'ئەنجامدراوە').length;
      const notConducted = deptActs.filter((a: any) => getActivityStatus(a) === 'ئەنجامنەدراوە').length;
      const upcoming = deptActs.filter((a: any) => getActivityStatus(a) === 'داهاتوو').length;
      const attendeesTotal = deptActs
        .filter((a: any) => getActivityStatus(a) === 'ئەنجامدراوە')
        .reduce((acc: number, a: any) => acc + (Array.isArray(a.attendees) ? a.attendees.length : Number(a.actualParticipants || 0)), 0);
      const topMember = getMostActiveMember(deptMembers, participationMap);
      return {
        dept,
        memberCount: deptMembers.length,
        totalActivities: deptActs.length,
        conducted,
        notConducted,
        upcoming,
        attendeesTotal,
        topMember,
      };
    });
  }, [departments, members, filteredActivities, participationMap]);

  const deptActivityChartData = useMemo(() => {
    const rows = departmentSummary.map((d: any) => ({
      بەش: d.dept.name?.length > 14 ? d.dept.name.slice(0, 14) + '...' : d.dept.name,
      ئەنجامدراو: d.conducted,
      ئەنجامنەدراو: d.notConducted,
    }));
    const generalConducted = filteredActivities.filter(
      (a: any) => !a.departmentId && getActivityStatus(a) === 'ئەنجامدراوە'
    ).length;
    if (generalConducted > 0) {
      rows.push({ بەش: 'گشتی', ئەنجامدراو: generalConducted, ئەنجامنەدراو: 0 });
    }
    return rows;
  }, [departmentSummary, filteredActivities]);

  const memberStatusPie = useMemo(
    () =>
      MEMBER_STATUSES.map((s: string) => ({
        name: s,
        value: members.filter((m: any) => m.status === s).length,
      })),
    [members]
  );

  const activityParticipantsBar = useMemo(
    () =>
      filteredActivities.slice(0, 10).map((a: any) => ({
        چالاکی: a.title?.length > 14 ? a.title.slice(0, 14) + '...' : a.title || 'چالاکی',
        ئامادەبوو: Array.isArray(a.attendees) ? a.attendees.length : Number(a.actualParticipants || 0),
      })),
    [filteredActivities]
  );

  const reportOptions = [
    { id: 'overview', label: 'ڕاپۆرتی گشتی', icon: BarChart3 },
    { id: 'top_members', label: 'چالاکترین ئەندام', icon: Award },
    { id: 'departments', label: 'ڕاپۆرتی بەشەکان', icon: Building2 },
    { id: 'activities', label: 'ڕاپۆرتی چالاکییەکان', icon: CalendarDays },
    { id: 'members', label: 'ڕاپۆرتی ئەندامان', icon: Users },
    { id: 'feedbacks', label: 'ڕاپۆرتی فیدباکەکان', icon: MessageSquare },
    { id: 'archive', label: 'ڕاپۆرتی ئەرشیف', icon: Archive },
  ];

  const handleExportCurrent = () => {
    const suffix = `${selectedYear === 'all' ? 'هەموو' : selectedYear}-${selectedMonth === 'all' ? 'ساڵانە' : selectedMonth}`;
    if (reportType === 'members') {
      exportTableToExcel(
        `ڕاپۆرتی-ئەندامان-${suffix}`,
        'ئەندامان',
        ['#', 'ناوی سیانی', 'ئەندامی بەش', 'ئەرک لە ژیار', 'ژ.مۆبایل', 'بڕوانامە', 'پسپۆڕی', 'پیشە و شوێنی کارکردن', 'ساڵی پەیوەندی', 'بەشداربوون', 'دۆخ'],
        members.map((m: any, idx: number) => [
          idx + 1,
          m.fullName || '—',
          getDeptName(m.departmentId),
          m.zhyarRole || '—',
          m.phone || '—',
          m.certificate || '—',
          m.specialty || '—',
          m.occupationWorkplace || '—',
          m.joiningYear || (m.joiningDate ? String(m.joiningDate).slice(0, 4) : '—'),
          participationMap[m.id] || 0,
          m.status || 'چالاک',
        ])
      );
    } else if (reportType === 'top_members') {
      exportTableToExcel(
        `چالاکترین-ئەندامان-${suffix}`,
        'چالاکترین ئەندام',
        ['پلە', 'ناوی سیانی', 'ئەندامی بەش', 'ئەرک لە ژیار', 'ژمارەی بەشداربوون'],
        rankedMembers.map((r: any, i: number) => [
          i + 1,
          r.member.fullName,
          r.deptName,
          r.member.zhyarRole || '—',
          r.count,
        ])
      );
    } else if (reportType === 'departments') {
      exportTableToExcel(
        `ڕاپۆرتی-بەشەکان-${suffix}`,
        'بەشەکان',
        ['بەش', 'بەرپرسی بەش', 'ژمارەی ئەندامان', 'چالاکی ئەنجامدراو', 'چالاکی ئەنجامنەدراو', 'داهاتوو', 'کۆی ئامادەبووان', 'چالاکترین ئەندام'],
        departmentSummary.map((d: any) => [
          d.dept.name,
          d.dept.manager || '—',
          d.memberCount,
          d.conducted,
          d.notConducted,
          d.upcoming,
          d.attendeesTotal,
          d.topMember ? `${d.topMember.member.fullName} (${d.topMember.count})` : '—',
        ])
      );
    } else if (reportType === 'activities') {
      exportTableToExcel(
        `ڕاپۆرتی-چالاکییەکان-${suffix}`,
        'چالاکییەکان',
        ['ناونیشان', 'بەش', 'ڕێکەوت', 'کاتژمێر', 'شوێن', 'دۆخ', 'ژمارەی ئامادەبووان', 'دەرەنجام'],
        filteredActivities.map((a: any) => [
          a.title,
          getDeptName(a.departmentId),
          a.date || '—',
          a.time || '—',
          a.location || '—',
          getActivityStatus(a),
          Array.isArray(a.attendees) ? a.attendees.length : Number(a.actualParticipants || 0),
          a.outcomes || '',
        ])
      );
    } else if (reportType === 'feedbacks') {
      exportTableToExcel(
        `ڕاپۆرتی-فیدباکەکان-${suffix}`,
        'فیدباکەکان',
        ['ناونیشان', 'جۆر', 'نێردەر', 'دۆخ', 'ڕێکەوت', 'وەڵام'],
        filteredFeedbacks.map((f: any) => [
          f.title,
          f.category,
          f.senderName || '—',
          f.status || 'نوێ',
          formatDate(f.createdAt),
          f.adminReply || '',
        ])
      );
    } else if (reportType === 'archive') {
      exportTableToExcel(
        `ڕاپۆرتی-ئەرشیف-${suffix}`,
        'ئەرشیف',
        ['ناونیشان', 'ژمارەی نووسراو', 'پۆلێن', 'ڕێکەوت', 'نهێنیبوون', 'وەشان'],
        filteredDocuments.map((d: any) => [
          d.title,
          d.docNumber || '—',
          d.category || '—',
          d.docDate || '—',
          d.confidentiality || 'ئاسایی',
          `v${d.version || 1}`,
        ])
      );
    } else {
      exportTableToExcel(
        `ڕاپۆرتی-گشتی-${suffix}`,
        'ڕاپۆرتی گشتی',
        ['پێوەر', 'کۆی گشتی'],
        [
          ['ماوەی ڕاپۆرت', periodLabel],
          ['کۆی ئەندامان', members.length],
          ['ژمارەی بەشەکان', departments.length],
          ['چالاکییە ئەنجامدراوەکان', activityStats.conducted],
          ['چالاکییە ئەنجامنەدراوەکان', activityStats.notConducted],
          ['کۆی ئامادەبووانی چالاکییەکان', activityStats.totalAttendees],
          ['بەڵگەنامە ئەرشیفکراوەکان', filteredDocuments.length],
          ['فیدباکە هاتووەکان', filteredFeedbacks.length],
          ['چالاکترین ئەندام', rankedMembers[0] ? `${rankedMembers[0].member.fullName} (${rankedMembers[0].count} بەشداربوون)` : '—'],
        ]
      );
    }
    onToast('ڕاپۆرتەکە بە فایلی Excel (.xlsx) دابەزێنرا.', 'success');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header & Export Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2620]">
            ڕاپۆرت و شیکارییەکان
          </h2>
          <p className="text-sm text-slate-500">
            شیکاری وردی بەشەکان، چالاکییەکان و چالاکترین ئەندام بەپێی مانگ و ساڵ
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportCurrent}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D9E7E0] bg-white hover:bg-[#ECFDF5] text-sm font-bold text-[#0F2620] cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#059669]" />
            هەناردەکردن بۆ Excel
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] text-white text-sm font-bold shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            چاپکردن / PDF
          </button>
        </div>
      </div>

      {/* Month & Year Filter Bar */}
      <div className="bg-white rounded-3xl border border-[#E2ECE7] p-4 shadow-[0_2px_12px_-6px_rgba(10,45,35,0.06)] flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#047857]">
          <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <span className="block">دیاریکردنی کاتی ڕاپۆرت</span>
            <span className="text-[11px] font-medium text-slate-500">{periodLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            className="p-2 rounded-xl border border-[#D9E7E0] bg-[#F6FAF8] hover:bg-[#ECFDF5] text-[#0F2620] cursor-pointer"
            title="مانگی پێشوو"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <select
            value={selectedMonth}
            onChange={(e: any) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#D9E7E0] bg-white text-xs font-bold text-[#0F2620]"
          >
            <option value="all">هەموو مانگەکان</option>
            {KURDISH_MONTHS.map((m: { num: string; label: string }) => (
              <option key={m.num} value={m.num}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e: any) => setSelectedYear(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#D9E7E0] bg-white text-xs font-bold text-[#0F2620]"
          >
            <option value="all">هەموو ساڵەکان</option>
            {availableYears.map((y: string) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => stepMonth(1)}
            className="p-2 rounded-xl border border-[#D9E7E0] bg-[#F6FAF8] hover:bg-[#ECFDF5] text-[#0F2620] cursor-pointer"
            title="مانگی دواتر"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {(selectedMonth !== 'all' || selectedYear !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedMonth('all');
                setSelectedYear('all');
              }}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
            >
              هەموو کاتەکان
            </button>
          )}
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2 no-print">
        {reportOptions.map((opt: any) => {
          const Icon = opt.icon;
          const active = reportType === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => setReportType(opt.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-l from-[#059669] to-[#10B981] text-white shadow-sm'
                  : 'bg-white border border-[#D9E7E0] text-slate-600 hover:bg-[#F0FAF6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Printable Official Report Sheet */}
      <div className="bg-white rounded-3xl border border-[#E2ECE7] p-6 space-y-6 shadow-[0_2px_14px_-6px_rgba(10,45,35,0.06)]">
        {/* Official Report Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6F0EB]">
          <div className="flex items-center gap-3">
            <OrgLogo logoUrl={orgSettings.logoUrl} size="md" showLabel={false} />
            <div>
              <h3 className="text-lg font-extrabold text-[#059669]">
                {orgSettings.orgName || 'ڕێکخراوی ژیار'} — {orgSettings.branchName || 'لقی ڕاپەڕین'}
              </h3>
              <p className="text-xs font-bold text-[#0F2620] mt-0.5">
                {reportOptions.find((r: any) => r.id === reportType)?.label} •{' '}
                <span className="text-[#059669]">{periodLabel}</span>
              </p>
            </div>
          </div>
          <div className="text-left text-xs text-slate-500">
            <div>ڕێکەوتی دەرچوون: <strong>{new Date().toISOString().split('T')[0]}</strong></div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* TAB 1: ڕاپۆرتی گشتی (OVERVIEW) */}
        {/* ============================================================ */}
        {reportType === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
              <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                <span className="text-[11px] text-slate-500 block">کۆی ئەندامان</span>
                <strong className="text-xl font-extrabold text-[#059669]">{members.length}</strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                <span className="text-[11px] text-slate-500 block">بەشەکان</span>
                <strong className="text-xl font-extrabold text-[#059669]">{departments.length}</strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                <span className="text-[11px] text-emerald-800 block">چالاکی ئەنجامدراو</span>
                <strong className="text-xl font-extrabold text-emerald-700">{activityStats.conducted}</strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200/80">
                <span className="text-[11px] text-rose-700 block">ئەنجامنەدراو</span>
                <strong className="text-xl font-extrabold text-rose-700">{activityStats.notConducted}</strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                <span className="text-[11px] text-slate-500 block">کۆی ئامادەبووان</span>
                <strong className="text-xl font-extrabold text-[#0F2620]">{activityStats.totalAttendees}</strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                <span className="text-[11px] text-slate-500 block">بەڵگەنامە / فیدباک</span>
                <strong className="text-xl font-extrabold text-[#0F2620]">
                  {filteredDocuments.length} / {filteredFeedbacks.length}
                </strong>
              </div>
            </div>

            {rankedMembers.length > 0 && (
              <div className="p-4 rounded-2xl bg-gradient-to-l from-amber-50/90 to-emerald-50/70 border border-amber-200/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-amber-800">چالاکترین ئەندامی {periodLabel}</p>
                    <p className="text-base font-extrabold text-[#0F2620]">
                      {rankedMembers[0].member.fullName}{' '}
                      <span className="text-xs font-semibold text-[#059669]">
                        ({rankedMembers[0].deptName})
                      </span>
                    </p>
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-[#059669] text-white text-xs font-extrabold">
                  {rankedMembers[0].count} بەشداربوون لە چالاکییەکان
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-extrabold text-[#0F2620] mb-3">
                  چالاکییەکانی هەر بەشێک ({periodLabel})
                </h4>
                {deptActivityChartData.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-12">هیچ داتایەک نییە.</p>
                ) : (
                  <div className="h-60" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={deptActivityChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2ECE7" />
                        <XAxis dataKey="بەش" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="ئەنجامدراو" fill="#059669" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="ئەنجامنەدراو" fill="#E11D48" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-sm font-extrabold text-[#0F2620] mb-3">دابەشبوونی دۆخی ئەندامان</h4>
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
            </div>

            {/* Department Summary Table inside Overview */}
            <div>
              <h4 className="text-sm font-extrabold text-[#0F2620] mb-3">
                پوختەی بەشەکان و چالاکترین ئەندامی هەر بەشێک
              </h4>
              <div className="overflow-x-auto rounded-2xl border border-[#E2ECE7]">
                <table className="w-full text-right text-xs">
                  <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600">
                    <tr>
                      <th className="py-3 px-3 font-bold">بەش</th>
                      <th className="py-3 px-3 font-bold">ئەندامان</th>
                      <th className="py-3 px-3 font-bold">چالاکی ئەنجامدراو</th>
                      <th className="py-3 px-3 font-bold">ئەنجامنەدراو</th>
                      <th className="py-3 px-3 font-bold">کۆی ئامادەبووان</th>
                      <th className="py-3 px-3 font-bold">چالاکترین ئەندام</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6F0EB]">
                    {departmentSummary.map((row: any) => (
                      <tr key={row.dept.id} className="hover:bg-[#F6FAF8]">
                        <td className="py-2.5 px-3 font-bold text-[#0F2620]">{row.dept.name}</td>
                        <td className="py-2.5 px-3 font-bold">{row.memberCount}</td>
                        <td className="py-2.5 px-3 font-bold text-emerald-700">{row.conducted}</td>
                        <td className="py-2.5 px-3 font-bold text-rose-600">{row.notConducted}</td>
                        <td className="py-2.5 px-3">{row.attendeesTotal}</td>
                        <td className="py-2.5 px-3">
                          {row.topMember ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                              <Award className="w-3 h-3" />
                              {row.topMember.member.fullName} ({row.topMember.count})
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: چالاکترین ئەندام (MOST ACTIVE MEMBER) */}
        {/* ============================================================ */}
        {reportType === 'top_members' && (
          <div className="space-y-6">
            {rankedMembers.length === 0 ? (
              <div className="text-center py-12 text-sm text-slate-400">
                هیچ تۆمارێکی بەشداربوونی ئەندامان لە {periodLabel}دا نەدۆزرایەوە. (تۆماری ئامادەبوون لە بەشی چالاکی و بۆنەکان زیاد بکە)
              </div>
            ) : (
              <>
                {/* Top 3 Podium Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {rankedMembers.slice(0, 3).map((item: any, idx: number) => {
                    const medal =
                      idx === 0
                        ? { label: 'پلەی یەکەم 🥇', card: 'bg-gradient-to-br from-amber-50 via-white to-emerald-50 border-amber-300', badge: 'bg-amber-500 text-white' }
                        : idx === 1
                        ? { label: 'پلەی دووەم 🥈', card: 'bg-gradient-to-br from-slate-50 to-white border-slate-300', badge: 'bg-slate-600 text-white' }
                        : { label: 'پلەی سێیەم 🥉', card: 'bg-gradient-to-br from-orange-50/70 to-white border-orange-200', badge: 'bg-orange-600 text-white' };

                    return (
                      <div key={item.member.id} className={`rounded-3xl border-2 p-5 shadow-xs ${medal.card}`}>
                        <div className="flex items-center justify-between mb-3">
                          <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${medal.badge}`}>
                            {medal.label}
                          </span>
                          <span className="text-xs font-extrabold text-[#059669]">
                            {item.count} چالاکی
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          {item.member.photoUrl ? (
                            <img
                              src={item.member.photoUrl}
                              alt={item.member.fullName}
                              className="w-12 h-12 rounded-2xl object-cover border border-[#D9E7E0]"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#059669] to-[#10B981] text-white font-extrabold text-lg flex items-center justify-center">
                              {(item.member.fullName || 'ئ')[0]}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-extrabold text-[#0F2620] truncate">{item.member.fullName}</p>
                            <p className="text-xs text-slate-500 truncate">{item.deptName}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Most Active Member Per Department */}
                <div>
                  <h4 className="text-sm font-extrabold text-[#0F2620] mb-3 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#059669]" />
                    چالاکترین ئەندام لەسەر ئاستی هەر بەشێک
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {departmentSummary.map((row: any) => (
                      <div
                        key={row.dept.id}
                        className="p-4 rounded-2xl bg-[#F6FAF8] border border-[#E2ECE7] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#059669]">{row.dept.name}</p>
                          <p className="text-sm font-extrabold text-[#0F2620] mt-0.5 truncate">
                            {row.topMember ? row.topMember.member.fullName : 'تۆمار نەکراوە'}
                          </p>
                        </div>
                        {row.topMember && (
                          <span className="shrink-0 px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 text-xs font-extrabold">
                            {row.topMember.count} بەشداری
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Full Ranked Leaderboard */}
                <div>
                  <h4 className="text-sm font-extrabold text-[#0F2620] mb-3">
                    ڕیزبەندی تەواوی ئەندامە چالاکەکان ({rankedMembers.length})
                  </h4>
                  <div className="overflow-x-auto rounded-2xl border border-[#E2ECE7]">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600">
                        <tr>
                          <th className="py-3 px-3 font-bold w-12">پلە</th>
                          <th className="py-3 px-3 font-bold">ناوی سیانی</th>
                          <th className="py-3 px-3 font-bold">ئەندامی بەش</th>
                          <th className="py-3 px-3 font-bold">ئەرک لە ژیار</th>
                          <th className="py-3 px-3 font-bold">ژمارەی بەشداربوون</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6F0EB]">
                        {rankedMembers.map((r: any, i: number) => (
                          <tr key={r.member.id} className="hover:bg-[#F6FAF8]">
                            <td className="py-2.5 px-3 font-extrabold text-[#059669]">#{i + 1}</td>
                            <td className="py-2.5 px-3 font-bold text-[#0F2620]">{r.member.fullName}</td>
                            <td className="py-2.5 px-3">{r.deptName}</td>
                            <td className="py-2.5 px-3">{r.member.zhyarRole || '—'}</td>
                            <td className="py-2.5 px-3">
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">
                                {r.count} چالاکی
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: ڕاپۆرتی بەشەکان (DEPARTMENTS REPORT) */}
        {/* ============================================================ */}
        {reportType === 'departments' && (
          <div className="space-y-6">
            {deptActivityChartData.length > 0 && (
              <div className="h-64" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptActivityChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2ECE7" />
                    <XAxis dataKey="بەش" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="ئەنجامدراو" fill="#059669" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="ئەنجامنەدراو" fill="#E11D48" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-[#E2ECE7]">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600">
                  <tr>
                    <th className="py-3 px-3 font-bold">ناوی بەش</th>
                    <th className="py-3 px-3 font-bold">بەرپرسی بەش</th>
                    <th className="py-3 px-3 font-bold">ئەندامان</th>
                    <th className="py-3 px-3 font-bold">کۆی چالاکی</th>
                    <th className="py-3 px-3 font-bold">ئەنجامدراو</th>
                    <th className="py-3 px-3 font-bold">ئەنجامنەدراو</th>
                    <th className="py-3 px-3 font-bold">داهاتوو</th>
                    <th className="py-3 px-3 font-bold">کۆی ئامادەبووان</th>
                    <th className="py-3 px-3 font-bold">چالاکترین ئەندام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6F0EB]">
                  {departmentSummary.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        هیچ بەشێک تۆمار نەکراوە.
                      </td>
                    </tr>
                  ) : (
                    departmentSummary.map((row: any) => (
                      <tr key={row.dept.id} className="hover:bg-[#F6FAF8]">
                        <td className="py-2.5 px-3 font-extrabold text-[#0F2620]">{row.dept.name}</td>
                        <td className="py-2.5 px-3">{row.dept.manager || '—'}</td>
                        <td className="py-2.5 px-3 font-bold">{row.memberCount}</td>
                        <td className="py-2.5 px-3 font-bold">{row.totalActivities}</td>
                        <td className="py-2.5 px-3 font-extrabold text-emerald-700">{row.conducted}</td>
                        <td className="py-2.5 px-3 font-bold text-rose-600">{row.notConducted}</td>
                        <td className="py-2.5 px-3 font-bold text-sky-600">{row.upcoming}</td>
                        <td className="py-2.5 px-3">{row.attendeesTotal}</td>
                        <td className="py-2.5 px-3">
                          {row.topMember ? `${row.topMember.member.fullName} (${row.topMember.count})` : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: ڕاپۆرتی چالاکییەکان (ACTIVITIES REPORT) */}
        {/* ============================================================ */}
        {reportType === 'activities' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-[#F6FAF8] border border-[#E6F0EB]">
                <span className="text-xs text-slate-500 block">کۆی چالاکییەکان</span>
                <strong className="text-xl text-[#0F2620]">{activityStats.total}</strong>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                <span className="text-xs text-emerald-800 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ئەنجامدراوە
                </span>
                <strong className="text-xl text-emerald-700">{activityStats.conducted}</strong>
              </div>
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                <span className="text-xs text-rose-700 flex items-center justify-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> ئەنجامنەدراوە
                </span>
                <strong className="text-xl text-rose-700">{activityStats.notConducted}</strong>
              </div>
              <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
                <span className="text-xs text-sky-700 flex items-center justify-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> داهاتوو
                </span>
                <strong className="text-xl text-sky-700">{activityStats.upcoming}</strong>
              </div>
            </div>

            {activityParticipantsBar.length > 0 && (
              <div className="h-60" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activityParticipantsBar}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2ECE7" />
                    <XAxis dataKey="چالاکی" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="ئامادەبوو" fill="#059669" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-[#E2ECE7]">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600">
                  <tr>
                    <th className="py-3 px-3 font-bold">#</th>
                    <th className="py-3 px-3 font-bold">ناونیشانی چالاکی</th>
                    <th className="py-3 px-3 font-bold">بەش</th>
                    <th className="py-3 px-3 font-bold">ڕێکەوت</th>
                    <th className="py-3 px-3 font-bold">شوێن</th>
                    <th className="py-3 px-3 font-bold">دۆخ</th>
                    <th className="py-3 px-3 font-bold">ئامادەبووان</th>
                    <th className="py-3 px-3 font-bold">دەرەنجام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6F0EB]">
                  {filteredActivities.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        هیچ چالاکییەک لە {periodLabel}دا تۆمار نەکراوە.
                      </td>
                    </tr>
                  ) : (
                    filteredActivities.map((a: any, idx: number) => (
                      <tr key={a.id} className="hover:bg-[#F6FAF8]">
                        <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-[#0F2620]">{a.title}</td>
                        <td className="py-2.5 px-3">{getDeptName(a.departmentId)}</td>
                        <td className="py-2.5 px-3 tabular-nums">{formatDate(a.date)}</td>
                        <td className="py-2.5 px-3">{a.location || '—'}</td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={getActivityStatus(a)} />
                        </td>
                        <td className="py-2.5 px-3 font-bold">
                          {Array.isArray(a.attendees) ? a.attendees.length : (a.actualParticipants || 0)}
                        </td>
                        <td className="py-2.5 px-3 max-w-[220px] truncate" title={a.outcomes || ''}>
                          {a.outcomes || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: ڕاپۆرتی ئەندامان (MEMBERS REPORT) */}
        {/* ============================================================ */}
        {reportType === 'members' && (
          <div className="space-y-5">
            <div className="overflow-x-auto rounded-2xl border border-[#E2ECE7]">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600">
                  <tr>
                    <th className="py-3 px-3 font-bold">#</th>
                    <th className="py-3 px-3 font-bold">ناوی سیانی</th>
                    <th className="py-3 px-3 font-bold">ئەندامی بەش</th>
                    <th className="py-3 px-3 font-bold">ئەرک لە ژیار</th>
                    <th className="py-3 px-3 font-bold">ژ.مۆبایل</th>
                    <th className="py-3 px-3 font-bold">بەشداربوون</th>
                    <th className="py-3 px-3 font-bold">دۆخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6F0EB]">
                  {members.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        هیچ ئەندامێک تۆمار نەکراوە.
                      </td>
                    </tr>
                  ) : (
                    members.map((m: any, idx: number) => (
                      <tr key={m.id} className="hover:bg-[#F6FAF8]">
                        <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-[#0F2620]">{m.fullName}</td>
                        <td className="py-2.5 px-3">{getDeptName(m.departmentId)}</td>
                        <td className="py-2.5 px-3">{m.zhyarRole || '—'}</td>
                        <td className="py-2.5 px-3" dir="ltr">{m.phone || '—'}</td>
                        <td className="py-2.5 px-3 font-bold text-[#059669]">
                          {participationMap[m.id] || 0}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={m.status || 'چالاک'} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 6: ڕاپۆرتی فیدباکەکان (FEEDBACKS REPORT) */}
        {/* ============================================================ */}
        {reportType === 'feedbacks' && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-[#E2ECE7]">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600">
                  <tr>
                    <th className="py-3 px-3 font-bold">#</th>
                    <th className="py-3 px-3 font-bold">ناونیشان</th>
                    <th className="py-3 px-3 font-bold">جۆر</th>
                    <th className="py-3 px-3 font-bold">نێردەر</th>
                    <th className="py-3 px-3 font-bold">ڕێکەوت</th>
                    <th className="py-3 px-3 font-bold">دۆخ</th>
                    <th className="py-3 px-3 font-bold">وەڵام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6F0EB]">
                  {filteredFeedbacks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        هیچ فیدباکێک لە {periodLabel}دا تۆمار نەکراوە.
                      </td>
                    </tr>
                  ) : (
                    filteredFeedbacks.map((f: any, idx: number) => (
                      <tr key={f.id} className="hover:bg-[#F6FAF8]">
                        <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-[#0F2620]">{f.title}</td>
                        <td className="py-2.5 px-3">{f.category || '—'}</td>
                        <td className="py-2.5 px-3">{f.senderName || '—'}</td>
                        <td className="py-2.5 px-3">{formatDate(f.createdAt)}</td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={f.status || 'نوێ'} />
                        </td>
                        <td className="py-2.5 px-3 max-w-[220px] truncate" title={f.adminReply || ''}>
                          {f.adminReply || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 7: ڕاپۆرتی ئەرشیف (ARCHIVE REPORT) */}
        {/* ============================================================ */}
        {reportType === 'archive' && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-[#E2ECE7]">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#F0F7F4] border-b border-[#E2ECE7] text-slate-600">
                  <tr>
                    <th className="py-3 px-3 font-bold">#</th>
                    <th className="py-3 px-3 font-bold">ناونیشانی بەڵگەنامە</th>
                    <th className="py-3 px-3 font-bold">ژمارە</th>
                    <th className="py-3 px-3 font-bold">پۆلێن</th>
                    <th className="py-3 px-3 font-bold">ڕێکەوت</th>
                    <th className="py-3 px-3 font-bold">نهێنیبوون</th>
                    <th className="py-3 px-3 font-bold">وەشان</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6F0EB]">
                  {filteredDocuments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        هیچ بەڵگەنامەیەک لە {periodLabel}دا تۆمار نەکراوە.
                      </td>
                    </tr>
                  ) : (
                    filteredDocuments.map((d: any, idx: number) => (
                      <tr key={d.id} className="hover:bg-[#F6FAF8]">
                        <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-[#0F2620]">{d.title}</td>
                        <td className="py-2.5 px-3 font-mono">{d.docNumber || '—'}</td>
                        <td className="py-2.5 px-3">{d.category || '—'}</td>
                        <td className="py-2.5 px-3">{formatDate(d.docDate)}</td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={d.confidentiality || 'ئاسایی'} />
                        </td>
                        <td className="py-2.5 px-3 font-bold">v{d.version || 1}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
