from django.urls import path
from leaves.views.employee_views import (
    ApplyLeaveView,
    BulkCancelLeavesView,
    CancelLeaveView,
    EmployeeDashboardView,
)

urlpatterns = [
    path('leaves/', ApplyLeaveView.as_view(), name='apply_leave'),
    path('leaves/bulk-cancel/', BulkCancelLeavesView.as_view(),
         name='bulk_cancel_leaves'),
    path('leaves/<int:leave_id>/cancel/',
         CancelLeaveView.as_view(), name='cancel_leave'),
    path('dashboard/', EmployeeDashboardView.as_view(), name='employee_dashboard'),
]
