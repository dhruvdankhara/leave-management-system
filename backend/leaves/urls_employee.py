from django.urls import path
from leaves.views.employee_views import ApplyLeaveView

urlpatterns = [
    path('leave/', ApplyLeaveView.as_view(), name='apply_leave'),
]
