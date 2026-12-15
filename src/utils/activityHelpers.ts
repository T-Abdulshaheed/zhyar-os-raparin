export type ActivityStatusLabel = 'ئەنجامدراوە' | 'ئەنجامنەدراوە' | 'داهاتوو';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getActivityStatus(activity: any): ActivityStatusLabel {
  if (!activity) return 'داهاتوو';
  if (activity.manualStatus === 'not_conducted') return 'ئەنجامنەدراوە';
  if (activity.manualStatus === 'conducted') return 'ئەنجامدراوە';

  const today = getTodayIso();
  const actDate = String(activity.date || '').trim();
  if (!actDate) return 'داهاتوو';

  if (actDate < today) return 'ئەنجامدراوە';
  if (actDate === today && activity.time) {
    const now = new Date();
    const curTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (String(activity.time) < curTime) return 'ئەنجامدراوە';
  }
  return 'داهاتوو';
}

export function isActivityConducted(activity: any): boolean {
  return getActivityStatus(activity) === 'ئەنجامدراوە';
}

export function getMemberParticipationMap(activities: any[]): Record<string, number> {
  const counts: Record<string, number> = {};
  activities.forEach((act: any) => {
    if (getActivityStatus(act) === 'ئەنجامنەدراوە') return;
    if (!Array.isArray(act.attendees)) return;
    act.attendees.forEach((memberId: string) => {
      if (!memberId) return;
      counts[memberId] = (counts[memberId] || 0) + 1;
    });
  });
  return counts;
}

export function getMostActiveMember(
  membersList: any[],
  participationMap: Record<string, number>
): { member: any; count: number } | null {
  let best: { member: any; count: number } | null = null;
  for (const m of membersList) {
    const c = participationMap[m.id] || 0;
    if (c > 0 && (!best || c > best.count)) {
      best = { member: m, count: c };
    }
  }
  return best;
}

export function matchesMonthYear(dateStr: string | undefined, year: string, month: string): boolean {
  if (year === 'all' && month === 'all') return true;
  if (!dateStr) return false;
  const str = String(dateStr).trim();
  // Match YYYY-MM-DD or ISO timestamp
  const y = str.slice(0, 4);
  const m = str.length >= 7 ? str.slice(5, 7) : '';
  if (year !== 'all' && y !== year) return false;
  if (month !== 'all' && m !== month) return false;
  return true;
}
