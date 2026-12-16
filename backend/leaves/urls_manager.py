from django.urls import path
from leaves.views.manager_views import (
    ApproveLeavesView,
    ManagerDashboardView,
    ManagerEmployeesView,
    ManagerEmployeeStatsView,
    ManagerLeavesView,
    RejectLeaveView,
)

urlpatterns = [
    path('leaves/', ManagerLeavesView.as_view(), name='apply_leave'),
    path('leaves/<int:leave_id>/approve/',
         ApproveLeavesView.as_view(), name='approve_leave'),
    path('leaves/<int:leave_id>/reject/',
         RejectLeaveView.as_view(), name='reject_leave'),
    path('dashboard/', ManagerDashboardView.as_view(), name='manager_dashboard'),
    path('employees/', ManagerEmployeesView.as_view(), name='manager_employees'),
    path('employees/<int:employee_id>/stats/',
         ManagerEmployeeStatsView.as_view(), name='manager_employee_stats'),
]
