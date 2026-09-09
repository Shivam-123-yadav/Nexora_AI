# from django.urls import path
# from rest_framework_simplejwt.views import TokenRefreshView

# from .views import LoginView, LogoutView, MeView, RegisterView

# urlpatterns = [
#     path("register", RegisterView.as_view(), name="auth-register"),
#     path("login", LoginView.as_view(), name="auth-login"),
#     path("logout", LogoutView.as_view(), name="auth-logout"),
#     path("me", MeView.as_view(), name="auth-me"),
#     # POST {refresh} -> {access}. Frontend calls this when a request gets a 401
#     # so the user's session survives past the access token's lifetime.
#     path("refresh", TokenRefreshView.as_view(), name="auth-refresh"),
# ]





from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    GitHubCallbackView,
    GitHubLoginView,
    GoogleCallbackView,
    GoogleLoginView,
    LoginView,
    LogoutView,
    MeView,
    PasswordChangeView,
    SettingsView,
    OAuthExchangeView,
    RegisterView,
)


urlpatterns = [
    path(
        "register",
        RegisterView.as_view(),
        name="auth-register",
    ),

    path(
        "login",
        LoginView.as_view(),
        name="auth-login",
    ),

    path(
        "logout",
        LogoutView.as_view(),
        name="auth-logout",
    ),

    path(
        "me",
        MeView.as_view(),
        name="auth-me",
    ),
    path("settings", SettingsView.as_view(), name="auth-settings"),
    path("password", PasswordChangeView.as_view(), name="auth-password"),

    path(
        "refresh",
        TokenRefreshView.as_view(),
        name="auth-refresh",
    ),

    # Google
    path(
        "google",
        GoogleLoginView.as_view(),
        name="auth-google",
    ),

    path(
        "google/callback",
        GoogleCallbackView.as_view(),
        name="auth-google-callback",
    ),

    # GitHub
    path(
        "github",
        GitHubLoginView.as_view(),
        name="auth-github",
    ),

    path(
        "github/callback",
        GitHubCallbackView.as_view(),
        name="auth-github-callback",
    ),

    # OAuth exchange
    path(
        "oauth/exchange",
        OAuthExchangeView.as_view(),
        name="auth-oauth-exchange",
    ),
]