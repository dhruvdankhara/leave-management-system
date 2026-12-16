from functools import wraps
from http import HTTPStatus
import json
import jwt
from accounts.models import User
from accounts.utils import decode_jwt_token, APIResponse


def ParseBodyToJson():
    def decorator(view_func):
        @wraps(view_func)
        def _wrapped_view(request, *args, **kwargs):
            if not request.body:
                return APIResponse.error(HTTPStatus.BAD_REQUEST, "Request body is empty")

            try:
                data = json.loads(request.body)
            except json.JSONDecodeError:
                return APIResponse.error(HTTPStatus.BAD_REQUEST,  "Invalid JSON")

            if not isinstance(data, dict):
                return APIResponse.error(HTTPStatus.BAD_REQUEST, "Invalid request body")

            request.parsed_body = data

            return view_func(request, *args, **kwargs)

        return _wrapped_view
    return decorator


def token_required():
    def decorator(view_func):
        @wraps(view_func)
        def _wrapped_view(request, *args, **kwargs):
            token = request.COOKIES.get("token")
            if not token:
                return APIResponse.error(HTTPStatus.UNAUTHORIZED, 'Unauthorized')

            try:
                payload = decode_jwt_token(token, expected_type="access")
                email = payload.get("email")
                if not email:
                    return APIResponse.error(HTTPStatus.UNAUTHORIZED, 'Invalid token')
                user = User.objects.get(email=email)
            except jwt.ExpiredSignatureError:
                return APIResponse.error(HTTPStatus.UNAUTHORIZED, 'Token expired')
            except (jwt.InvalidTokenError, User.DoesNotExist):
                return APIResponse.error(HTTPStatus.UNAUTHORIZED, 'Invalid token')

            if not user.is_active:
                return APIResponse.error(HTTPStatus.FORBIDDEN, 'User is inactive')

            request.user = user

            return view_func(request, *args, **kwargs)

        return _wrapped_view
    return decorator


def role_required(*allowed_roles):
    def decorator(view_func):
        @wraps(view_func)
        def _wrapped_view(request, *args, **kwargs):
            user = getattr(request, "user", None)
            if not isinstance(user, User):
                return APIResponse.error(HTTPStatus.UNAUTHORIZED, "Unauthorized")

            if user.role not in allowed_roles:
                return APIResponse.error(HTTPStatus.FORBIDDEN, 'Forbidden')

            return view_func(request, *args, **kwargs)

        return _wrapped_view
    return decorator
