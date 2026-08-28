from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.projects.models import Project
from apps.users.models import User


class ProjectPermissionTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(email="owner@example.com", password="supersecret1", name="Owner")
        self.other = User.objects.create_user(email="other@example.com", password="supersecret1", name="Other")
        self.project = Project.objects.create(owner=self.owner, name="Launch plan")

    def test_non_owner_cannot_see_project_in_queryset(self):
        self.client.force_authenticate(self.other)
        resp = self.client.get(reverse("project-detail", args=[self.project.id]))
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)

    def test_owner_can_see_project(self):
        self.client.force_authenticate(self.owner)
        resp = self.client.get(reverse("project-detail", args=[self.project.id]))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
