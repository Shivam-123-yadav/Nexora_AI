from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.users.models import User


class UserDirectoryTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="me@example.com", password="supersecret1", name="Me")
        self.client.force_authenticate(self.user)

    def test_list_users_requires_auth(self):
        self.client.force_authenticate(None)
        resp = self.client.get(reverse("user-list"))
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_authenticated_user_sees_self(self):
        resp = self.client.get(reverse("auth-me"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["email"], "me@example.com")
