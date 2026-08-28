from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import LoginView, LogoutView, MeView, RegisterView

urlpatterns = [
    path("register", RegisterView.as_view(), name="auth-register"),
    path("login", LoginView.as_view(), name="auth-login"),
    path("logout", LogoutView.as_view(), name="auth-logout"),
    path("me", MeView.as_view(), name="auth-me"),
    # POST {refresh} -> {access}. Frontend calls this when a request gets a 401
    # so the user's session survives past the access token's lifetime.
    path("refresh", TokenRefreshView.as_view(), name="auth-refresh"),
]
