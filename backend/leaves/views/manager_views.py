from http import HTTPStatus
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views import View
from accounts.decorators import ParseBodyToJson, role_required, token_required
from accounts.models import User
from accounts.utils import APIResponse
from leaves.models import Leave
from django.db.models import Count, Q


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class ManagerLeavesView(View):
    def get(self, request):
        leaves = Leave.objects.select_related("user_id", "reviewed_by").all()

        data = [
            {
                "id": leave.id, # type: ignore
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
            for leave in leaves
        ]
        
        return APIResponse.success(
            HTTPStatus.OK,
            "All leaves fetched successfully",
            {"leaves": data},
        )


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class ApproveLeavesView(View):
    def post(self, request, leave_id):
        try:
            leave = Leave.objects.get(id=leave_id)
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

        leave.status = Leave.LeaveStatus.APPROVED
        leave.reviewed_by = request.user
        leave.reviewed_at = timezone.now()
        leave.save()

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
        rejection_reason = data.get("rejection_reason", "").strip()

        if not rejection_reason:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Rejection reason is required")

        try:
            leave = Leave.objects.get(id=leave_id)
        except Leave.DoesNotExist:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "Leave not found")

        if leave.status != Leave.LeaveStatus.PENDING:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Leave is not pending")

        leave.status = Leave.LeaveStatus.REJECTED
        leave.reviewed_by = request.user
        leave.reviewed_at = timezone.now()
        leave.rejection_reason = rejection_reason
        leave.save()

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
