from http import HTTPStatus
from django.db.models import Count, Q
from django.utils.decorators import method_decorator
from django.views import View
from accounts.decorators import ParseBodyToJson, role_required, token_required
from accounts.models import User
from accounts.utils import APIResponse
from leaves.forms import ApplyLeaveForm
from leaves.models import Leave
from leaves.services import ANNUAL_LEAVE_LIMIT, get_used_annual_leaves


@method_decorator([token_required(), role_required(User.Role.EMPLOYEE)], name="dispatch")
class ApplyLeaveView(View):
    def get(self, request):
        leaves = Leave.objects.filter(user_id=request.user).values(
            "id", "description", "leave_type", "start_date", "end_date", "duration", "status", "created_at").order_by("-created_at", "-start_date")

        return APIResponse.success(
            HTTPStatus.OK,
            "All leaves fetched successfully",
            {"leaves": list(leaves)},
        )

    @method_decorator(ParseBodyToJson())
    def post(self, request):
        data = request.parsed_body
        if not isinstance(data, dict):
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid request body")

        form = ApplyLeaveForm(data, user=request.user)
        if not form.is_valid():
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", form.errors)

        duration = (form.cleaned_data["end_date"] -
                    form.cleaned_data["start_date"]).days + 1

        leave = Leave(
            user_id=request.user,
            description=form.cleaned_data["description"],
            leave_type=form.cleaned_data["leave_type"],
            start_date=form.cleaned_data["start_date"],
            end_date=form.cleaned_data["end_date"],
            duration=duration,
            status=Leave.LeaveStatus.PENDING
        )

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
                "created_at": leave.created_at.isoformat(),
            }
        }
        return APIResponse.success(
            HTTPStatus.CREATED,
            "Leave applied successfully.",
            response_data,
        )


@method_decorator([token_required(), role_required(User.Role.EMPLOYEE)], name="dispatch")
class CancelLeaveView(View):
    def post(self, request, leave_id):
        try:
            leave = Leave.objects.get(id=leave_id)
        except Leave.DoesNotExist:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "Leave not found")

        if leave.user_id.id != request.user.id:
            return APIResponse.error(HTTPStatus.FORBIDDEN, "You can only cancel your own leave")

        if leave.status != Leave.LeaveStatus.PENDING:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Only pending leaves can be cancelled")

        leave.status = Leave.LeaveStatus.CANCELLED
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
                "created_at": leave.created_at.isoformat(),
            }
        }
        return APIResponse.success(
            HTTPStatus.OK,
            "Leave cancelled successfully.",
            response_data,
        )


@method_decorator([token_required(), role_required(User.Role.EMPLOYEE)], name="dispatch")
class EmployeeDashboardView(View):
    def get(self, request):
        used_leaves = get_used_annual_leaves(request.user)
        remaining_leave = max(0, ANNUAL_LEAVE_LIMIT - used_leaves)

        counts = Leave.objects.filter(user_id=request.user).aggregate(
            approved_leaves=Count(
                "id", filter=Q(status=Leave.LeaveStatus.APPROVED)),
            pending_leaves=Count(
                "id", filter=Q(status=Leave.LeaveStatus.PENDING)),
        )

        return APIResponse.success(
            HTTPStatus.OK,
            "Employee dashboard fetched successfully",
            {
                "remaining_leave": remaining_leave,
                "approved_leaves": counts["approved_leaves"],
                "pending_leaves": counts["pending_leaves"],
            },
        )
