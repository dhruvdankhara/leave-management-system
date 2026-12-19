from datetime import timedelta
from http import HTTPStatus
from accounts.forms import (
    ForgotPasswordForm,
    LoginForm,
    RegisterForm,
    ResetPasswordForm,
    UpdateProfileForm,
    VerifyOtpForm,
)
from accounts.models import User, Otp, PasswordResetToken
import random
from accounts.utils import (
    APIResponse,
    DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE,
    OTP_EXPIRY_MINUTES,
    PAGE_SIZE_OPTIONS,
    decode_jwt_token,
    generate_jwt_token,
    send_otp_email,
)
import jwt
from django.contrib.auth import get_user_model
from django.utils import timezone
from accounts.decorators import token_required, ParseBodyToJson
from django.views import View
from django.utils.decorators import method_decorator
from leaves.models import Leave
from leaves.services import (
    ALLOW_PAST_DATES,
    ANNUAL_LEAVE_LIMIT,
    MAX_DESCRIPTION_LENGTH,
    MAX_REJECTION_REASON_LENGTH,
)


def choices_to_list(choices):
    return [{"value": value, "label": label} for value, label in choices]


class ConstraintsView(View):
    def get(self, request):
        assignable_roles = [
            choice
            for choice in User.Role.choices
            if choice[0] != User.Role.SUPER_ADMIN
        ]
        data = {
            "roles": choices_to_list(User.Role.choices),
            "assignable_roles": choices_to_list(assignable_roles),
            "leave_types": choices_to_list(Leave.LeaveType.choices),
            "leave_statuses": choices_to_list(Leave.LeaveStatus.choices),
            "user_statuses": [
                {"value": "true", "label": "Active"},
                {"value": "false", "label": "Inactive"},
            ],
            "annual_leave_limit": ANNUAL_LEAVE_LIMIT,
            "max_description_length": MAX_DESCRIPTION_LENGTH,
            "max_rejection_reason_length": MAX_REJECTION_REASON_LENGTH,
            "allow_past_dates": ALLOW_PAST_DATES,
            "pagination": {
                "default_page_size": DEFAULT_PAGE_SIZE,
                "max_page_size": MAX_PAGE_SIZE,
                "page_size_options": PAGE_SIZE_OPTIONS,
            },
        }
        return APIResponse.success(
            HTTPStatus.OK,
            "Constraints fetched successfully",
            data,
        )


@method_decorator(ParseBodyToJson(), name="dispatch")
class Register(View):
    def post(self, request):
        data = request.parsed_body
        form = RegisterForm(data)

        if not form.is_valid():
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", form.errors)

        user = form.save(commit=False)
        user.set_password(form.cleaned_data.get('password'))
        user.save()

        token = generate_jwt_token({"email": str(user.email)})

        response = APIResponse.success(
            HTTPStatus.OK, "Register & Login successful", {"token": token,
                                                           "user": {
                                                               "id": user.pk,
                                                               "email": user.email,
                                                               "name": user.name,
                                                               "role": user.role,
                                                               "is_active": user.is_active,
                                                           }}
        )
        response.set_cookie(key="token", value=token,
                            httponly=True, samesite="Strict")
        return response


@method_decorator(ParseBodyToJson(), name="dispatch")
class Login(View):
    def post(self, request):
        data = request.parsed_body
        form = LoginForm(data)

        if not form.is_valid():
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", form.errors)

        email = form.cleaned_data.get("email")
        password = form.cleaned_data.get("password")

        UserModel = get_user_model()

        try:
            user = UserModel.objects.get(email__iexact=email)
        except UserModel.DoesNotExist:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid email or password.")

        is_correct = user.check_password(str(password))

        if not is_correct:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid email or password.")

        if not user.is_active:
            return APIResponse.error(HTTPStatus.FORBIDDEN, "User account is inactive.")

        token = generate_jwt_token({"email": str(email)})

        response = APIResponse.success(
            HTTPStatus.OK, "Login successful", {"token": token, "user": {
                "id": user.pk,
                "name": user.name,  # type: ignore
                "email": user.email,
                "role": user.role,  # type: ignore
                "is_active": user.is_active,
            }})
        response.set_cookie(key="token", value=token,
                            httponly=True, samesite="Strict")
        return response


