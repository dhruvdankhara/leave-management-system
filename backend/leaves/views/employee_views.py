from http import HTTPStatus
from django.db.models import Count, Q
from django.utils.decorators import method_decorator
from django.views import View
from accounts.decorators import ParseBodyToJson, role_required, token_required
from accounts.models import User
from accounts.utils import APIResponse, paginate_queryset, resolve_date_filters
from leaves.forms import ApplyLeaveForm
from leaves.models import Leave
from leaves.services import (
    ANNUAL_LEAVE_LIMIT,
    apply_leave_filters,
    get_used_annual_leaves,
    serialize_leave,
)


@method_decorator([token_required(), role_required(User.Role.EMPLOYEE)], name="dispatch")
class ApplyLeaveView(View):
    def get(self, request):
        leaves = Leave.objects.filter(
            user_id=request.user).select_related("reviewed_by")
        leaves, err = apply_leave_filters(leaves, request)
        if err:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, err)

        leaves = leaves.order_by("-created_at", "-start_date")  # type: ignore
        paginated_leaves, pagination = paginate_queryset(leaves, request)
        data = [serialize_leave(leave) for leave in paginated_leaves]

        return APIResponse.success(
            HTTPStatus.OK,
            "All leaves fetched successfully",
            {"leaves": data, "pagination": pagination},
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
                **serialize_leave(leave),
                "user_id": leave.user_id.pk,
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

        if leave.user_id.pk != request.user.id:
            return APIResponse.error(HTTPStatus.FORBIDDEN, "You can only cancel your own leave")

        if leave.status != Leave.LeaveStatus.PENDING:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Only pending leaves can be cancelled")

        leave.status = Leave.LeaveStatus.CANCELLED
        leave.save()

        response_data = {
            "leave": {
                **serialize_leave(leave),
                "user_id": leave.user_id.pk,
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
        date_ranges, resolved_year, _, err = resolve_date_filters(request)
        if err:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, err)

        used_leaves = get_used_annual_leaves(request.user, year=resolved_year)
        remaining_leave = max(0, ANNUAL_LEAVE_LIMIT - used_leaves)

        leaves = Leave.objects.filter(
            user_id=request.user).select_related("reviewed_by")
        for range_start, range_end in date_ranges:  # type: ignore
            if range_start:
                leaves = leaves.filter(end_date__gte=range_start)
            if range_end:
                leaves = leaves.filter(start_date__lte=range_end)

        counts = leaves.aggregate(
            total_leaves=Count("id"),
            approved_leaves=Count(
                "id", filter=Q(status=Leave.LeaveStatus.APPROVED)),
            pending_leaves=Count(
                "id", filter=Q(status=Leave.LeaveStatus.PENDING)),
            rejected_leaves=Count(
                "id", filter=Q(status=Leave.LeaveStatus.REJECTED)),
            cancelled_leaves=Count(
                "id", filter=Q(status=Leave.LeaveStatus.CANCELLED)),
        )

        recent_leaves = [
            serialize_leave(leave)
            for leave in leaves.order_by("-created_at", "-start_date")[:5]
        ]

        return APIResponse.success(
            HTTPStatus.OK,
            "Employee dashboard fetched successfully",
            {
                "remaining_leave": remaining_leave,
                "approved_leaves": counts["approved_leaves"],
                "pending_leaves": counts["pending_leaves"],
                "annual_leave_limit": ANNUAL_LEAVE_LIMIT,
                "used_leaves": used_leaves,
                "total_leaves": counts["total_leaves"],
                "rejected_leaves": counts["rejected_leaves"],
                "cancelled_leaves": counts["cancelled_leaves"],
                "recent_leaves": recent_leaves,
            },
        )
