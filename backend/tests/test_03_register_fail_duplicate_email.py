"""
User story: As a visitor, if I try to register with an email that already has an account,
I want to be told it is taken so that I do not end up with two accounts under one email.

The test registers "fr@fr.com" once, then sends a second POST request to the endpoint named
"register" with the same email and a different password.

The second request must respond with a status code of 400 and a body that has an "email" key
describing the problem. Only the first registration's token may exist.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework.authtoken.models import Token


def register(client, email="fr@fr.com", password="fr"):
    """Registers a user through the API and returns the token from the response."""
    response = client.post(
        reverse("register"),
        data={"email": email, "password": password},
        format="json",
    )
    return response.json()["token"]


class Test_register_fail_duplicate_email(APITestCase):
    def test_003_register_fail_duplicate_email(self):
        register(self.client)
        response = self.client.post(
            reverse("register"),
            data={"email": "fr@fr.com", "password": "another"},
            format="json",
        )
        with self.subTest():
            self.assertEqual(response.status_code, 400)
            self.assertEqual(Token.objects.count(), 1)
        self.assertIn("email", response.json())
