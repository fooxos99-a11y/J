export type AttendanceStatus = "present" | "late" | "absent" | "leave" | "rest" | "official_holiday";

export type Employee = {
  id: string;
  name: string;
  job_title: string | null;
  mobile: string | null;
  national_id: string | null;
  email: string | null;
  birth_date: string | null;
  gender: string | null;
  marital_status: string | null;
  monthly_salary: number | null;
  login_code: string;
  work_template_name: string | null;
  allowed_sections: string[] | null;
  manager_id: string | null;
  employee_type: "employee" | "manager";
  manager_title: string | null;
};

export type AttendanceSettings = {
  id: string;
  timezone: string;
  grace_minutes: number;
  monthly_permission_limit: number;
  monthly_leave_limit: number;
  yearly_leave_limit: number;
  overtime_enabled: boolean;
  overtime_daily_limit_minutes: number;
  overtime_compensates_late: boolean;
  overtime_requires_approval: boolean;
  overtime_min_minutes: number;
  overtime_max_minutes: number;
  overtime_salary_enabled: boolean;
  overtime_salary_rate: "full" | "half" | "quarter";
  check_in_latitude: number | null;
  check_in_longitude: number | null;
  check_in_radius_meters: number;
};

export type WorkPeriod = {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  work_days: number[];
  is_active: boolean;
};

export type OfficialHoliday = {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  year: number;
};

export type AttendanceEntry = {
  id: string;
  employee_id: string;
  work_date: string;
  period_id: string | null;
  check_in_at: string;
  check_out_at: string | null;
  work_minutes: number;
  late_minutes: number;
  status: AttendanceStatus;
};

export type PermissionRequest = {
  id: string;
  employee_id: string;
  permission_date: string;
  start_time: string | null;
  end_time: string | null;
  minutes: number;
  reason: string | null;
  created_at: string;
};

export type EmployeeRequestType = "leave" | "permission" | "overtime" | "financial" | "general";
export type EmployeeRequestStatus = "pending" | "approved" | "rejected";

export type EmployeeRequest = {
  id: string;
  employee_id: string;
  request_type: EmployeeRequestType;
  title: string;
  details: string;
  start_date: string | null;
  end_date: string | null;
  permission_start_time: string | null;
  permission_end_time: string | null;
  permission_minutes: number | null;
  overtime_date: string | null;
  overtime_start_time: string | null;
  overtime_end_time: string | null;
  overtime_minutes: number | null;
  status: EmployeeRequestStatus;
  created_at: string;
  employee_name?: string;
};

export type EmployeeTransactionStatus = "pending" | "done";

export type EmployeeTransaction = {
  id: string;
  from_employee_id: string;
  to_employee_id: string;
  title: string;
  details: string;
  status: EmployeeTransactionStatus;
  created_at: string;
  completed_at: string | null;
  from_employee_name?: string;
  to_employee_name?: string;
};

export type WeeklyAttendanceDay = {
  id: string;
  day: string;
  date: string;
  checkIn: string;
  checkOut: string;
  sessions: string;
  workMinutes: number;
  lateMinutes: number;
  status: AttendanceStatus;
};
