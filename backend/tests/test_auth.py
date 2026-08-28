from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase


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
