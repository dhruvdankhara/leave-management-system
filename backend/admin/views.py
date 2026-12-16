from django.views import View
from http import HTTPStatus as status
from accounts.utils import APIResponse, paginate_queryset
from django.utils.decorators import method_decorator
from accounts.decorators import token_required, role_required, ParseBodyToJson
from accounts.models import User
from admin.forms import AssignRoleForm


@method_decorator([token_required(), role_required(User.Role.SUPER_ADMIN)], name="dispatch")
class GetAllUsers(View):
    def get(self, request):
        role_filter = request.GET.get("role", "").strip().upper()
        users = User.objects.all()

        if role_filter and role_filter != "ALL":
            if role_filter not in User.Role.values:
                return APIResponse.error(status.BAD_REQUEST, "Invalid role filter")
            users = users.filter(role=role_filter)

        users = users.values(
            "id", "name", "email", "role", "is_active", "created_at", "updated_at"
        ).order_by("id")
        paginated_users, pagination = paginate_queryset(users, request)

        return APIResponse.success(
            status.OK,
            "Users fetched successfully",
            {"users": list(paginated_users), "pagination": pagination},
        )


@method_decorator([token_required(), role_required(User.Role.SUPER_ADMIN), ParseBodyToJson()], name="dispatch")
class AssignRole(View):
    def post(self, request, id):
        data = request.parsed_body
        form = AssignRoleForm(data)

        if not form.is_valid():
            return APIResponse.error(status.BAD_REQUEST, "Invalid data", form.errors)

        try:
            user = User.objects.get(id=id)
        except User.DoesNotExist:
            return APIResponse.error(status.NOT_FOUND, "User not found")

        if user.id == request.user.id:  # type: ignore
            return APIResponse.error(status.BAD_REQUEST, "You cannot change your own role")

        if user.role == User.Role.SUPER_ADMIN:
            return APIResponse.error(status.BAD_REQUEST, "You cannot change the role of a super admin")

        role = form.cleaned_data["role"]
        user.role = role
        user.save()

        return APIResponse.success(
            status.OK,
            "Role assigned successfully",
            {"id": user.id, "role": user.role}  # type: ignore
        )
