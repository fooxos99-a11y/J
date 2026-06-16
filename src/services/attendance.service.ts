import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { AttendanceEntry, AttendanceSettings, Employee, EmployeeRequest, EmployeeRequestStatus, OfficialHoliday, PermissionRequest, WorkPeriod } from "@/types/attendance";
import {
  getActivePeriod,
  getAttendanceStatus,
  getLateMinutes,
  getMinutesBetween,
  getSaudiDate,
} from "@/utils/attendance";

const employeesCacheKey = "attendance_employees_cache";
const settingsCacheKey = "attendance_settings_cache";
const periodsCacheKey = "attendance_periods_cache";
const cacheTtlMs = 5 * 60 * 1000;
const memoryCache = new Map<string, { expiresAt: number; data: unknown }>();
const pendingRequests = new Map<string, Promise<unknown>>();
const defaultSettings: AttendanceSettings = {
  id: "main",
  timezone: "Asia/Riyadh",
  grace_minutes: 15,
  monthly_permission_limit: 240,
  monthly_leave_limit: 3,
  yearly_leave_limit: 30,
  overtime_enabled: false,
  overtime_daily_limit_minutes: 60,
  overtime_compensates_late: false,
  overtime_requires_approval: false,
  overtime_min_minutes: 30,
  overtime_max_minutes: 120,
  overtime_salary_enabled: false,
  overtime_salary_rate: "full",
  check_in_latitude: null,
  check_in_longitude: null,
  check_in_radius_meters: 100,
};

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Supabase ØºÙŠØ± Ù…ÙƒØªÙ…Ù„Ø©");
  }

  return supabase;
}

function readCache<T>(key: string) {
  const memory = memoryCache.get(key);
  if (memory && Date.now() <= memory.expiresAt) return memory.data as T;

  if (typeof window === "undefined") return null;
  try {
    const cached = window.localStorage.getItem(key);
    if (!cached) return null;
    const parsed = JSON.parse(cached) as { expiresAt: number; data: T };
    if (Date.now() > parsed.expiresAt) return null;
    memoryCache.set(key, parsed);
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T) {
  const entry = { data, expiresAt: Date.now() + cacheTtlMs };
  memoryCache.set(key, entry);
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(entry));
}

function clearCache(key: string) {
  memoryCache.delete(key);
  pendingRequests.delete(key);
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key);
}

async function cachedRequest<T>(key: string, loader: () => Promise<T>) {
  const cached = readCache<T>(key);
  if (cached) return cached;

  const pending = pendingRequests.get(key);
  if (pending) return pending as Promise<T>;

  const request = loader()
    .then((data) => {
      writeCache(key, data);
      return data;
    })
    .finally(() => pendingRequests.delete(key));

  pendingRequests.set(key, request);
  return request;
}

