from django.urls import path, include

urlpatterns = [
    path('api/auth/', include("accounts.urls")),
    path('api/admin/', include("admin.urls")),
    path("api/employee/", include("leaves.urls_employee")),
    path("api/manager/", include("leaves.urls_manager")),
]
