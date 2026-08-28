from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.users.models import User


class OrganizationTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="owner@example.com", password="supersecret1", name="Owner")
        self.client.force_authenticate(self.user)

    def test_create_organization_makes_creator_the_owner(self):
        resp = self.client.post(reverse("organization-list"), {"name": "Acme Inc"})
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)

        members_resp = self.client.get(reverse("organization-members", args=[resp.data["id"]]))
        self.assertEqual(members_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(members_resp.data[0]["role"], "owner")
