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

export interface RegisterApiResponseType {
  user: {
    email: string;
    name: string;
    role: string;
    is_active: boolean;
  };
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

export interface AssignRoleResponseType {
  id: number;
  role: AssignableRoleType | string;
}

export interface EmployeeLeaveType {
  id: number;
  description: string;
  leave_type: LeaveType | string;
  start_date: string;
  end_date: string;
  duration: number;
  status: LeaveStatus | string;
  created_at: string;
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
  remaining_leave: number;
  approved_leaves: number;
  pending_leaves: number;
}

export interface ManagerDashboardType {
  pending_requests: number;
  approved_today: number;
  total_employees: number;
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
  pagination: PaginationMeta;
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
  stats: {
    annual_leave_limit: number;
    used_leaves: number;
    remaining_leave: number;
    approved_leaves: number;
    pending_leaves: number;
    rejected_leaves: number;
  };
  leaves: ManagerEmployeeLeaveType[];
  pagination: PaginationMeta;
}

export type LeavesType = ManagerLeaveType;
