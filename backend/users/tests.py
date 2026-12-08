from rest_framework.test import APITestCase


class AuthApiTests(APITestCase):
    def test_register_rejects_weak_password(self):
        response = self.client.post(
            "/api/auth/register/",
            {"username": "buyer", "email": "buyer@example.com", "password": "123"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.json())

    def test_register_and_login(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "buyer",
                "email": "buyer@example.com",
                "password": "a-strong-password-123",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)

        response = self.client.post(
            "/api/auth/login/",
            {"username": "buyer", "password": "a-strong-password-123"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.json())

    def test_me_requires_authentication(self):
        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, 401)
