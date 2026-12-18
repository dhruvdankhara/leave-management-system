from django import forms
from accounts.models import User


class RegisterForm(forms.ModelForm):
    name = forms.CharField(max_length=100, required=True)
    email = forms.EmailField(required=True)
    password = forms.CharField(required=True)

    class Meta:
        model = User
        fields = ['name', 'email', 'password']

    def clean_email(self):
        email = (self.cleaned_data.get('email') or '').strip().lower()
        if not email:
            raise forms.ValidationError("Email is required")
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError("A user with this email already exists.")
        return email

    def clean_password(self):
        password = self.cleaned_data.get('password')
        if not password:
            raise forms.ValidationError("Password is required")
        return password


class UpdateProfileForm(forms.Form):
    name = forms.CharField(
        min_length=2,
        max_length=30,
        required=True,
        error_messages={
            "required": "Name is required",
            "min_length": "Name must be at least 2 characters",
            "max_length": "Name must be at most 30 characters",
        },
    )

    def clean_name(self):
        name = (self.cleaned_data.get("name") or "").strip()
        if not name:
            raise forms.ValidationError("Name is required")
        return name


class LoginForm(forms.Form):
    email = forms.EmailField(required=True)
    password = forms.CharField(required=True)

    def clean_email(self):
        email = (self.cleaned_data.get('email') or '').strip().lower()
        if not email:
            raise forms.ValidationError("Email is required")
        return email

    def clean_password(self):
        password = self.cleaned_data.get('password')
        if not password:
            raise forms.ValidationError("Password is required")
        return password


class ForgotPasswordForm(forms.Form):
    email = forms.EmailField(
        required=True,
        error_messages={
            "required": "Email is required",
            "invalid": "Enter a valid email address",
        },
    )

    def clean_email(self):
        email = (self.cleaned_data.get("email") or "").strip().lower()
        if not email:
            raise forms.ValidationError("Email is required")
        return email


class VerifyOtpForm(forms.Form):
    email = forms.EmailField(
        required=True,
        error_messages={
            "required": "Email is required",
            "invalid": "Enter a valid email address",
        },
    )
    otp = forms.CharField(
        required=True,
        error_messages={"required": "OTP is required"},
    )

    def clean_email(self):
        email = (self.cleaned_data.get("email") or "").strip().lower()
        if not email:
            raise forms.ValidationError("Email is required")
        return email

    def clean_otp(self):
        otp = str(self.cleaned_data.get("otp") or "").strip()
        if not otp.isdigit() or len(otp) != 6:
            raise forms.ValidationError("OTP must be a 6-digit number")
        return otp


class ResetPasswordForm(forms.Form):
    token = forms.CharField(
        required=True,
        error_messages={"required": "Token is required"},
    )
    new_password = forms.CharField(
        required=True,
        error_messages={"required": "New password is required"},
    )

    def clean_token(self):
        token = (self.cleaned_data.get("token") or "").strip()
        if not token:
            raise forms.ValidationError("Token is required")
        return token

    def clean_new_password(self):
        new_password = self.cleaned_data.get("new_password")
        if not new_password or not str(new_password).strip():
            raise forms.ValidationError("New password is required")
        return new_password
