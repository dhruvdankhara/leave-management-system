from http import HTTPStatus
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views import View
from accounts.decorators import ParseBodyToJson, role_required, token_required
from accounts.models import User
from accounts.utils import APIResponse, paginate_queryset
from leaves.forms import RejectLeaveForm
from leaves.models import Leave
from django.db.models import Count, Q
from leaves.services import (
    ANNUAL_LEAVE_LIMIT,
    get_remaining_annual_leaves,
    get_used_annual_leaves,
    send_leave_status_email,
)


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class ManagerLeavesView(View):
    def get(self, request):
        status_filter = request.GET.get("status", "").strip().upper()
        leaves = Leave.objects.select_related("user_id", "reviewed_by").all()

        if status_filter and status_filter != "ALL":
            if status_filter not in Leave.LeaveStatus.values:
                return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid status filter")
            leaves = leaves.filter(status=status_filter)

        leaves = leaves.order_by("-start_date", "-created_at")
        paginated_leaves, pagination = paginate_queryset(leaves, request)

        data = [
            {
                "id": leave.id,  # type: ignore
                "user": {
                    "id": leave.user_id.id,
                    "name": leave.user_id.name,
                    "email": leave.user_id.email,
                },
                "description": leave.description,
                "leave_type": leave.leave_type,
                "start_date": leave.start_date,
                "end_date": leave.end_date,
                "duration": leave.duration,
                "status": leave.status,
                "rejection_reason": leave.rejection_reason,
                "reviewed_by": (
                    {
                        "id": leave.reviewed_by.id,
                        "name": leave.reviewed_by.name,
                    }
                    if leave.reviewed_by
                    else None
                ),
                "reviewed_at": leave.reviewed_at,
                "created_at": leave.created_at,
                "updated_at": leave.updated_at,
            }
            for leave in paginated_leaves
        ]

        return APIResponse.success(
            HTTPStatus.OK,
            "All leaves fetched successfully",
            {"leaves": data, "pagination": pagination},
        )


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class ApproveLeavesView(View):
    def post(self, request, leave_id):
        try:
            leave = Leave.objects.select_related("user_id").get(id=leave_id)
        except Leave.DoesNotExist:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "Leave not found")

        if leave.status != Leave.LeaveStatus.PENDING:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Leave is not pending")

        existed_approved_leaves = Leave.objects.filter(
            Q(user_id=leave.user_id) &
            Q(status=Leave.LeaveStatus.APPROVED) &
            Q(start_date__lte=leave.end_date) &
            Q(end_date__gte=leave.start_date)
        ).count()

        if existed_approved_leaves > 0:
            return APIResponse.error(
                HTTPStatus.BAD_REQUEST, "Thier is already an approved leave in this date range.")

        remaining_leaves = get_remaining_annual_leaves(
            leave.user_id, year=leave.start_date.year
        )
        if leave.duration > remaining_leaves:
            return APIResponse.error(
                HTTPStatus.BAD_REQUEST,
                f"Employee only has {remaining_leaves} annual leaves left.",
            )

        leave.status = Leave.LeaveStatus.APPROVED
        leave.reviewed_by = request.user
        leave.reviewed_at = timezone.now()
        leave.save()
        send_leave_status_email(leave)

        response_data = {
            "leave": {
                "id": leave.id,  # type: ignore
                "user_id": leave.user_id.id,
                "description": leave.description,
                "leave_type": leave.leave_type,
                "start_date": leave.start_date.isoformat(),
                "end_date": leave.end_date.isoformat(),
                "duration": leave.duration,
                "status": leave.status,
                "reviewed_by": leave.reviewed_by.id,  # type: ignore
                "reviewed_at": leave.reviewed_at.isoformat(),  # type: ignore
                "created_at": leave.created_at.isoformat(),
            }
        }

        return APIResponse.success(
            HTTPStatus.OK,
            "Leave approved successfully",
            response_data
        )


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class RejectLeaveView(View):

    @method_decorator(ParseBodyToJson())
    def post(self, request, leave_id):
        data = request.parsed_body
        form = RejectLeaveForm(data)

        if not form.is_valid():
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", form.errors)

        rejection_reason = form.cleaned_data["rejection_reason"]

        try:
            leave = Leave.objects.select_related("user_id").get(id=leave_id)
        except Leave.DoesNotExist:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "Leave not found")

        if leave.status != Leave.LeaveStatus.PENDING:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Leave is not pending")

        leave.status = Leave.LeaveStatus.REJECTED
        leave.reviewed_by = request.user
        leave.reviewed_at = timezone.now()
        leave.rejection_reason = rejection_reason
        leave.save()
        send_leave_status_email(leave)

        response_data = {
            "leave": {
                "id": leave.id,  # type: ignore
                "user_id": leave.user_id.id,
                "description": leave.description,
                "leave_type": leave.leave_type,
                "start_date": leave.start_date.isoformat(),
                "end_date": leave.end_date.isoformat(),
                "duration": leave.duration,
                "status": leave.status,
                "reviewed_by": leave.reviewed_by.id,  # type: ignore
                "reviewed_at": leave.reviewed_at.isoformat(),  # type: ignore
                "rejection_reason": leave.rejection_reason,
                "created_at": leave.created_at.isoformat(),
            }
        }

        return APIResponse.success(
            HTTPStatus.OK,
            "Leave rejected successfully",
            response_data
        )


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class ManagerDashboardView(View):
    def get(self, request):
        today = timezone.localdate()

        counts = Leave.objects.aggregate(
            pending_requests=Count(
                "id", filter=Q(status=Leave.LeaveStatus.PENDING)),
            approved_today=Count(
                "id",
                filter=Q(
                    status=Leave.LeaveStatus.APPROVED,
                    reviewed_at__date=today,
                ),
            ),
        )
        total_employees = User.objects.filter(role=User.Role.EMPLOYEE).count()

        return APIResponse.success(
            HTTPStatus.OK,
            "Manager dashboard fetched successfully",
            {
                "pending_requests": counts["pending_requests"],
                "approved_today": counts["approved_today"],
                "total_employees": total_employees,
            },
        )


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class ManagerEmployeesView(View):
    def get(self, request):
        employees = (
            User.objects.filter(role=User.Role.EMPLOYEE)
            .values("id", "name", "email", "is_active", "created_at")
            .order_by("id")
        )
        paginated_employees, pagination = paginate_queryset(employees, request)
        return APIResponse.success(
            HTTPStatus.OK,
            "Employees fetched successfully",
            {"employees": list(paginated_employees), "pagination": pagination},
        )


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class ManagerEmployeeStatsView(View):
    def get(self, request, employee_id):
        try:
            employee = User.objects.get(
                id=employee_id, role=User.Role.EMPLOYEE)
        except User.DoesNotExist:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "Employee not found")

        used_leaves = get_used_annual_leaves(employee)
        remaining_leave = max(0, ANNUAL_LEAVE_LIMIT - used_leaves)

        counts = Leave.objects.filter(user_id=employee).aggregate(
            approved_leaves=Count("id", filter=Q(
                status=Leave.LeaveStatus.APPROVED)),
            pending_leaves=Count("id", filter=Q(
                status=Leave.LeaveStatus.PENDING)),
            rejected_leaves=Count("id", filter=Q(
                status=Leave.LeaveStatus.REJECTED)),
        )

        leaves = (
            Leave.objects.filter(user_id=employee)
            .select_related("reviewed_by")
            .order_by("-start_date", "-created_at")
        )
        paginated_leaves, pagination = paginate_queryset(leaves, request)

        leave_data = [
            {
                "id": leave.id,  # type: ignore
                "description": leave.description,
                "leave_type": leave.leave_type,
                "start_date": leave.start_date,
                "end_date": leave.end_date,
                "duration": leave.duration,
                "status": leave.status,
                "rejection_reason": leave.rejection_reason,
                "reviewed_by": (
                    {
                        "id": leave.reviewed_by.id,
                        "name": leave.reviewed_by.name,
                    }
                    if leave.reviewed_by
                    else None
                ),
                "reviewed_at": leave.reviewed_at,
                "created_at": leave.created_at,
            }
            for leave in paginated_leaves
        ]

        return APIResponse.success(
            HTTPStatus.OK,
            "Employee leave statistics fetched successfully",
            {
                "employee": {
                    "id": employee.id,  # type: ignore
                    "name": employee.name,
                    "email": employee.email,
                    "is_active": employee.is_active,
                    "created_at": employee.created_at,
                },
                "stats": {
                    "annual_leave_limit": ANNUAL_LEAVE_LIMIT,
                    "used_leaves": used_leaves,
                    "remaining_leave": remaining_leave,
                    "approved_leaves": counts["approved_leaves"],
                    "pending_leaves": counts["pending_leaves"],
                    "rejected_leaves": counts["rejected_leaves"],
                },
                "leaves": leave_data,
                "pagination": pagination,
            },
        )
