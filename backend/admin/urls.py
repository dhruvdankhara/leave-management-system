from django.urls import path
from admin.views import (
    AdminDashboardView,
    AdminUserDetailView,
    AssignRole,
    GetAllUsers,
    ToggleUserStatusView,
)

urlpatterns = [
    path('dashboard/', AdminDashboardView.as_view()),
    path('users/', GetAllUsers.as_view()),
    path('users/<int:id>/', AdminUserDetailView.as_view()),
    path('users/<int:id>/role/', AssignRole.as_view()),
    path('users/<int:id>/status/', ToggleUserStatusView.as_view()),
]
