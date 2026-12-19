from django.urls import path
from leaves.views.manager_views import (
    ApproveLeavesView,
    BulkApproveLeavesView,
    BulkRejectLeavesView,
    ManagerDashboardView,
    ManagerEmployeesView,
    ManagerEmployeeStatsView,
    ManagerLeavesView,
    RejectLeaveView,
)

urlpatterns = [
    path('leaves/', ManagerLeavesView.as_view(), name='apply_leave'),
    path('leaves/bulk-approve/', BulkApproveLeavesView.as_view(),
         name='bulk_approve_leaves'),
    path('leaves/bulk-reject/', BulkRejectLeavesView.as_view(),
         name='bulk_reject_leaves'),
    path('leaves/<int:leave_id>/approve/',
         ApproveLeavesView.as_view(), name='approve_leave'),
    path('leaves/<int:leave_id>/reject/',
         RejectLeaveView.as_view(), name='reject_leave'),
    path('dashboard/', ManagerDashboardView.as_view(), name='manager_dashboard'),
    path('employees/', ManagerEmployeesView.as_view(), name='manager_employees'),
    path('employees/<int:employee_id>/stats/',
         ManagerEmployeeStatsView.as_view(), name='manager_employee_stats'),
]
