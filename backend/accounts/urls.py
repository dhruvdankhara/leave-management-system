from django.urls import path
from accounts.views import Register, Login, UserDetails, EditProfile, Logout, ForgotPassword, ResetPassword, VerifyForgotPasswordOtp

urlpatterns = [
    path('register/', Register.as_view()),
    path('login/', Login.as_view()),
    path("me/", UserDetails.as_view()),
    path("profile/", EditProfile.as_view()),
    path("logout/", Logout.as_view()),
    path("forgot-password/", ForgotPassword.as_view()),
    path("verify-otp/", VerifyForgotPasswordOtp.as_view()),
    path("reset-password/", ResetPassword.as_view()),
]
