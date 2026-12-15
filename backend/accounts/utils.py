from datetime import datetime, timedelta, timezone
from django.core.mail import send_mail
from core import settings
import jwt
from django.http import JsonResponse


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


def send_otp_email(user, otp):
    html_message = f'''
                        <!DOCTYPE html>
                        <html lang="en">
                        <head>
                        <meta charset="UTF-8" />
                        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                        <title>Your Verification Code</title>
                        </head>
                        <body style="margin: 0; padding: 0; background-color: #f4f6f9; font-family: Arial, Helvetica, sans-serif; color: #1f2937;">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f6f9; padding: 32px 16px;">
                            <tr>
                            <td align="center">
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 480px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                                <!-- Header -->
                                <tr>
                                    <td style="background-color: #111827; padding: 20px 24px; text-align: center;">
                                    <span style="color: #ffffff; font-size: 18px; font-weight: bold; letter-spacing: 0.5px;">OTP for verification</span>
                                    </td>
                                </tr>

                                <!-- Body -->
                                <tr>
                                    <td style="padding: 28px 24px; text-align: center;">
                                    <h1 style="margin: 0 0 12px; font-size: 20px; font-weight: 600; color: #111827;">
                                        Verify your sign-in
                                    </h1>
                                    <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.5; color: #4b5563;">
                                        Use the one-time password (OTP) below to complete your request. This code expires in <strong>10 minutes</strong>.
                                    </p>

                                    <!-- OTP Box -->
                                    <div style="display: inline-block; background-color: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 6px; padding: 14px 28px; margin-bottom: 24px;">
                                        <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #111827; font-family: 'Courier New', Courier, monospace;">
                                        {otp}
                                        </span>
                                    </div>

                                    <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #6b7280;">
                                        If you didn't request this code, you can safely ignore this email. Do not share this code with anyone.
                                    </p>
                                    </td>
                                </tr>

                                <!-- Footer -->
                                <tr>
                                    <td style="background-color: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
                                    <p style="margin: 0; font-size: 12px; color: #9ca3af;">
                                        &copy; 2026. All rights reserved.
                                    </p>
                                    </td>
                                </tr>
                                </table>
                            </td>
                            </tr>
                        </table>
                        </body>
                        </html>
                    '''
    send_mail(
        subject='OTP Verification',
        message=f'Your OTP is: {otp}',
        html_message=html_message,
        # html_content = render_to_string('account/otp_email_template.html', {'otp': otp}),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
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
