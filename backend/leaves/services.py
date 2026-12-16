from django.db.models import Q, Sum
from django.utils import timezone
from accounts.utils import send_templated_email
from leaves.models import Leave

ANNUAL_LEAVE_LIMIT = 20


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


def send_leave_status_email(leave):
    if leave.status not in (Leave.LeaveStatus.APPROVED, Leave.LeaveStatus.REJECTED):
        raise ValueError(f"Unsupported leave status for email notification: {leave.status}")

    is_approved = leave.status == Leave.LeaveStatus.APPROVED
    status_label = leave.get_status_display()
    leave_type = leave.get_leave_type_display()
    employee_name = leave.user_id.name or "there"
    reviewer_name = leave.reviewed_by.name if leave.reviewed_by else "Manager"

    date_range = f"{format_leave_date(leave.start_date)} – {format_leave_date(leave.end_date)}"

    duration_label = "1 day" if leave.duration == 1 else f"{leave.duration} days"
    rejection_reason = (leave.rejection_reason or "").strip() if not is_approved else ""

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
