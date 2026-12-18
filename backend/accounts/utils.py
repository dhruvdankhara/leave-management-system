import calendar
from datetime import datetime, timedelta, timezone
from django.conf import settings
from django.core.mail import send_mail
from django.core.paginator import Paginator
from django.db.models import Q
from django.http import JsonResponse
from django.template.loader import render_to_string
import jwt

DEFAULT_PAGE_SIZE = 10
MAX_PAGE_SIZE = 100
PAGE_SIZE_OPTIONS = [1, 5, 10, 20]
OTP_EXPIRY_MINUTES = 10


def paginate_queryset(queryset, request, default_page_size=DEFAULT_PAGE_SIZE, max_page_size=MAX_PAGE_SIZE):
    page = request.GET.get("page", "1")
    page_size = request.GET.get("page_size", str(default_page_size))

    try:
        page_size = int(page_size)
    except (TypeError, ValueError):
        page_size = default_page_size

    if page_size < 1:
        page_size = default_page_size
    elif page_size > max_page_size:
        page_size = max_page_size

    paginator = Paginator(queryset, page_size)
    page_obj = paginator.get_page(page)

    pagination = {
        "page": page_obj.number,
        "page_size": page_size,
        "total_items": paginator.count,
        "total_pages": paginator.num_pages,
        "has_next": page_obj.has_next(),
        "has_previous": page_obj.has_previous(),
    }
    return page_obj.object_list, pagination


def parse_date_param(value, field_name):
    if not value:
        return None, None
    try:
        return datetime.strptime(value.strip(), "%Y-%m-%d").date(), None
    except ValueError:
        return None, f"Invalid {field_name} format. Use YYYY-MM-DD."


def parse_month_year_bounds(request):
    raw_month = (request.GET.get("month") or "").strip()
    raw_year = (request.GET.get("year") or "").strip()

    if raw_month.upper() == "ALL":
        raw_month = ""
    if raw_year.upper() == "ALL":
        raw_year = ""

    if not raw_month and not raw_year:
        return None, None, None, None

    year = None
    month = None

    if raw_month and "-" in raw_month:
        parts = raw_month.split("-")
        if len(parts) != 2:
            return None, None, None, "Invalid month format. Use YYYY-MM or 1-12."
        try:
            year = int(parts[0])
            month = int(parts[1])
        except ValueError:
            return None, None, None, "Invalid month format. Use YYYY-MM or 1-12."
    else:
        if raw_year:
            try:
                year = int(raw_year)
            except ValueError:
                return None, None, None, "Invalid year filter."
        if raw_month:
            try:
                month = int(raw_month)
            except ValueError:
                return None, None, None, "Invalid month filter."

    if year is not None and (year < 1970 or year > 2100):
        return None, None, None, "Year must be between 1970 and 2100."

    if month is not None:
        if month < 1 or month > 12:
            return None, None, None, "Month must be between 1 and 12."
        target_year = year or datetime.now().year
        last_day = calendar.monthrange(target_year, month)[1]
        start = datetime(target_year, month, 1).date()
        end = datetime(target_year, month, last_day).date()
        return start, end, target_year, None

    start = datetime(year, 1, 1).date()  # type: ignore
    end = datetime(year, 12, 31).date()  # type: ignore
    return start, end, year, None


def resolve_date_filters(request):
    month_start, month_end, resolved_year, month_err = parse_month_year_bounds(
        request)
    if month_err:
        return None, None, None, month_err

    start_date, start_err = parse_date_param(
        request.GET.get("start_date"), "start_date")
    if start_err:
        return None, None, None, start_err

    end_date, end_err = parse_date_param(
        request.GET.get("end_date"), "end_date")
    if end_err:
        return None, None, None, end_err

    if start_date and end_date and end_date < start_date:
        return None, None, None, "end_date cannot be earlier than start_date."

    ranges = []
    if month_start and month_end:
        ranges.append((month_start, month_end))
    if start_date or end_date:
        ranges.append((start_date, end_date))

    return ranges, resolved_year, (start_date, end_date), None


def apply_user_filters(queryset, request, allow_role_filter=False):
    if allow_role_filter:
        role_filter = (request.GET.get("role") or "").strip().upper()
        if role_filter and role_filter != "ALL":
            from accounts.models import User

            if role_filter not in User.Role.values:
                return None, "Invalid role filter"
            queryset = queryset.filter(role=role_filter)

    is_active_param = (request.GET.get("is_active") or "").strip().lower()
    if is_active_param and is_active_param != "all":
        if is_active_param in ("true", "1", "active"):
            queryset = queryset.filter(is_active=True)
        elif is_active_param in ("false", "0", "inactive"):
            queryset = queryset.filter(is_active=False)
        else:
            return None, "Invalid is_active filter"

    search = (request.GET.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(name__icontains=search) | Q(email__icontains=search))

    date_ranges, _, _, err = resolve_date_filters(request)
    if err:
        return None, err

    for range_start, range_end in date_ranges:  # type: ignore
        if range_start:
            queryset = queryset.filter(created_at__date__gte=range_start)
        if range_end:
            queryset = queryset.filter(created_at__date__lte=range_end)

    return queryset, None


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
        f"This code expires in {OTP_EXPIRY_MINUTES} minutes. If you didn't request this, you can safely ignore this email."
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