@method_decorator(token_required(), name="dispatch")
class UserDetails(View):
    def get(self, request):
        user = request.user
        return APIResponse.success(HTTPStatus.OK, "User details", {"user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "is_active": user.is_active,
        }})


@method_decorator(token_required(), name="dispatch")
class Logout(View):
    def post(self, request):
        response = APIResponse.success(HTTPStatus.OK, "Logout successful")
        response.delete_cookie("token")
        return response


@method_decorator([token_required(), ParseBodyToJson()], name="dispatch")
class EditProfile(View):
    def post(self, request):
        data = request.parsed_body
        form = UpdateProfileForm(data)

        if not form.is_valid():
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", form.errors)

        user = request.user
        user.name = form.cleaned_data["name"]
        user.save()

        return APIResponse.success(
            HTTPStatus.OK,
            "Profile updated successfully",
            {
                "user": {
                    "id": user.pk,
                    "email": user.email,
                    "name": user.name,
                    "role": user.role,
                    "is_active": user.is_active,
                }
            },
        )


@method_decorator(ParseBodyToJson(), name="dispatch")
class ForgotPassword(View):
    def post(self, request):
        data = request.parsed_body
        form = ForgotPasswordForm(data)

        if not form.is_valid():
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", form.errors)

        email = form.cleaned_data["email"]

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "User not found")

        otp = random.randint(100000, 999999)
        Otp.objects.update_or_create(
            user=user,
            defaults={"otp": otp},
        )
        print(f"OTP for {user.email} is {otp}")

        send_otp_email(user, otp)

        return APIResponse.success(HTTPStatus.OK, "OTP sent to email.")


@method_decorator(ParseBodyToJson(), name="dispatch")
class VerifyForgotPasswordOtp(View):
    def post(self, request):
        data = request.parsed_body
        form = VerifyOtpForm(data)

        if not form.is_valid():
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", form.errors)

        email = form.cleaned_data["email"]
        otp = form.cleaned_data["otp"]

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "User not found")

        try:
            otp_obj = Otp.objects.order_by('-created_at').get(user=user)
        except Otp.DoesNotExist:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "User has no OTP")

        if timezone.now() - otp_obj.created_at > timedelta(minutes=OTP_EXPIRY_MINUTES):
            otp_obj.delete()
            return APIResponse.error(
                HTTPStatus.BAD_REQUEST,
                "OTP has expired. Please request a new one.",
            )

        if otp_obj.otp != otp:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid OTP")

        otp_obj.delete()

        token = generate_jwt_token(
            {"email": str(email)}, token_type="password_reset")
        PasswordResetToken.objects.update_or_create(
            user=user, defaults={"token": token})

        return APIResponse.success(HTTPStatus.OK, "OTP verified successfully.", {"token": token})


@method_decorator(ParseBodyToJson(), name="dispatch")
class ResetPassword(View):
    def post(self, request):
        data = request.parsed_body
        form = ResetPasswordForm(data)

        if not form.is_valid():
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", form.errors)

        token = form.cleaned_data["token"]
        new_password = form.cleaned_data["new_password"]

        try:
            decode_jwt_token(token, expected_type="password_reset")
            reset_token = PasswordResetToken.objects.get(token=token)
            user = reset_token.user
            user.set_password(new_password)
            user.save()
            reset_token.delete()

            return APIResponse.success(HTTPStatus.OK, "Password reset successful.")
        except (jwt.InvalidTokenError, PasswordResetToken.DoesNotExist):
            return APIResponse.error(HTTPStatus.NOT_FOUND, "Invalid or expired token.")
