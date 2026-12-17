export const ROLE = {
  ADMIN: "SUPER_ADMIN",
  MANAGER: "MANAGER",
  EMPLOYEE: "EMPLOYEE",
};

export const LEAVE_TYPE = {
  SICK_LEAVE: "SICK_LEAVE",
  CASUAL_LEAVE: "CASUAL_LEAVE",
};

export const LEAVE_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  CANCELLED: "CANCELLED",
};

export const DEFAULT_CONSTRAINTS = {
  roles: [
    { value: ROLE.ADMIN, label: "Super Admin" },
    { value: ROLE.MANAGER, label: "Manager" },
    { value: ROLE.EMPLOYEE, label: "Employee" },
  ],
  assignable_roles: [
    { value: ROLE.MANAGER, label: "Manager" },
    { value: ROLE.EMPLOYEE, label: "Employee" },
  ],
  leave_types: [
    { value: LEAVE_TYPE.SICK_LEAVE, label: "Sick Leave" },
    { value: LEAVE_TYPE.CASUAL_LEAVE, label: "Casual Leave" },
  ],
  leave_statuses: [
    { value: LEAVE_STATUS.PENDING, label: "Pending" },
    { value: LEAVE_STATUS.APPROVED, label: "Approved" },
    { value: LEAVE_STATUS.REJECTED, label: "Rejected" },
    { value: LEAVE_STATUS.CANCELLED, label: "Cancelled" },
  ],
  user_statuses: [
    { value: "true", label: "Active" },
    { value: "false", label: "Inactive" },
  ],
  annual_leave_limit: 20,
  max_description_length: 500,
  max_rejection_reason_length: 500,
  allow_past_dates: false,
  pagination: {
    default_page_size: 10,
    max_page_size: 100,
    page_size_options: [1, 5, 10, 20],
  },
};
