from django.test import TestCase

from apps.users.models import User


class UserModelTests(TestCase):
    def test_create_user_defaults_to_free_plan(self):
        user = User.objects.create_user(email="a@example.com", password="pass12345", name="A")
        self.assertEqual(user.plan, "free")
        self.assertEqual(user.credits, 200)
        self.assertTrue(user.check_password("pass12345"))

    def test_create_superuser(self):
        admin = User.objects.create_superuser(email="admin@example.com", password="pass12345", name="Admin")
        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)