function getInclusiveDays(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T12:00:00`);
  const end = new Date(`${endDate}T12:00:00`);
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
}

function getTimeMinutes(value: string | null | undefined) {
  if (!value) return null;
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

function getSaudiDateTimeIso(date: string, time: string) {
  return new Date(`${date}T${time}+03:00`).toISOString();
}

function getManualWorkMinutes(date: string, checkInTime: string, checkOutTime?: string) {
  if (!checkOutTime) return 0;
  return getMinutesBetween(getSaudiDateTimeIso(date, checkInTime), getSaudiDateTimeIso(date, checkOutTime));
}

function normalizeSettings(settings: AttendanceSettings) {
  return { ...defaultSettings, ...settings };
}

export const attendanceService = {
  async getEmployees() {
    return cachedRequest(employeesCacheKey, async () => {
      const client = requireClient();
      const { data, error } = await client
        .from("employees")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw error;
      return data as Employee[];
    });
  },

  async getEmployeeByLoginCode(loginCode: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("employees")
      .select("*")
      .eq("login_code", loginCode)
      .maybeSingle();
    if (error) throw error;
    return data as Employee | null;
  },

  async saveEmployee(employee: Partial<Employee>) {
    const client = requireClient();
    const payload = { ...employee, updated_at: new Date().toISOString() };
    const query = employee.id
      ? client.from("employees").update(payload).eq("id", employee.id)
      : client.from("employees").insert(payload);
    const { data, error } = await query.select("*").single();
    if (error) throw error;
    clearCache(employeesCacheKey);
    return data as Employee;
  },

  async deleteEmployee(id: string) {
    const client = requireClient();
    const { error } = await client.from("employees").delete().eq("id", id);
    if (error) throw error;
    clearCache(employeesCacheKey);
  },

  async getSettings() {
    return cachedRequest(settingsCacheKey, async () => {
      const client = requireClient();
      const { data, error } = await client.from("attendance_settings").select("*").eq("id", "main").maybeSingle();
      if (error) throw error;
      if (data) return normalizeSettings(data as AttendanceSettings);

      const { data: created, error: createError } = await client
        .from("attendance_settings")
        .insert(defaultSettings)
        .select("*")
        .single();
      if (createError) throw createError;
      return normalizeSettings(created as AttendanceSettings);
    });
  },

  async updateSettings(values: Partial<AttendanceSettings>) {
    const client = requireClient();
    const payload = Object.fromEntries(
      Object.entries({
        grace_minutes: values.grace_minutes,
        monthly_permission_limit: values.monthly_permission_limit,
        monthly_leave_limit: values.monthly_leave_limit,
        yearly_leave_limit: values.yearly_leave_limit,
        overtime_enabled: values.overtime_enabled,
        overtime_daily_limit_minutes: values.overtime_daily_limit_minutes,
        overtime_compensates_late: values.overtime_compensates_late,
        overtime_requires_approval: values.overtime_requires_approval,
        overtime_min_minutes: values.overtime_min_minutes,
        overtime_max_minutes: values.overtime_max_minutes,
        overtime_salary_enabled: values.overtime_salary_enabled,
        overtime_salary_rate: values.overtime_salary_rate,
        check_in_latitude: values.check_in_latitude,
        check_in_longitude: values.check_in_longitude,
        check_in_radius_meters: values.check_in_radius_meters,
      }).filter(([, value]) => value !== undefined),
    );
    const { data, error } = await client
      .from("attendance_settings")
      .update(payload)
      .eq("id", "main")
      .select("*")
      .maybeSingle();
    if (error) throw error;

    if (!data) {
      const { data: created, error: createError } = await client
        .from("attendance_settings")
        .insert({ ...defaultSettings, ...payload, id: "main" })
        .select("*")
        .single();
      if (createError) throw createError;
      clearCache(settingsCacheKey);
      return normalizeSettings(created as AttendanceSettings);
    }

    clearCache(settingsCacheKey);
    return normalizeSettings(data as AttendanceSettings);
  },

  async getPeriods() {
    return cachedRequest(periodsCacheKey, async () => {
      const client = requireClient();
      const { data, error } = await client
        .from("attendance_work_periods")
        .select("*")
        .order("start_time", { ascending: true });
      if (error) throw error;
      return data as WorkPeriod[];
    });
  },

  async getPeriodsForEmployee(employeeId: string) {
    const [employees, periods] = await Promise.all([this.getEmployees(), this.getPeriods()]);
    const employee = employees.find((item) => item.id === employeeId);

    if (!employee?.work_template_name) return periods;

    return periods.filter((period) => period.name === employee.work_template_name);
  },

  async savePeriod(period: Partial<WorkPeriod>) {
    const client = requireClient();
    const payload = { ...period, updated_at: new Date().toISOString() };
    const query = period.id
      ? client.from("attendance_work_periods").update(payload).eq("id", period.id)
      : client.from("attendance_work_periods").insert(payload);
    const { data, error } = await query.select("*").single();
    if (error) throw error;
    clearCache(periodsCacheKey);
    return data as WorkPeriod;
  },

  async deletePeriod(id: string) {
    const client = requireClient();
    const { error } = await client.from("attendance_work_periods").delete().eq("id", id);
    if (error) throw error;
    clearCache(periodsCacheKey);
  },

  async getTodayEntries(employeeId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("attendance_entries")
      .select("*")
      .eq("employee_id", employeeId)
      .eq("work_date", getSaudiDate())
      .order("check_in_at", { ascending: true });
    if (error) throw error;
    return data as AttendanceEntry[];
  },

  async checkIn(employeeId: string) {
    const client = requireClient();
    const [settings, periods] = await Promise.all([this.getSettings(), this.getPeriodsForEmployee(employeeId)]);
    const now = new Date().toISOString();
    const period = getActivePeriod(periods);
    const lateMinutes = getLateMinutes(now, period, settings.grace_minutes);
    const { data, error } = await client
      .from("attendance_entries")
      .insert({
        employee_id: employeeId,
        work_date: getSaudiDate(),
        period_id: period?.id ?? null,
        check_in_at: now,
        late_minutes: lateMinutes,
        status: getAttendanceStatus(lateMinutes),
      })
      .select("*")
      .single();
    if (error) throw error;
    return data as AttendanceEntry;
  },

  async checkOut(employeeId: string) {
    const client = requireClient();
    const entries = await this.getTodayEntries(employeeId);
    const openEntry = entries.find((entry) => !entry.check_out_at);
    if (!openEntry) throw new Error("Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø­Ø¶ÙˆØ± Ù…ÙØªÙˆØ­ Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø§Ù†ØµØ±Ø§Ù");

    const now = new Date().toISOString();
    const { data, error } = await client
      .from("attendance_entries")
      .update({
        check_out_at: now,
        work_minutes: getMinutesBetween(openEntry.check_in_at, now),
        updated_at: now,
      })
      .eq("id", openEntry.id)
      .select("*")
      .single();
    if (error) throw error;
    return data as AttendanceEntry;
  },

  async getEntriesBetween(employeeId: string, startDate: string, endDate: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("attendance_entries")
      .select("*")
      .eq("employee_id", employeeId)
      .gte("work_date", startDate)
      .lte("work_date", endDate)
      .order("work_date", { ascending: true })
      .order("check_in_at", { ascending: true });
    if (error) throw error;
    return data as AttendanceEntry[];
  },

  async getAllEntries(employeeId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("attendance_entries")
      .select("*")
      .eq("employee_id", employeeId)
      .order("work_date", { ascending: false })
      .order("check_in_at", { ascending: false });
    if (error) throw error;
    return data as AttendanceEntry[];
  },

  async getEntriesForEmployees(employeeIds: string[]) {
    if (!employeeIds.length) return [];
    const client = requireClient();
    const { data, error } = await client
      .from("attendance_entries")
      .select("*")
      .in("employee_id", employeeIds)
      .order("work_date", { ascending: false })
      .order("check_in_at", { ascending: false });
    if (error) throw error;
    return data as AttendanceEntry[];
  },

  async getEntriesForDate(date: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("attendance_entries")
      .select("*")
      .eq("work_date", date)
      .order("check_in_at", { ascending: true });
    if (error) throw error;
    return data as AttendanceEntry[];
  },

  async saveManualAttendance(values: { entryId?: string; employeeId: string; date: string; checkInTime: string; checkOutTime?: string }) {
    const client = requireClient();
    const [settings, periods] = await Promise.all([this.getSettings(), this.getPeriodsForEmployee(values.employeeId)]);
    const period = getActivePeriod(periods, values.date);
    const checkInAt = getSaudiDateTimeIso(values.date, values.checkInTime);
    const checkOutAt = values.checkOutTime ? getSaudiDateTimeIso(values.date, values.checkOutTime) : null;
    const lateMinutes = getLateMinutes(checkInAt, period, settings.grace_minutes);
    const payload = {
      employee_id: values.employeeId,
      work_date: values.date,
      period_id: period?.id ?? null,
      check_in_at: checkInAt,
      check_out_at: checkOutAt,
      work_minutes: getManualWorkMinutes(values.date, values.checkInTime, values.checkOutTime),
      late_minutes: lateMinutes,
      status: getAttendanceStatus(lateMinutes),
      updated_at: new Date().toISOString(),
    };
    const query = values.entryId
      ? client.from("attendance_entries").update(payload).eq("id", values.entryId)
      : client.from("attendance_entries").insert(payload);
    const { data, error } = await query.select("*").single();
    if (error) throw error;
    return data as AttendanceEntry;
  },

  async getMonthlyPermissionRequests(employeeId: string, date = new Date()) {
    const client = requireClient();
    const start = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
    const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    const end = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(endDate.getDate()).padStart(2, "0")}`;
    const { data, error } = await client
      .from("attendance_permission_requests")
      .select("*")
      .eq("employee_id", employeeId)
      .gte("permission_date", start)
      .lte("permission_date", end)
      .order("permission_date", { ascending: false });
    if (error) throw error;
    return data as PermissionRequest[];
  },

  async getPermissionRequestsForEmployees(employeeIds: string[]) {
    if (!employeeIds.length) return [];
    const client = requireClient();
    const { data, error } = await client
      .from("attendance_permission_requests")
      .select("*")
      .in("employee_id", employeeIds)
      .order("permission_date", { ascending: false });
    if (error) throw error;
    return data as PermissionRequest[];
  },

  async savePermissionRequest(request: Partial<PermissionRequest>) {
    const client = requireClient();
    const { data, error } = await client
      .from("attendance_permission_requests")
      .insert(request)
      .select("*")
      .single();
    if (error) throw error;
    return data as PermissionRequest;
  },

  async getEmployeeRequests(employeeId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("employee_requests")
      .select("*")
      .eq("employee_id", employeeId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data as EmployeeRequest[];
  },

  async getAllEmployeeRequests() {
    const client = requireClient();
    const { data, error } = await client
      .from("employee_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    const requests = data as EmployeeRequest[];
    const employees = await this.getEmployees();

    return requests.map((request) => ({
      ...request,
      employee_name: employees.find((employee) => employee.id === request.employee_id)?.name ?? "-",
    }));
  },

  async saveEmployeeRequest(request: Partial<EmployeeRequest>) {
    const client = requireClient();
    const { data, error } = await client
      .from("employee_requests")
      .insert(request)
      .select("*")
      .single();
    if (error) throw error;
    return data as EmployeeRequest;
  },

  async closeAttendanceForFullDayPermission(request: EmployeeRequest) {
    if (!request.start_date || !request.permission_start_time || !request.permission_end_time) return;

    const periods = await this.getPeriodsForEmployee(request.employee_id);
    const period = getActivePeriod(periods, request.start_date);
    const permissionEnd = getTimeMinutes(request.permission_end_time);
    const periodEnd = getTimeMinutes(period?.end_time);
    if (permissionEnd === null || periodEnd === null || permissionEnd < periodEnd) return;

    const entries = await this.getEntriesBetween(request.employee_id, request.start_date, request.start_date);
    const openEntry = entries.find((entry) => !entry.check_out_at);
    if (!openEntry) return;

    const client = requireClient();
    const checkOutAt = getSaudiDateTimeIso(request.start_date, request.permission_start_time);
    const { error } = await client
      .from("attendance_entries")
      .update({
        check_out_at: checkOutAt,
        work_minutes: getMinutesBetween(openEntry.check_in_at, checkOutAt),
        updated_at: new Date().toISOString(),
      })
      .eq("id", openEntry.id);
    if (error) throw error;
  },

  async updateEmployeeRequestStatus(request: EmployeeRequest, status: EmployeeRequestStatus) {
    const client = requireClient();
    if (request.status !== "pending") {
      throw new Error("ØªÙ…Øª Ù…Ø¹Ø§Ù„Ø¬Ø© Ø§Ù„Ø·Ù„Ø¨ Ù…Ø³Ø¨Ù‚Ù‹Ø§");
    }
    if (status === "approved" && request.request_type === "permission" && (!request.permission_minutes || request.permission_minutes <= 0)) {
      throw new Error("Ø¯Ù‚Ø§Ø¦Ù‚ Ø§Ù„Ø§Ø³ØªØ¦Ø°Ø§Ù† ØºÙŠØ± ØµØ­ÙŠØ­Ø©");
    }
    if (status === "approved" && request.request_type === "overtime") {
      const settings = await this.getSettings();
      if (!settings.overtime_enabled) {
        throw new Error("Ø§Ù„ÙˆÙ‚Øª Ø§Ù„Ø¥Ø¶Ø§ÙÙŠ ØºÙŠØ± Ù…ÙØ¹Ù„");
      }
      if (!request.overtime_minutes || request.overtime_minutes < settings.overtime_min_minutes || request.overtime_minutes > settings.overtime_max_minutes) {
        throw new Error("Ø¯Ù‚Ø§Ø¦Ù‚ Ø§Ù„ÙˆÙ‚Øª Ø§Ù„Ø¥Ø¶Ø§ÙÙŠ Ø®Ø§Ø±Ø¬ Ø§Ù„Ø­Ø¯ Ø§Ù„Ù…Ø³Ù…ÙˆØ­");
      }
    }
    if (status === "approved" && request.request_type === "leave" && request.start_date && request.end_date) {
      const settings = await this.getSettings();
      const approvedLeaves = (await this.getEmployeeRequests(request.employee_id)).filter((item) => item.request_type === "leave" && item.status === "approved" && item.start_date?.startsWith(String(new Date().getFullYear())));
      const usedDays = approvedLeaves.reduce((total, item) => total + getInclusiveDays(item.start_date as string, item.end_date as string), 0);
      const requestedDays = getInclusiveDays(request.start_date, request.end_date);
      if (usedDays + requestedDays > settings.yearly_leave_limit) {
        throw new Error("Ø±ØµÙŠØ¯ Ø§Ù„Ø¥Ø¬Ø§Ø²Ø§Øª Ø§Ù„Ø³Ù†ÙˆÙŠØ© ØºÙŠØ± ÙƒØ§Ù");
      }
    }

    const { data, error } = await client
      .from("employee_requests")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", request.id)
      .select("*")
      .single();
    if (error) throw error;

    if (status === "approved" && request.request_type === "permission" && request.start_date) {
      await this.savePermissionRequest({
        employee_id: request.employee_id,
        permission_date: request.start_date,
        start_time: request.permission_start_time ?? null,
        end_time: request.permission_end_time ?? null,
        minutes: request.permission_minutes ?? 0,
        reason: request.title,
      });
      await this.closeAttendanceForFullDayPermission(request);
    }

    return data as EmployeeRequest;
  },

  async getOfficialHolidays(year = new Date().getFullYear()) {
    const client = requireClient();
    const { data, error } = await client
      .from("attendance_official_holidays")
      .select("*")
      .eq("year", year)
      .order("start_date", { ascending: true });
    if (error) throw error;
    return data as OfficialHoliday[];
  },

  async saveOfficialHoliday(holiday: Partial<OfficialHoliday>) {
    const client = requireClient();
    const payload = { ...holiday, updated_at: new Date().toISOString() };
    const query = holiday.id
      ? client.from("attendance_official_holidays").update(payload).eq("id", holiday.id)
      : client.from("attendance_official_holidays").insert(payload);
    const { data, error } = await query.select("*").single();
    if (error) throw error;
    return data as OfficialHoliday;
  },

  async deleteOfficialHoliday(id: string) {
    const client = requireClient();
    const { error } = await client.from("attendance_official_holidays").delete().eq("id", id);
    if (error) throw error;
  },
};

