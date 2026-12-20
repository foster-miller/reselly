"""
User story: As a visitor, if I forget to send my password when logging in, I want to be told
what is missing so that I can fix my request.

The test registers "fr@fr.com", then sends a POST request to the endpoint named "login" with
the body {"email": "fr@fr.com"} (no password).

The endpoint must respond with a status code of 400 and a body that has a "password" key
describing the problem.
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


class Test_login_fail_missing_password(APITestCase):
    def test_006_login_fail_missing_password(self):
        register(self.client)
        response = self.client.post(
            reverse("login"),
            data={"email": "fr@fr.com"},
            format="json",
        )
        with self.subTest():
            self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.json())
