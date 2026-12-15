from http import HTTPStatus
import json
from accounts.forms import RegisterForm, LoginForm
from accounts.models import User, Otp, PasswordResetToken
import random
from accounts.utils import send_otp_email, generate_jwt_token, decode_jwt_token, APIResponse
import jwt
from django.contrib.auth import get_user_model
from accounts.decorators import token_required, ParseBodyToJson
from django.views import View
from django.utils.decorators import method_decorator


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

        response_data = {
            "user": {
                "email": user.email,
                "name": user.name,
                "role": user.role,
                "is_active": user.is_active,
            }
        }

        return APIResponse.success(HTTPStatus.CREATED, "User registered successfully.",  response_data)


@method_decorator(ParseBodyToJson(), name="dispatch")
class Login(View):
    def post(self, request):
        data = request.parsed_body
        form = LoginForm(data)

        if not form.is_valid():
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid data", form.errors)

        email = form.cleaned_data.get("email")
        password = form.cleaned_data.get("password")

        User = get_user_model()

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid email or password.")

        is_correct = user.check_password(str(password))

        if not is_correct:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid email or password.")

        token = generate_jwt_token({"email": str(email)})

        response = APIResponse.success(
            HTTPStatus.OK, "Login successful", {"token": token, "user": {
                "id": user.id, # type: ignore
                "name": user.name, # type: ignore
                "email": user.email,
                "role": user.role # type: ignore
            }})
        response.set_cookie(key="token", value=token,  # type: ignore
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


@method_decorator(ParseBodyToJson(), name="dispatch")
class ForgotPassword(View):
    def post(self, request):
        data = request.parsed_body
        email = data.get("email")

        if not email:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Email is required")

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "User not found")

        otp = random.randint(100000, 999999)
        Otp.objects.update_or_create(user=user, defaults={"otp": otp})
        print(f"OTP for {user.email} is {otp}")

        send_otp_email(user, otp)

        return APIResponse.success(HTTPStatus.OK, "OTP sent to email.")


@method_decorator(ParseBodyToJson(), name="dispatch")
class VerifyForgotPasswordOtp(View):
    def post(self, request):
        data = request.parsed_body
        email = data.get('email')
        otp = data.get('otp')

        if not email:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Email is required field")

        if not otp:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Otp is required field")

        try:
            user = User.objects.get(email=email)

            if user is None:
                return APIResponse.error(HTTPStatus.NOT_FOUND, "User not found")

            otp_obj = Otp.objects.order_by('-created_at').get(user=user)

            if otp_obj is None:
                return APIResponse.error(HTTPStatus.NOT_FOUND, "User has no OTP")

            if not int(otp_obj.otp) == otp:
                return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid OTP")

            otp_obj.delete()

            token = generate_jwt_token(
                {"email": str(email)}, token_type="password_reset")
            PasswordResetToken.objects.update_or_create(
                user=user, defaults={"token": token})

            return APIResponse.success(HTTPStatus.OK, "OTP verified successfully.", {"token": token})
        except:
            return APIResponse.error(HTTPStatus.NOT_FOUND, "Something went wrong")


@method_decorator(ParseBodyToJson(), name="dispatch")
class ResetPassword(View):
    def post(self, request):
        data = request.parsed_body
        token = data.get("token")
        new_password = data.get("new_password")

        if not token:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "Token is required")

        if not new_password:
            return APIResponse.error(HTTPStatus.BAD_REQUEST, "New password is required")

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
