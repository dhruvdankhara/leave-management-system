from django.urls import path
from admin.views import GetAllUsers, AssignRole

urlpatterns = [
    path('users/', GetAllUsers.as_view()),
    path('users/<int:id>/role/', AssignRole.as_view()),
]
