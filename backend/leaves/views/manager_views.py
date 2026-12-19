from http import HTTPStatus
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views import View
from accounts.decorators import ParseBodyToJson, role_required, token_required
from accounts.models import User
from accounts.utils import APIResponse, paginate_queryset, apply_user_filters,  resolve_date_filters
from leaves.forms import RejectLeaveForm
from leaves.models import Leave
from django.db.models import Count, Q
from leaves.services import (
    format_bulk_skipped_item,
    format_skipped_reason_line,
    get_remaining_annual_leaves,
    get_user_leave_stats,
    parse_leave_ids,
    send_bulk_leave_status_emails,
    send_leave_status_email,
    apply_leave_filters,
    serialize_leave,
)
from django.db import transaction


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class ManagerLeavesView(View):
    def get(self, request):
        leaves = Leave.objects.select_related("user_id", "reviewed_by").all()
        leaves, err = apply_leave_filters(
            leaves,
            request,
            allow_employee_filter=True,
            allow_user_search=True,
        )
        if err:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, err)

        leaves = leaves.order_by("-start_date", "-created_at")  # type: ignore
        paginated_leaves, pagination = paginate_queryset(leaves, request)
        data = [serialize_leave(leave, include_user=True)
                for leave in paginated_leaves]

        return APIResponse.success(
            HTTPStatus.OK,
            "All leaves fetched successfully",
            {"leaves": data, "pagination": pagination},
        )


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class BulkApproveLeavesView(View):
    @method_decorator(ParseBodyToJson())
    def post(self, request):
        data = request.parsed_body
        leave_ids, err = parse_leave_ids(data.get("leave_ids"))
        if err:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, err, {"leave_ids": [err]})

        approved_leaves = []
        leaves_to_notify = []
        skipped = []
        now = timezone.now()

        with transaction.atomic():
            leaves = list(
                Leave.objects.select_for_update(of=("self",))
                .select_related("user_id", "reviewed_by")
                .filter(id__in=leave_ids)
                .order_by("start_date", "created_at", "id")
            )
            if not leaves:
                return APIResponse.error(
                    HTTPStatus.NOT_FOUND, "No matching leave requests found."
                )

            found_ids = {leave.pk for leave in leaves}
            for missing_id in leave_ids:  # type: ignore
                if missing_id not in found_ids:
                    skipped.append(
                        {"id": missing_id, "reason": "Leave request not found."}
                    )

            for leave in leaves:
                if leave.status != Leave.LeaveStatus.PENDING:
                    skipped.append(
                        format_bulk_skipped_item(
                            leave, "Leave is not pending.")
                    )
                    continue

                has_overlap = (
                    Leave.objects.filter(
                        Q(user_id=leave.user_id)
                        & Q(status=Leave.LeaveStatus.APPROVED)
                        & Q(start_date__lte=leave.end_date)
                        & Q(end_date__gte=leave.start_date)
                    )
                    .exclude(id=leave.pk)
                    .exists()
                )
                if has_overlap:
                    skipped.append(
                        format_bulk_skipped_item(
                            leave,
                            "Already has an approved leave in this date range.",
                        )
                    )
                    continue

                remaining_leaves = get_remaining_annual_leaves(
                    leave.user_id, year=leave.start_date.year
                )
                if leave.duration > remaining_leaves:
                    skipped.append(
                        format_bulk_skipped_item(
                            leave,
                            f"Employee only has {remaining_leaves} annual leaves left.",
                        )
                    )
                    continue

                leave.status = Leave.LeaveStatus.APPROVED
                leave.reviewed_by = request.user
                leave.reviewed_at = now
                leave.save()
                leaves_to_notify.append(leave)
                approved_leaves.append(
                    serialize_leave(leave, include_user=True))

        if not approved_leaves:
            return APIResponse.error(
                HTTPStatus.BAD_REQUEST,
                "No selected leaves could be approved.",
                {"skipped": [format_skipped_reason_line(
                    item) for item in skipped]},
            )

        email_failed_count = send_bulk_leave_status_emails(leaves_to_notify)
        approved_count = len(approved_leaves)
        skipped_count = len(skipped)
        message = f"{approved_count} leaves approved successfully."
        if skipped_count:
            message = f"{approved_count} leaves approved. {skipped_count} skipped."
        if email_failed_count:
            message = (
                f"{message} ({email_failed_count} notification emails failed to send.)"
            )

        return APIResponse.success(
            HTTPStatus.OK,
            message,
            {
                "approved_leaves": approved_leaves,
                "approved_count": approved_count,
                "skipped": skipped,
                "skipped_count": skipped_count,
                "email_failed_count": email_failed_count,
            },
        )


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class BulkRejectLeavesView(View):
    @method_decorator(ParseBodyToJson())
    def post(self, request):
        data = request.parsed_body
        leave_ids, id_err = parse_leave_ids(data.get("leave_ids"))
        form = RejectLeaveForm(data)

        errors = {}
        if id_err:
            errors["leave_ids"] = [id_err]
        if not form.is_valid():
            errors.update(form.errors)
        if errors:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", errors)

        rejection_reason = form.cleaned_data["rejection_reason"]
        rejected_leaves = []
        leaves_to_notify = []
        skipped = []
        now = timezone.now()

        with transaction.atomic():
            leaves = list(
                Leave.objects.select_for_update(of=("self",))
                .select_related("user_id", "reviewed_by")
                .filter(id__in=leave_ids)
                .order_by("start_date", "created_at", "id")
            )
            if not leaves:
                return APIResponse.error(
                    HTTPStatus.NOT_FOUND, "No matching leave requests found."
                )

            found_ids = {leave.pk for leave in leaves}
            for missing_id in leave_ids:  # type: ignore
                if missing_id not in found_ids:
                    skipped.append(
                        {"id": missing_id, "reason": "Leave request not found."}
                    )

            for leave in leaves:
                if leave.status != Leave.LeaveStatus.PENDING:
                    skipped.append(
                        format_bulk_skipped_item(
                            leave, "Leave is not pending.")
                    )
                    continue

                leave.status = Leave.LeaveStatus.REJECTED
                leave.reviewed_by = request.user
                leave.reviewed_at = now
                leave.rejection_reason = rejection_reason
                leave.save()
                leaves_to_notify.append(leave)
                rejected_leaves.append(
                    serialize_leave(leave, include_user=True))

        if not rejected_leaves:
            return APIResponse.error(
                HTTPStatus.BAD_REQUEST,
                "No selected leaves could be rejected.",
                {"skipped": [format_skipped_reason_line(
                    item) for item in skipped]},
            )

        email_failed_count = send_bulk_leave_status_emails(leaves_to_notify)
        rejected_count = len(rejected_leaves)
        skipped_count = len(skipped)
        message = f"{rejected_count} leaves rejected successfully."
        if skipped_count:
            message = f"{rejected_count} leaves rejected. {skipped_count} skipped."
        if email_failed_count:
            message = (
                f"{message} ({email_failed_count} notification emails failed to send.)"
            )

        return APIResponse.success(
            HTTPStatus.OK,
            message,
            {
                "rejected_leaves": rejected_leaves,
                "rejected_count": rejected_count,
                "skipped": skipped,
                "skipped_count": skipped_count,
                "email_failed_count": email_failed_count,
            },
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
                "id": leave.pk,
                "user_id": leave.user_id.pk,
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
                "id": leave.pk,
                "user_id": leave.user_id.pk,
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
        date_ranges, _, _, err = resolve_date_filters(request)
        if err:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, err)

        today = timezone.localdate()
        leaves = Leave.objects.select_related("user_id", "reviewed_by").all()

        for range_start, range_end in date_ranges:  # type: ignore
            if range_start:
                leaves = leaves.filter(end_date__gte=range_start)
            if range_end:
                leaves = leaves.filter(start_date__lte=range_end)

        counts = leaves.aggregate(
            total_leaves=Count("id"),
            pending_requests=Count(
                "id", filter=Q(status=Leave.LeaveStatus.PENDING)),
            approved_leaves=Count(
                "id", filter=Q(status=Leave.LeaveStatus.APPROVED)),
            rejected_leaves=Count(
                "id", filter=Q(status=Leave.LeaveStatus.REJECTED)),
            approved_today=Count(
                "id",
                filter=Q(
                    status=Leave.LeaveStatus.APPROVED,
                    reviewed_at__date=today,
                ),
            ),
        )
        employee_counts = User.objects.filter(role=User.Role.EMPLOYEE).aggregate(
            total_employees=Count("id"),
            active_employees=Count("id", filter=Q(is_active=True)),
        )

        recent_pending_leaves = [
            serialize_leave(leave, include_user=True)
            for leave in leaves.filter(status=Leave.LeaveStatus.PENDING).order_by("-created_at")[:5]
        ]

        return APIResponse.success(
            HTTPStatus.OK,
            "Manager dashboard fetched successfully",
            {
                "pending_requests": counts["pending_requests"],
                "approved_today": counts["approved_today"],
                "total_employees": employee_counts["total_employees"],
                "approved_leaves": counts["approved_leaves"],
                "rejected_leaves": counts["rejected_leaves"],
                "total_leaves": counts["total_leaves"],
                "active_employees": employee_counts["active_employees"],
                "recent_pending_leaves": recent_pending_leaves,
            },
        )


