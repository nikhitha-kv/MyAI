/// <reference types="jest" />
import { computeIntervalSlotsForDay } from '@/notifications/notificationEngine';
import {
  addDays,
  addMinutesToHHmm,
  daysBetweenDateKeys,
  getMinutesBetweenHHmm,
  getMonthCalendarGrid,
  isTimeInRange,
} from '@/utils/date';

describe('Date, sleep duration, and notification scheduling calculations', () => {
  it('computes sleep duration across midnight accurately', () => {
    expect(getMinutesBetweenHHmm('22:45', '07:30')).toBe(525);
    expect(getMinutesBetweenHHmm('23:00', '07:00')).toBe(480);
  });

  it('adds wake check-in delays across hour and day boundaries', () => {
    expect(addMinutesToHHmm('07:30', 2)).toBe('07:32');
    expect(addMinutesToHHmm('23:58', 5)).toBe('00:03');
  });

  it('respects quiet hours when generating hydration/movement notification slots', () => {
    const slots = computeIntervalSlotsForDay({
      startTime: '08:00',
      endTime: '22:00',
      intervalMinutes: 120,
      quietStart: '21:00',
      quietEnd: '08:30',
    });

    // 08:00 is inside quiet hours (ends 08:30), 22:00 is inside quiet hours (starts 21:00)
    expect(slots).toEqual([
      { hour: 10, minute: 0 },
      { hour: 12, minute: 0 },
      { hour: 14, minute: 0 },
      { hour: 16, minute: 0 },
      { hour: 18, minute: 0 },
      { hour: 20, minute: 0 },
    ]);
  });

  it('detects overnight quiet-hour ranges accurately', () => {
    expect(isTimeInRange(23 * 60 + 30, '22:00', '07:00')).toBe(true);
    expect(isTimeInRange(6 * 60 + 15, '22:00', '07:00')).toBe(true);
    expect(isTimeInRange(14 * 60, '22:00', '07:00')).toBe(false);
  });

  it('builds aligned 7-column month calendar grids and date arithmetic', () => {
    const grid = getMonthCalendarGrid(2026, 11); // December 2026
    expect(grid.length % 7).toBe(0);
    expect(grid.filter(Boolean)).toHaveLength(31);
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetweenDateKeys('2026-12-01', '2026-12-17')).toBe(16);
  });
});
