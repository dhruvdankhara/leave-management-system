from django import forms
from accounts.models import User


class AssignRoleForm(forms.Form):
    role = forms.ChoiceField(
        choices=[
            (User.Role.EMPLOYEE, User.Role.EMPLOYEE.label),
            (User.Role.MANAGER, User.Role.MANAGER.label),
        ],
        required=True,
        error_messages={
            "required": "Role is required",
            "invalid_choice": "Invalid role",
        },
    )