@method_decorator([token_required(), role_required(User.Role.MANAGER)], name="dispatch")
class ManagerEmployeesView(View):
    def get(self, request):
        employees = User.objects.filter(role=User.Role.EMPLOYEE)
        employees, err = apply_user_filters(employees, request)
        if err:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, err)

        employees = employees.values(  # type: ignore
            "id", "name", "email", "is_active", "created_at"
        ).order_by("id")

        if request.GET.get("all", "").strip().lower() == "true":
            return APIResponse.success(
                HTTPStatus.OK,
                "Employees fetched successfully",
                {"employees": list(employees), "pagination": None},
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

        _, resolved_year, _, date_err = resolve_date_filters(request)
        if date_err:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, date_err)

        stats = get_user_leave_stats(employee, year=resolved_year)

        leaves = (
            Leave.objects.filter(user_id=employee)
            .select_related("reviewed_by")
        )
        leaves, err = apply_leave_filters(leaves, request)
        if err:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, err)

        leaves = leaves.order_by("-start_date", "-created_at")  # type: ignore
        paginated_leaves, pagination = paginate_queryset(leaves, request)
        leave_data = [serialize_leave(leave) for leave in paginated_leaves]

        return APIResponse.success(
            HTTPStatus.OK,
            "Employee leave statistics fetched successfully",
            {
                "employee": {
                    "id": employee.pk,
                    "name": employee.name,
                    "email": employee.email,
                    "is_active": employee.is_active,
                    "created_at": employee.created_at,
                },
                "stats": stats,
                "leaves": leave_data,
                "pagination": pagination,
            },
        )
