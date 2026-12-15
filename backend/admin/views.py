from django.views import View
from http import HTTPStatus as status
from accounts.utils import APIResponse
from django.utils.decorators import method_decorator
from accounts.decorators import token_required, role_required, ParseBodyToJson
from accounts.models import User


@method_decorator([token_required(), role_required(User.Role.SUPER_ADMIN)], name="dispatch")
class GetAllUsers(View):
    def get(self, request):
        users = User.objects.values(
            "id", "name", "email", "role", "is_active", "created_at", "updated_at")
        return APIResponse.success(status.OK,  "Users fetched successfully", list(users))


@method_decorator([token_required(), role_required(User.Role.SUPER_ADMIN), ParseBodyToJson()], name="dispatch")
class AssignRole(View):
    def post(self, request, id):
        user = User.objects.get(id=id)
        data = request.parsed_body
        role = data.get("role")

        if not role:
            return APIResponse.error(status.BAD_REQUEST, "Role is required")

        if role not in [User.Role.EMPLOYEE, User.Role.MANAGER]:
            return APIResponse.error(status.BAD_REQUEST, "Invalid role")

        if not user:
            return APIResponse.error(status.NOT_FOUND, "User not found")

        if user.id == request.user.id:  # type: ignore
            return APIResponse.error(status.BAD_REQUEST, "You cannot change your own role")

        if role == User.Role.SUPER_ADMIN:
            return APIResponse.error(status.BAD_REQUEST, "You cannot change the role of a super admin")

        user.role = role
        user.save()

        return APIResponse.success(
            status.OK,
            "Role assigned successfully",
            {"id": user.id, "role": user.role}  # type: ignore
        )
