from django.db import models


class Leave(models.Model):
    class LeaveType(models.TextChoices):
        SICK_LEAVE = 'SICK_LEAVE', 'Sick Leave'
        CASUAL_LEAVE = 'CASUAL_LEAVE', 'Casual Leave'

    class LeaveStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'
        CANCELLED = 'CANCELLED', 'Cancelled'

    user_id = models.ForeignKey('accounts.User', on_delete=models.CASCADE)
    description = models.TextField(max_length=500)
    leave_type = models.CharField(
        max_length=20,
        choices=LeaveType.choices,
    )
    start_date = models.DateField()
    end_date = models.DateField()
    duration = models.PositiveIntegerField()
    status = models.CharField(
        max_length=20,
        choices=LeaveStatus.choices,
        default=LeaveStatus.PENDING,
    )
    rejection_reason = models.TextField(blank=True, null=True)
    reviewed_by = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL, blank=True, null=True, related_name='reviewed_leaves')
    reviewed_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
