export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface PaginationParams {
  page?: number;
  page_size?: number;
}

export interface DateFilterParams {
  month?: string;
  year?: string;
  start_date?: string;
  end_date?: string;
}

export interface LeaveFilterParams extends PaginationParams, DateFilterParams {
  status?: string;
  leave_type?: string;
  employee_id?: string | number;
  search?: string;
}

export interface UserFilterParams extends PaginationParams, DateFilterParams {
  role?: string;
  is_active?: string;
  search?: string;
  all?: boolean;
}

export interface ConstraintOption {
  value: string;
  label: string;
}

export interface ConstraintsType {
  roles: ConstraintOption[];
  assignable_roles: ConstraintOption[];
  leave_types: ConstraintOption[];
  leave_statuses: ConstraintOption[];
  user_statuses: ConstraintOption[];
  annual_leave_limit: number;
  max_description_length: number;
  max_rejection_reason_length: number;
  allow_past_dates: boolean;
  pagination: {
    default_page_size: number;
    max_page_size: number;
    page_size_options: number[];
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]> | null;
}

export type RoleType = "SUPER_ADMIN" | "MANAGER" | "EMPLOYEE";
export type AssignableRoleType = "MANAGER" | "EMPLOYEE";
export type LeaveType = "SICK_LEAVE" | "CASUAL_LEAVE";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface AuthUserType {
  id: number;
  name: string;
  email: string;
  role: RoleType | string;
  is_active?: boolean;
}

export interface GetMeApiType {
  user: AuthUserType;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name: string;
}

export interface RegisterApiResponseType {
  user: AuthUserType;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginApiResponseType {
  token: string;
  user: AuthUserType;
}

export interface VerifyOtpResponseType {
  token: string;
}

export interface AdminUserType {
  id: number;
  name: string;
  email: string;
  role: RoleType | string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminUsersApiType {
  users: AdminUserType[];
  pagination: PaginationMeta;
}

export interface AdminDashboardType {
  total_users: number;
  active_users: number;
  inactive_users: number;
  employees_count: number;
  managers_count: number;
  admins_count: number;
  leave_summary: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
  };
  recent_users: AdminUserType[];
}

export interface LeaveStatsType {
  annual_leave_limit: number;
  used_leaves: number;
  remaining_leave: number;
  total_leaves: number;
  approved_leaves: number;
  pending_leaves: number;
  rejected_leaves: number;
  cancelled_leaves: number;
}

export interface AdminUserDetailApiType {
  user: AdminUserType;
  stats: LeaveStatsType;
  leaves: EmployeeLeaveType[];
  pagination: PaginationMeta;
}

export interface AssignRoleResponseType {
  id: number;
  role: AssignableRoleType | string;
}

export interface ToggleUserStatusResponseType {
  id: number;
  is_active: boolean;
}

export interface EmployeeLeaveType {
  id: number;
  description: string;
  leave_type: LeaveType | string;
  start_date: string;
  end_date: string;
  duration: number;
  status: LeaveStatus | string;
  rejection_reason?: string | null;
  reviewed_by?: {
    id: number;
    name: string;
  } | null;
  reviewed_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface EmployeeLeavesApiType {
  leaves: EmployeeLeaveType[];
  pagination: PaginationMeta;
}

export interface ApplyLeavePayload {
  description: string;
  leave_type: LeaveType | string;
  start_date: string;
  end_date: string;
}

export interface ApplyLeaveResponseType {
  leave: EmployeeLeaveType & {
    user_id: number;
  };
}

export interface CancelLeaveResponseType {
  leave: EmployeeLeaveType & {
    user_id: number;
  };
}

export interface EmployeeDashboardType {
  annual_leave_limit: number;
  used_leaves: number;
  remaining_leave: number;
  total_leaves: number;
  approved_leaves: number;
  pending_leaves: number;
  rejected_leaves: number;
  cancelled_leaves: number;
  recent_leaves: EmployeeLeaveType[];
}

export interface ManagerLeaveType {
  id: number;
  user: {
    id: number;
    name: string;
    email: string;
  };
  description: string;
  leave_type: LeaveType | string;
  start_date: string;
  end_date: string;
  duration: number;
  status: LeaveStatus | string;
  rejection_reason: string | null;
  reviewed_by: {
    id: number;
    name: string;
  } | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ManagerDashboardType {
  pending_requests: number;
  approved_today: number;
  approved_leaves: number;
  rejected_leaves: number;
  total_leaves: number;
  total_employees: number;
  active_employees: number;
  recent_pending_leaves: ManagerLeaveType[];
}

export interface ManagerLeavesApiType {
  leaves: ManagerLeaveType[];
  pagination: PaginationMeta;
}

export interface ManagerLeaveActionResponseType {
  leave: {
    id: number;
    user_id: number;
    description: string;
    leave_type: LeaveType | string;
    start_date: string;
    end_date: string;
    duration: number;
    status: LeaveStatus | string;
    reviewed_by: number;
    reviewed_at: string;
    rejection_reason?: string;
    created_at: string;
  };
}

export interface ManagerEmployeeType {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface ManagerEmployeesApiType {
  employees: ManagerEmployeeType[];
  pagination: PaginationMeta | null;
}

export interface ManagerEmployeeLeaveType {
  id: number;
  description: string;
  leave_type: LeaveType | string;
  start_date: string;
  end_date: string;
  duration: number;
  status: LeaveStatus | string;
  rejection_reason: string | null;
  reviewed_by: {
    id: number;
    name: string;
  } | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ManagerEmployeeStatsApiType {
  employee: ManagerEmployeeType;
  stats: LeaveStatsType;
  leaves: ManagerEmployeeLeaveType[];
  pagination: PaginationMeta;
}

export interface BulkLeaveSkippedItem {
  id: number;
  employee_name?: string;
  leave_type?: LeaveType | string;
  start_date?: string;
  end_date?: string;
  reason: string;
}

export interface BulkApproveLeavesResponseType {
  approved_leaves: ManagerLeaveType[];
  approved_count: number;
  skipped: BulkLeaveSkippedItem[];
  skipped_count: number;
  email_failed_count?: number;
}

export interface BulkRejectLeavesResponseType {
  rejected_leaves: ManagerLeaveType[];
  rejected_count: number;
  skipped: BulkLeaveSkippedItem[];
  skipped_count: number;
  email_failed_count?: number;
}

export interface BulkCancelLeavesResponseType {
  cancelled_leaves: EmployeeLeaveType[];
  cancelled_count: number;
  skipped: BulkLeaveSkippedItem[];
  skipped_count: number;
}

export type LeavesType = ManagerLeaveType;
