from django.db.models import Q, Sum
from django.utils import timezone
from leaves.models import Leave

ANNUAL_LEAVE_LIMIT = 20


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
