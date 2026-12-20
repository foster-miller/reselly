"""
User story: As a visitor, if I log in with the wrong password, I want to be refused so that
nobody can use my account without knowing my password.

The test registers "fr@fr.com" with the password "fr", then sends a POST request to the endpoint
named "login" with the body {"email": "fr@fr.com", "password": "wrong"}.

The endpoint must respond with a status code of 401 and a body that has a "detail" key
explaining the refusal. The response must not contain a token.
"""

from django.urls import reverse
from rest_framework.test import APITestCase


def register(client, email="fr@fr.com", password="fr"):
    """Registers a user through the API and returns the token from the response."""
    response = client.post(
        reverse("register"),
        data={"email": email, "password": password},
        format="json",
    )
    return response.json()["token"]


class Test_login_fail_wrong_password(APITestCase):
    def test_005_login_fail_wrong_password(self):
        register(self.client)
        response = self.client.post(
            reverse("login"),
            data={"email": "fr@fr.com", "password": "wrong"},
            format="json",
        )
        with self.subTest():
            self.assertEqual(response.status_code, 401)
            self.assertNotIn("token", response.json())
        self.assertIn("detail", response.json())
