from django.db.models import Q, Sum, Count
from django.utils import timezone
from accounts.utils import send_templated_email, resolve_date_filters
from leaves.models import Leave
from datetime import date

ANNUAL_LEAVE_LIMIT = 20
MAX_DESCRIPTION_LENGTH = 500
MAX_REJECTION_REASON_LENGTH = 500
ALLOW_PAST_DATES = False


def format_leave_date(value):
    return f"{value.day} {value:%b}, {value:%Y}"


def get_used_annual_leaves(user, year=None):
    target_year = year or timezone.localdate().year
    return (
        Leave.objects.filter(
            Q(user_id=user)
            & Q(start_date__year=target_year)
            & Q(status=Leave.LeaveStatus.APPROVED)
        )
        .aggregate(Sum("duration"))
        .get("duration__sum")
        or 0
    )


def get_remaining_annual_leaves(user, year=None):
    used_leaves = get_used_annual_leaves(user, year=year)
    return max(0, ANNUAL_LEAVE_LIMIT - used_leaves)


def get_user_leave_stats(user, year=None):
    target_year = year or timezone.localdate().year
    used_leaves = get_used_annual_leaves(user, year=target_year)
    remaining_leave = max(0, ANNUAL_LEAVE_LIMIT - used_leaves)

    counts = Leave.objects.filter(user_id=user).aggregate(
        total_leaves=Count("id"),
        approved_leaves=Count("id", filter=Q(
            status=Leave.LeaveStatus.APPROVED)),
        pending_leaves=Count("id", filter=Q(status=Leave.LeaveStatus.PENDING)),
        rejected_leaves=Count("id", filter=Q(
            status=Leave.LeaveStatus.REJECTED)),
        cancelled_leaves=Count("id", filter=Q(
            status=Leave.LeaveStatus.CANCELLED)),
    )

    return {
        "annual_leave_limit": ANNUAL_LEAVE_LIMIT,
        "used_leaves": used_leaves,
        "remaining_leave": remaining_leave,
        "total_leaves": counts["total_leaves"],
        "approved_leaves": counts["approved_leaves"],
        "pending_leaves": counts["pending_leaves"],
        "rejected_leaves": counts["rejected_leaves"],
        "cancelled_leaves": counts["cancelled_leaves"],
    }


def apply_leave_filters(queryset, request, allow_employee_filter=False, allow_user_search=False):
    status_filter = (request.GET.get("status") or "").strip().upper()
    if status_filter and status_filter != "ALL":
        if status_filter not in Leave.LeaveStatus.values:
            return None, "Invalid status filter"
        queryset = queryset.filter(status=status_filter)

    leave_type_filter = (request.GET.get("leave_type") or "").strip().upper()
    if leave_type_filter and leave_type_filter != "ALL":
        if leave_type_filter not in Leave.LeaveType.values:
            return None, "Invalid leave type filter"
        queryset = queryset.filter(leave_type=leave_type_filter)

    if allow_employee_filter:
        employee_id = (request.GET.get("employee_id") or "").strip()
        if employee_id and employee_id.upper() != "ALL":
            try:
                queryset = queryset.filter(user_id_id=int(employee_id))
            except ValueError:
                return None, "Invalid employee filter"

    search = (request.GET.get("search") or "").strip()
    if search:
        search_query = Q(description__icontains=search)
        if allow_user_search:
            search_query = (
                search_query
                | Q(user_id__name__icontains=search)
                | Q(user_id__email__icontains=search)
            )
        queryset = queryset.filter(search_query)

    date_ranges, _, _, err = resolve_date_filters(request)
    if err:
        return None, err

    for range_start, range_end in date_ranges:  # type: ignore
        if range_start:
            queryset = queryset.filter(end_date__gte=range_start)
        if range_end:
            queryset = queryset.filter(start_date__lte=range_end)

    return queryset, None


def serialize_leave(leave, include_user=False):
    data = {
        "id": leave.id,
        "description": leave.description,
        "leave_type": leave.leave_type,
        "start_date": leave.start_date.isoformat(),
        "end_date": leave.end_date.isoformat(),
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
        "reviewed_at": leave.reviewed_at.isoformat() if leave.reviewed_at else None,
        "created_at": leave.created_at.isoformat(),
        "updated_at": leave.updated_at.isoformat(),
    }

    if include_user:
        data["user"] = {
            "id": leave.user_id.id,
            "name": leave.user_id.name,
            "email": leave.user_id.email,
        }

    return data


def send_leave_status_email(leave):
    if leave.status not in (Leave.LeaveStatus.APPROVED, Leave.LeaveStatus.REJECTED):
        raise ValueError(
            f"Unsupported leave status for email notification: {leave.status}")

    is_approved = leave.status == Leave.LeaveStatus.APPROVED
    status_label = leave.get_status_display()
    leave_type = leave.get_leave_type_display()
    employee_name = leave.user_id.name or "there"
    reviewer_name = leave.reviewed_by.name if leave.reviewed_by else "Manager"

    date_range = f"{format_leave_date(leave.start_date)} – {format_leave_date(leave.end_date)}"

    duration_label = "1 day" if leave.duration == 1 else f"{leave.duration} days"
    rejection_reason = (
        leave.rejection_reason or "").strip() if not is_approved else ""

    lines = [
        f"Hi {employee_name},",
        "",
        f"Your {leave_type.lower()} request has been {status_label.lower()} by {reviewer_name}.",
        "",
        f"Leave type: {leave_type}",
        f"Dates: {date_range}",
        f"Duration: {duration_label}",
        f"Reviewed by: {reviewer_name}",
    ]
    if rejection_reason:
        lines.append(f"Reason: {rejection_reason}")

    send_templated_email(
        subject=f"Leave Request {status_label}",
        text_body="\n".join(lines),
        template_name="emails/leave_status.html",
        context={
            "is_approved": is_approved,
            "status_label": status_label,
            "employee_name": employee_name,
            "leave_type": leave_type,
            "date_range": date_range,
            "duration_label": duration_label,
            "reviewer_name": reviewer_name,
            "rejection_reason": rejection_reason,
        },
        recipient_list=[leave.user_id.email],
    )


def parse_leave_ids(raw_ids):
    if not isinstance(raw_ids, list) or len(raw_ids) == 0:
        return None, "Please select at least one leave request."

    parsed_ids = []
    seen = set()
    for item in raw_ids:
        if isinstance(item, bool) or not isinstance(item, int) or item <= 0:
            return None, "Invalid leave selection."
        if item not in seen:
            seen.add(item)
            parsed_ids.append(item)

    return parsed_ids, None


def format_bulk_skipped_item(leave, reason, include_details=True):
    item = {
        "id": leave.id,
        "reason": reason,
    }
    if include_details:
        item["employee_name"] = leave.user_id.name
        item["leave_type"] = leave.leave_type
        item["start_date"] = leave.start_date.isoformat()
        item["end_date"] = leave.end_date.isoformat()
    return item


def send_bulk_leave_status_emails(leaves):
    failed_count = 0
    for leave in leaves:
        try:
            send_leave_status_email(leave)
        except Exception:
            failed_count += 1
    return failed_count


def format_skipped_reason_line(item):
    if item.get("employee_name") and item.get("start_date") and item.get("end_date"):
        start = format_leave_date(date.fromisoformat(item["start_date"]))
        end = format_leave_date(date.fromisoformat(item["end_date"]))
        return f"{item['employee_name']} ({start} – {end}): {item['reason']}"
    return item["reason"]
