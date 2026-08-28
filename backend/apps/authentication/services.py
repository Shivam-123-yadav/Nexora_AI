from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.services import log_action


def issue_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        "token": str(refresh.access_token),
        "refresh": str(refresh),
    }


def register_and_issue_tokens(serializer, request=None):
    user = serializer.save()
    tokens = issue_tokens_for_user(user)
    log_action(user=user, action="auth.register", request=request)
    return user, tokens


def login_and_issue_tokens(user, request=None):
    tokens = issue_tokens_for_user(user)
    log_action(user=user, action="auth.login", request=request)
    return tokens
