from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.services import log_action

from apps.users.models import User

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





def get_or_create_oauth_user(email, name):
    email = email.lower().strip()

    user = User.objects.filter(email=email).first()

    if user:
        if not user.is_active:
            raise ValueError(
                "This account has been deactivated."
            )

        return user, False

    user = User.objects.create(
        email=email,
        name=(name or email.split("@")[0])[:150],
    )

    user.set_unusable_password()

    user.save(
        update_fields=["password"]
    )

    return user, True