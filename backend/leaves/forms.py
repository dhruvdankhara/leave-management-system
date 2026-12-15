from django import forms
from django.utils import timezone
from leaves.models import Leave
from django.db.models import Q, Sum


class ApplyLeaveForm(forms.Form):
    description = forms.CharField(
        max_length=500,
        required=True,
        error_messages={
            "required": "Description is required.",
            "max_length": "Description cannot exceed 500 characters.",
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

        if end_date and start_date:
            if end_date < start_date:
                self.add_error("end_date",
                               "End date cannot be earllier than start date.")

        leaves_count = Leave.objects.filter(
            Q(user_id=self.user) &
            Q(start_date__year=timezone.localdate().year) &
            Q(status=Leave.LeaveStatus.APPROVED)
        ).aggregate(Sum("duration")).get("duration__sum") or 0

        if leaves_count >= 20:
            self.add_error(
                "start_date", "You have already used your 20 annual leaves.")

        existing_leaves = Leave.objects.filter(
            Q(user_id=self.user) &
            Q(status=Leave.LeaveStatus.APPROVED) &
            Q(start_date__lte=end_date) &
            Q(end_date__gte=start_date)
        ).count()

        if existing_leaves > 0:
            self.add_error(
                "start_date", "You already have an approved leave in this date range.")

        return cleaned_data
