import type { AttendanceEntry, AttendanceStatus, EmployeeRequest, OfficialHoliday, WorkPeriod, WeeklyAttendanceDay } from "@/types/attendance";

export const SAUDI_TIME_ZONE = "Asia/Riyadh";

const arabicDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

export function getSaudiDate(value = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SAUDI_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

export function getSaudiDayIndex(date: string) {
  const value = new Date(`${date}T12:00:00+03:00`);
  return value.getDay();
}

export function formatSaudiTime(value?: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("ar-SA", {
    timeZone: SAUDI_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatHours(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours}:${String(rest).padStart(2, "0")}`;
}

export function getMinutesBetween(startIso: string, endIso: string) {
  return Math.max(0, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000));
}

export function getDistanceMeters(from: { latitude: number; longitude: number }, to: { latitude: number; longitude: number }) {
  const earthRadius = 6371000;
  const fromLat = from.latitude * Math.PI / 180;
  const toLat = to.latitude * Math.PI / 180;
  const latDiff = (to.latitude - from.latitude) * Math.PI / 180;
  const lngDiff = (to.longitude - from.longitude) * Math.PI / 180;
  const value =
    Math.sin(latDiff / 2) ** 2 +
    Math.cos(fromLat) * Math.cos(toLat) * Math.sin(lngDiff / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export function getLateMinutes(checkInIso: string, period: WorkPeriod | null, graceMinutes: number) {
  if (!period) return 0;
  const date = getSaudiDate(new Date(checkInIso));
  const expected = new Date(`${date}T${period.start_time}+03:00`);
  const actual = new Date(checkInIso);
  const lateMinutes = Math.max(0, Math.floor((actual.getTime() - expected.getTime()) / 60000));
  return lateMinutes > graceMinutes ? lateMinutes : 0;
}

export function getAttendanceStatus(lateMinutes: number): AttendanceStatus {
  return lateMinutes > 0 ? "late" : "present";
}

export function getActivePeriod(periods: WorkPeriod[], date = getSaudiDate()) {
  const dayIndex = getSaudiDayIndex(date);
  return periods.find((period) => period.is_active && period.work_days.includes(dayIndex)) ?? null;
}

export function isOfficialHoliday(date: string, holidays: OfficialHoliday[]) {
  return holidays.some((holiday) => holiday.start_date <= date && holiday.end_date >= date);
}

export function isApprovedLeave(date: string, requests: EmployeeRequest[]) {
  return requests.some((request) => request.request_type === "leave" && request.status === "approved" && request.start_date && request.end_date && request.start_date <= date && request.end_date >= date);
}

export function isWorkDate(date: string, periods: WorkPeriod[]) {
  const dayIndex = getSaudiDayIndex(date);
  return periods.some((period) => period.is_active && period.work_days.includes(dayIndex));
}

export function summarizeDay(date: string, entries: AttendanceEntry[], periods: WorkPeriod[] = [], holidays: OfficialHoliday[] = [], requests: EmployeeRequest[] = []): WeeklyAttendanceDay {
  const dayEntries = entries.filter((entry) => entry.work_date === date);
  const workMinutes = dayEntries.reduce((total, entry) => total + entry.work_minutes, 0);
  const lateMinutes = dayEntries.reduce((total, entry) => total + entry.late_minutes, 0);
  const first = dayEntries[0];
  const last = dayEntries.at(-1);
  const holiday = isOfficialHoliday(date, holidays);
  const leave = isApprovedLeave(date, requests);
  const workDate = isWorkDate(date, periods);
  const status: AttendanceStatus = dayEntries.length
    ? (lateMinutes > 0 ? "late" : "present")
    : holiday
      ? "official_holiday"
      : leave
        ? "leave"
        : workDate
          ? "absent"
          : "rest";

  return {
    id: date,
    day: arabicDays[getSaudiDayIndex(date)],
    date,
    checkIn: formatSaudiTime(first?.check_in_at),
    checkOut: formatSaudiTime(last?.check_out_at),
    sessions: dayEntries.map((entry) => `${formatSaudiTime(entry.check_in_at)} - ${formatSaudiTime(entry.check_out_at)}`).join("، ") || "-",
    workMinutes,
    lateMinutes,
    status,
  };
}

export function getCurrentWeekDates() {
  const today = getSaudiDate();
  const current = new Date(`${today}T12:00:00+03:00`);
  const start = new Date(current);
  start.setDate(current.getDate() - current.getDay());

  return Array.from({ length: 7 }, (_, index) => {
    const value = new Date(start);
    value.setDate(start.getDate() + index);
    return getSaudiDate(value);
  });
}
