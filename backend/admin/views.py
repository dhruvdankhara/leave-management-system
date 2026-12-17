from django.views import View
from http import HTTPStatus as status
from accounts.utils import APIResponse, apply_user_filters, paginate_queryset, resolve_date_filters
from django.utils.decorators import method_decorator
from accounts.decorators import token_required, role_required, ParseBodyToJson
from accounts.models import User
from admin.forms import AssignRoleForm
from django.db.models import Count, Q
from leaves.models import Leave
from leaves.services import apply_leave_filters, get_user_leave_stats, serialize_leave


@method_decorator([token_required(), role_required(User.Role.SUPER_ADMIN)], name="dispatch")
class AdminDashboardView(View):
    def get(self, request):
        date_ranges, _, _, err = resolve_date_filters(request)
        if err:
            return APIResponse.error(status.BAD_REQUEST, err)

        users = User.objects.all()
        leaves = Leave.objects.all()

        for range_start, range_end in date_ranges:  # type: ignore
            if range_start:
                users = users.filter(created_at__date__gte=range_start)
                leaves = leaves.filter(end_date__gte=range_start)
            if range_end:
                users = users.filter(created_at__date__lte=range_end)
                leaves = leaves.filter(start_date__lte=range_end)

        user_counts = users.aggregate(
            total_users=Count("id"),
            active_users=Count("id", filter=Q(is_active=True)),
            inactive_users=Count("id", filter=Q(is_active=False)),
            employees_count=Count("id", filter=Q(role=User.Role.EMPLOYEE)),
            managers_count=Count("id", filter=Q(role=User.Role.MANAGER)),
            admins_count=Count("id", filter=Q(role=User.Role.SUPER_ADMIN)),
        )

        leave_counts = leaves.aggregate(
            total=Count("id"),
            pending=Count("id", filter=Q(status=Leave.LeaveStatus.PENDING)),
            approved=Count("id", filter=Q(status=Leave.LeaveStatus.APPROVED)),
            rejected=Count("id", filter=Q(status=Leave.LeaveStatus.REJECTED)),
            cancelled=Count("id", filter=Q(
                status=Leave.LeaveStatus.CANCELLED)),
        )

        recent_users = list(
            users.values(
                "id", "name", "email", "role", "is_active", "created_at", "updated_at"
            ).order_by("-created_at")[:5]
        )

        return APIResponse.success(
            status.OK,
            "Admin dashboard fetched successfully",
            {
                **user_counts,
                "leave_summary": leave_counts,
                "recent_users": recent_users,
            },
        )


@method_decorator([token_required(), role_required(User.Role.SUPER_ADMIN)], name="dispatch")
class GetAllUsers(View):
    def get(self, request):
        users = User.objects.all()
        users, err = apply_user_filters(users, request, allow_role_filter=True)
        if err:
            return APIResponse.error(status.BAD_REQUEST, err)

        users = users.values(  # type: ignore
            "id", "name", "email", "role", "is_active", "created_at", "updated_at"
        ).order_by("id")
        paginated_users, pagination = paginate_queryset(users, request)

        return APIResponse.success(
            status.OK,
            "Users fetched successfully",
            {"users": list(paginated_users), "pagination": pagination},
        )


@method_decorator([token_required(), role_required(User.Role.SUPER_ADMIN)], name="dispatch")
class AdminUserDetailView(View):
    def get(self, request, id):
        try:
            user = User.objects.get(id=id)
        except User.DoesNotExist:
            return APIResponse.error(status.NOT_FOUND, "User not found")

        _, resolved_year, _, date_err = resolve_date_filters(request)
        if date_err:
            return APIResponse.error(status.BAD_REQUEST, date_err)

        stats = get_user_leave_stats(user, year=resolved_year)

        leaves = Leave.objects.filter(
            user_id=user).select_related("reviewed_by")
        leaves, err = apply_leave_filters(leaves, request)
        if err:
            return APIResponse.error(status.BAD_REQUEST, err)

        leaves = leaves.order_by("-start_date", "-created_at")  # type: ignore
        paginated_leaves, pagination = paginate_queryset(leaves, request)
        leave_data = [serialize_leave(leave) for leave in paginated_leaves]

        return APIResponse.success(
            status.OK,
            "User details fetched successfully",
            {
                "user": {
                    "id": user.pk,
                    "name": user.name,
                    "email": user.email,
                    "role": user.role,
                    "is_active": user.is_active,
                    "created_at": user.created_at,
                    "updated_at": user.updated_at,
                },
                "stats": stats,
                "leaves": leave_data,
                "pagination": pagination,
            },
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

        if user.pk == request.user.id:
            return APIResponse.error(status.BAD_REQUEST, "You cannot change your own role")

        if user.role == User.Role.SUPER_ADMIN:
            return APIResponse.error(status.BAD_REQUEST, "You cannot change the role of a super admin")

        role = form.cleaned_data["role"]
        user.role = role
        user.save()

        return APIResponse.success(
            status.OK,
            "Role assigned successfully",
            {"id": user.pk, "role": user.role}
        )


@method_decorator([token_required(), role_required(User.Role.SUPER_ADMIN)], name="dispatch")
class ToggleUserStatusView(View):
    def post(self, request, id):
        try:
            user = User.objects.get(id=id)
        except User.DoesNotExist:
            return APIResponse.error(status.NOT_FOUND, "User not found")

        if user.pk == request.user.id:
            return APIResponse.error(status.BAD_REQUEST, "You cannot change your own account status")

        if user.role == User.Role.SUPER_ADMIN:
            return APIResponse.error(status.BAD_REQUEST, "You cannot change the status of a super admin")

        user.is_active = not user.is_active
        user.save()

        return APIResponse.success(
            status.OK,
            f"User {'activated' if user.is_active else 'deactivated'} successfully",
            {"id": user.pk, "is_active": user.is_active}
        )
