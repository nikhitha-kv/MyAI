export function toDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function addDays(dateKey: string, deltaDays: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toDateKey(d);
}

export function getLastNDaysKeys(days: number, fromDateKey?: string): string[] {
  const anchor = fromDateKey ?? toDateKey();
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    keys.push(addDays(anchor, -i));
  }
  return keys;
}

export function formatTimeHHmm(date: Date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function parseTimeHHmm(timeStr: string): { hour: number; minute: number } {
  const [hStr, mStr] = timeStr.split(':');
  const hour = Math.max(0, Math.min(23, Number.parseInt(hStr ?? '0', 10) || 0));
  const minute = Math.max(0, Math.min(59, Number.parseInt(mStr ?? '0', 10) || 0));
  return { hour, minute };
}

export function formatDisplayTime(timeStr: string): string {
  const { hour, minute } = parseTimeHHmm(timeStr);
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
}

export function formatDisplayDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function getGreetingBucket(date: Date = new Date()): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function getMinutesBetweenHHmm(startHHmm: string, endHHmm: string): number {
  const s = parseTimeHHmm(startHHmm);
  const e = parseTimeHHmm(endHHmm);
  let diff = e.hour * 60 + e.minute - (s.hour * 60 + s.minute);
  if (diff <= 0) {
    diff += 24 * 60;
  }
  return diff;
}

export function isTimeInRange(
  currentMinutes: number,
  startHHmm: string,
  endHHmm: string
): boolean {
  const s = parseTimeHHmm(startHHmm);
  const e = parseTimeHHmm(endHHmm);
  const startMin = s.hour * 60 + s.minute;
  const endMin = e.hour * 60 + e.minute;
  if (startMin <= endMin) {
    return currentMinutes >= startMin && currentMinutes <= endMin;
  }
  return currentMinutes >= startMin || currentMinutes <= endMin;
}

export function addMinutesToHHmm(timeStr: string, minutesToAdd: number): string {
  const { hour, minute } = parseTimeHHmm(timeStr);
  const total = (hour * 60 + minute + minutesToAdd + 24 * 60) % (24 * 60);
  const nextH = Math.floor(total / 60);
  const nextM = total % 60;
  return `${String(nextH).padStart(2, '0')}:${String(nextM).padStart(2, '0')}`;
}

export function getMonthCalendarGrid(year: number, monthIndex0: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex0, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toDateKey(new Date(year, monthIndex0, day)));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function daysBetweenDateKeys(startKey: string, endKey: string): number {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const diffMs = end.getTime() - start.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}
