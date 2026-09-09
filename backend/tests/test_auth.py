from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.users.models import User


class RegisterLoginTests(APITestCase):
    def test_full_auth_cycle(self):
        register_resp = self.client.post(
            reverse("auth-register"),
            {"name": "Jane Doe", "email": "jane@example.com", "password": "supersecret1"},
        )
        self.assertEqual(register_resp.status_code, status.HTTP_201_CREATED)

        login_resp = self.client.post(
            reverse("auth-login"),
            {"email": "jane@example.com", "password": "supersecret1"},
        )
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        self.assertIn("token", login_resp.data)

    def test_profile_and_settings_patch_endpoints_persist_changes(self):
        user = User.objects.create_user(
            email="jane@example.com",
            name="Jane Doe",
            password="supersecret1",
        )
        self.client.force_authenticate(user=user)

        profile_resp = self.client.patch(
            reverse("auth-me"),
            {"name": "Jane Updated", "avatar_color": "amber"},
            format="json",
        )

        self.assertEqual(profile_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(profile_resp.data["name"], "Jane Updated")
        self.assertEqual(profile_resp.data["avatarColor"], "amber")

        settings_resp = self.client.patch(
            reverse("auth-settings"),
            {
                "model_routing": "fast-models",
                "language": "English",
                "notifications": {"weekly_summary": True},
            },
            format="json",
        )

        self.assertEqual(settings_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(settings_resp.data["model_routing"], "fast-models")
        self.assertEqual(settings_resp.data["notifications"]["weekly_summary"], True)

        user.refresh_from_db()
        self.assertEqual(user.name, "Jane Updated")
        self.assertEqual(user.avatar_color, "amber")
        self.assertEqual(user.preferences["model_routing"], "fast-models")
