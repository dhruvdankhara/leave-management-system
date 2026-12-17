from django.urls import path, include
from accounts.views import ConstraintsView

urlpatterns = [
    path('api/constraints/', ConstraintsView.as_view()),
    path('api/auth/', include("accounts.urls")),
    path('api/admin/', include("admin.urls")),
    path("api/employee/", include("leaves.urls_employee")),
    path("api/manager/", include("leaves.urls_manager")),
]
