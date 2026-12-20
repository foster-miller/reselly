"""
User story: As a registered user, I want to log in with my email and password so that I
receive the token I need to make authenticated requests.

The test registers "fr@fr.com", then sends a POST request to the endpoint named "login" with
the body {"email": "fr@fr.com", "password": "fr"}.

The endpoint must respond with a status code of 200 and the body
{"client": "fr@fr.com", "token": "<the user's token>"}. Logging in must not create a second token.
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


class Test_login_success(APITestCase):
    def test_004_login_success(self):
        register(self.client)
        response = self.client.post(
            reverse("login"),
            data={"email": "fr@fr.com", "password": "fr"},
            format="json",
        )
        with self.subTest():
            self.assertEqual(response.status_code, 200)
            self.assertEqual(Token.objects.count(), 1)
        expected_data = {"client": "fr@fr.com", "token": Token.objects.get().key}
        self.assertEqual(response.json(), expected_data)
