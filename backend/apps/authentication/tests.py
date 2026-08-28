from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.users.models import User


class AuthFlowTests(APITestCase):
    def test_register_login_me_flow(self):
        register_url = reverse("auth-register")
        resp = self.client.post(
            register_url,
            {"name": "Test User", "email": "test@example.com", "password": "pass12345"},
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        token = resp.data["token"]

        me_url = reverse("auth-me")
        resp = self.client.get(me_url, HTTP_AUTHORIZATION=f"Bearer {token}")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["email"], "test@example.com")

    def test_login_invalid_credentials(self):
        User.objects.create_user(email="u@example.com", password="pass12345", name="U")
        login_url = reverse("auth-login")
        resp = self.client.post(login_url, {"email": "u@example.com", "password": "wrong"})
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
