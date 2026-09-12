from rest_framework import status, serializers
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.serializers import UserSerializer, UserUpdateSerializer

from .serializers import LoginSerializer, RegisterSerializer
from .services import (
    get_or_create_oauth_user,
    issue_tokens_for_user,
    login_and_issue_tokens,
    register_and_issue_tokens,
)
from apps.security.services import record_event

import secrets

from django.core.cache import cache
from django.shortcuts import redirect
from django.conf import settings

from .oauth import (
    exchange_github_code,
    exchange_google_code,
    get_github_authorize_url,
    get_github_email,
    get_github_user,
    get_google_authorize_url,
    get_google_user,
)

class RegisterView(APIView):
    """POST /api/auth/register -> {user, token}"""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user, tokens = register_and_issue_tokens(serializer, request=request)
        record_event("user_signup", "success", user=user, request=request)
        return Response(
            {"user": UserSerializer(user).data, **tokens},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    """POST /api/auth/login -> {user, token}"""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        tokens = login_and_issue_tokens(user, request=request)
        record_event("login", "success", user=user, request=request)
        return Response({"user": UserSerializer(user).data, **tokens})


class LogoutView(APIView):
    """POST /api/auth/logout -> blacklists the refresh token (if provided)."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except TokenError:
                pass
        record_event("logout", "success", user=request.user, request=request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    """GET /api/auth/me -> current user. PATCH to update profile fields."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data)


class SettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(request.user.preferences or {})

    def patch(self, request):
        allowed = {"model_routing", "language", "notifications", "behavior"}
        updates = {key: value for key, value in request.data.items() if key in allowed}
        preferences = {**(request.user.preferences or {}), **updates}
        request.user.preferences = preferences
        request.user.save(update_fields=["preferences", "updated_at"])
        return Response(preferences)


class PasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        current = request.data.get("current_password", "")
        new_password = request.data.get("new_password", "")
        if not request.user.check_password(current):
            raise serializers.ValidationError({"current_password": "Current password is incorrect."})
        if len(new_password) < 8:
            raise serializers.ValidationError({"new_password": "Password must be at least 8 characters."})
        request.user.set_password(new_password)
        request.user.save(update_fields=["password", "updated_at"])
        record_event("password_change", "success", user=request.user, request=request)
        return Response({"detail": "Password updated successfully."})

    def patch(self, request):
        serializer = UserUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data)







class GoogleLoginView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return redirect(
            get_google_authorize_url(request)
        )


class GoogleCallbackView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        code = request.GET.get("code")
        state = request.GET.get("state")

        expected_state = request.session.pop(
            "oauth_google_state",
            None,
        )

        if (
            not code
            or not state
            or not expected_state
            or state != expected_state
        ):
            return Response(
                {"detail": "Invalid Google OAuth state."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            # Exchange Google authorization code
            token_data = exchange_google_code(
                request,
                code,
            )

            access_token = token_data.get(
                "access_token"
            )

            if not access_token:
                raise ValueError(
                    "Google did not return access token."
                )

            # Get Google user information
            google_user = get_google_user(
                access_token
            )

            email = google_user.get("email")

            if not email:
                return Response(
                    {
                        "detail": (
                            "Google account did not "
                            "provide an email address."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            name = (
                google_user.get("name")
                or email.split("@")[0]
            )

            # Create user or find existing user
            user, _ = get_or_create_oauth_user(
                email=email,
                name=name,
            )

            # Generate Nexora JWT tokens
            tokens = issue_tokens_for_user(user)

            # Generate temporary one-time OAuth code
            oauth_code = secrets.token_urlsafe(48)

            cache.set(
                f"oauth:{oauth_code}",
                {
                    "provider": "google",
                    "token": tokens["token"],
                    "refresh": tokens["refresh"],
                },
                timeout=120,
            )

            # Redirect to React
            return redirect(
                f"{settings.FRONTEND_URL}"
                f"/auth/callback"
                f"?code={oauth_code}"
                f"&provider=google"
            )

        except Exception as exc:
            print(
                f"Google OAuth error: {exc}"
            )

            return Response(
                {
                    "detail": (
                        "Google authentication failed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )


class GitHubLoginView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return redirect(
            get_github_authorize_url(request)
        )


class GitHubCallbackView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        code = request.GET.get("code")
        state = request.GET.get("state")

        expected_state = request.session.pop(
            "oauth_github_state",
            None,
        )

        if (
            not code
            or not state
            or not expected_state
            or state != expected_state
        ):
            return Response(
                {"detail": "Invalid GitHub OAuth state."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            # Exchange GitHub authorization code
            token_data = exchange_github_code(
                request,
                code,
            )

            access_token = token_data.get(
                "access_token"
            )

            if not access_token:
                raise ValueError(
                    "GitHub did not return access token."
                )

            # Get GitHub profile
            github_user = get_github_user(
                access_token
            )

            # GitHub may not return email from /user
            email = github_user.get("email")

            if not email:
                email = get_github_email(
                    access_token
                )

            if not email:
                return Response(
                    {
                        "detail": (
                            "GitHub account did not "
                            "provide an email address."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            name = (
                github_user.get("name")
                or github_user.get("login")
                or email.split("@")[0]
            )

            # Create user or find existing user
            user, _ = get_or_create_oauth_user(
                email=email,
                name=name,
            )

            # Generate Nexora JWT tokens
            tokens = issue_tokens_for_user(user)

            # Generate temporary one-time OAuth code
            oauth_code = secrets.token_urlsafe(48)

            cache.set(
                f"oauth:{oauth_code}",
                {
                    "provider": "github",
                    "token": tokens["token"],
                    "refresh": tokens["refresh"],
                },
                timeout=120,
            )

            # Redirect to React
            return redirect(
                f"{settings.FRONTEND_URL}"
                f"/auth/callback"
                f"?code={oauth_code}"
                f"&provider=github"
            )

        except Exception as exc:
            print(
                f"GitHub OAuth error: {exc}"
            )

            return Response(
                {
                    "detail": (
                        "GitHub authentication failed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )


class OAuthExchangeView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        oauth_code = request.data.get("code")

        if not oauth_code:
            return Response(
                {
                    "detail": (
                        "OAuth code is required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        cache_key = f"oauth:{oauth_code}"

        data = cache.get(cache_key)

        if not data:
            return Response(
                {
                    "detail": (
                        "OAuth code expired or invalid."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Delete immediately so the code can only
        # be used once.
        cache.delete(cache_key)

        return Response(
            {
                "token": data["token"],
                "refresh": data["refresh"],
            }
        )