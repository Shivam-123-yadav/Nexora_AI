import secrets
from urllib.parse import urlencode

import requests
from django.conf import settings


# =========================
# Google
# =========================

def google_redirect_uri(request):
    return request.build_absolute_uri(
        "/api/auth/google/callback"
    )


def get_google_authorize_url(request):
    state = secrets.token_urlsafe(32)

    request.session["oauth_google_state"] = state

    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": google_redirect_uri(request),
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "access_type": "online",
        "prompt": "select_account",
    }

    return (
        "https://accounts.google.com/o/oauth2/v2/auth?"
        + urlencode(params)
    )


def exchange_google_code(request, code):
    response = requests.post(
        "https://oauth2.googleapis.com/token",
        data={
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "code": code,
            "grant_type": "authorization_code",
            "redirect_uri": google_redirect_uri(request),
        },
        timeout=10,
    )

    response.raise_for_status()

    return response.json()


def get_google_user(access_token):
    response = requests.get(
        "https://openidconnect.googleapis.com/v1/userinfo",
        headers={
            "Authorization": f"Bearer {access_token}",
        },
        timeout=10,
    )

    response.raise_for_status()

    return response.json()


# =========================
# GitHub
# =========================

def github_redirect_uri(request):
    return request.build_absolute_uri(
        "/api/auth/github/callback"
    )


def get_github_authorize_url(request):
    state = secrets.token_urlsafe(32)

    request.session["oauth_github_state"] = state

    params = {
        "client_id": settings.GITHUB_CLIENT_ID,
        "redirect_uri": github_redirect_uri(request),
        "scope": "read:user user:email",
        "state": state,
    }

    return (
        "https://github.com/login/oauth/authorize?"
        + urlencode(params)
    )


def exchange_github_code(request, code):
    response = requests.post(
        "https://github.com/login/oauth/access_token",
        headers={
            "Accept": "application/json",
        },
        data={
            "client_id": settings.GITHUB_CLIENT_ID,
            "client_secret": settings.GITHUB_CLIENT_SECRET,
            "code": code,
            "redirect_uri": github_redirect_uri(request),
        },
        timeout=10,
    )

    response.raise_for_status()

    return response.json()


def get_github_user(access_token):
    response = requests.get(
        "https://api.github.com/user",
        headers={
            "Authorization": f"Bearer {access_token}",
            "Accept": "application/vnd.github+json",
        },
        timeout=10,
    )

    response.raise_for_status()

    return response.json()


def get_github_email(access_token):
    response = requests.get(
        "https://api.github.com/user/emails",
        headers={
            "Authorization": f"Bearer {access_token}",
            "Accept": "application/vnd.github+json",
        },
        timeout=10,
    )

    response.raise_for_status()

    emails = response.json()

    verified = [
        email
        for email in emails
        if email.get("verified") and email.get("email")
    ]

    if not verified:
        return None

    primary = next(
        (
            email
            for email in verified
            if email.get("primary")
        ),
        verified[0],
    )

    return primary["email"]