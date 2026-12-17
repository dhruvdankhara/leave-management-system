from django import forms
from django.utils import timezone
from leaves.models import Leave
from leaves.services import (
    ANNUAL_LEAVE_LIMIT,
    MAX_DESCRIPTION_LENGTH,
    MAX_REJECTION_REASON_LENGTH,
    get_remaining_annual_leaves,
)
from django.db.models import Q


class ApplyLeaveForm(forms.Form):
    description = forms.CharField(
        max_length=MAX_DESCRIPTION_LENGTH,
        required=True,
        error_messages={
            "required": "Description is required.",
            "max_length": f"Description cannot exceed {MAX_DESCRIPTION_LENGTH} characters.",
        },
    )
    leave_type = forms.ChoiceField(
        choices=Leave.LeaveType.choices,
        required=True,
        error_messages={"required": "Leave type is required."},
    )
    start_date = forms.DateField(
        required=True,
        error_messages={"required": "Start date is required."},
        widget=forms.DateInput(attrs={"type": "date"}),
    )
    end_date = forms.DateField(
        required=True,
        error_messages={"required": "End date is required."},
        widget=forms.DateInput(attrs={"type": "date"}),
    )

    def __init__(self, *args, user=None):
        super().__init__(*args)
        self.user = user

    def clean_description(self):
        description = (self.cleaned_data.get("description") or "").strip()
        if not description:
            raise forms.ValidationError("Description is required.")
        return description

    def clean_start_date(self):
        start_date = self.cleaned_data.get("start_date")
        if start_date and start_date < timezone.localdate():
            raise forms.ValidationError("Start date cannot be in the past.")
        return start_date

    def clean_end_date(self):
        end_date = self.cleaned_data.get("end_date")
        if end_date and end_date < timezone.localdate():
            raise forms.ValidationError("End date cannot be in the past.")
        return end_date

    def clean(self):
        cleaned_data = super().clean()
        start_date = cleaned_data.get("start_date")
        end_date = cleaned_data.get("end_date")

        if not start_date or not end_date:
            return cleaned_data

        if end_date < start_date:
            self.add_error(
                "end_date", "End date cannot be earlier than start date."
            )
            return cleaned_data

        duration = (end_date - start_date).days + 1
        remaining_leaves = get_remaining_annual_leaves(
            self.user, year=start_date.year
        )

        if remaining_leaves == 0:
            self.add_error(
                "start_date",
                f"You have already used your {ANNUAL_LEAVE_LIMIT} annual leaves.",
            )
        elif duration > remaining_leaves:
            self.add_error(
                "start_date",
                f"You have only {remaining_leaves} annual leaves left.",
            )

        existing_leaves = Leave.objects.filter(
            Q(user_id=self.user)
            & Q(status=Leave.LeaveStatus.APPROVED)
            & Q(start_date__lte=end_date)
            & Q(end_date__gte=start_date)
        ).exists()

        if existing_leaves:
            self.add_error(
                "start_date",
                "You already have an approved leave in this date range.",
            )

        return cleaned_data


class RejectLeaveForm(forms.Form):
    rejection_reason = forms.CharField(
        max_length=MAX_REJECTION_REASON_LENGTH,
        required=True,
        error_messages={
            "required": "Rejection reason is required",
            "max_length": f"Rejection reason cannot exceed {MAX_REJECTION_REASON_LENGTH} characters",
        },
    )

    def clean_rejection_reason(self):
        rejection_reason = (self.cleaned_data.get("rejection_reason") or "").strip()
        if not rejection_reason:
            raise forms.ValidationError("Rejection reason is required")
        return rejection_reason
