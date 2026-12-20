"""
User story: As a visitor who is not logged in, I want to be refused when I try to log out so
that nobody can end other people's sessions.

The test registers "fr@fr.com" but sends NO Authorization header, then sends a POST request
to the endpoint named "logout".

The endpoint must respond with a status code of 401 and the body
{"detail": "Authentication credentials were not provided."}. The user's token must still exist.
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


class Test_logout_fail_no_token(APITestCase):
    def test_008_logout_fail_no_token(self):
        register(self.client)
        response = self.client.post(reverse("logout"))
        with self.subTest():
            self.assertEqual(response.status_code, 401)
            self.assertEqual(Token.objects.count(), 1)
        expected_data = {
            "detail": "Authentication credentials were not provided."
        }
        self.assertEqual(response.json(), expected_data)
