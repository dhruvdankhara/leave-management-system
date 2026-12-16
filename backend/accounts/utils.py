from datetime import datetime, timedelta, timezone
from django.conf import settings
from django.core.mail import send_mail
from django.http import JsonResponse
from django.template.loader import render_to_string
import jwt


class APIResponse:
    @staticmethod
    def success(status=200, message="Success", data=None):
        payload = {
            "success": True,
            "message": message,
            "data": data,
        }
        return JsonResponse(payload, status=status)

    @staticmethod
    def error(status=400, message="An error occurred", errors=None):
        payload = {
            "success": False,
            "message": message,
            "errors": errors,
        }
        return JsonResponse(payload, status=status)


def send_templated_email(subject, text_body, template_name, context, recipient_list):
    html_message = render_to_string(template_name, context)
    send_mail(
        subject=subject,
        message=text_body,
        html_message=html_message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=recipient_list,
        fail_silently=False,
    )


def send_otp_email(user, otp):
    user_name = user.name or "there"
    text_body = (
        f"Hi {user_name},\n\n"
        f"Your verification code is: {otp}\n\n"
        "This code expires in 10 minutes. If you didn't request this, you can safely ignore this email."
    )
    send_templated_email(
        subject="Your verification code",
        text_body=text_body,
        template_name="emails/otp.html",
        context={
            "user_name": user_name,
            "otp": otp,
        },
        recipient_list=[user.email],
    )


def generate_jwt_token(data, token_type="access", expires_delta=None):
    payload = {
        **data,
        "type": token_type,
        "exp": datetime.now(timezone.utc) + timedelta(seconds=int(getattr(settings, "JWT_EXPIRY"))),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")


def decode_jwt_token(token, expected_type="access"):
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    if expected_type is not None and payload.get("type") != expected_type:
        raise jwt.InvalidTokenError("Invalid token type")
    return payload
