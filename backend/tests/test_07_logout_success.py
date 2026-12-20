"""
User story: As a logged in user, I want to log out so that my token stops working.

The test registers "fr@fr.com" and sends the token in the Authorization header
("Token <key>"), then sends a POST request to the endpoint named "logout".

The endpoint must respond with a status code of 204 and an empty body. The user's token
must be deleted.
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


class Test_logout_success(APITestCase):
    def test_007_logout_success(self):
        token = register(self.client)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        response = self.client.post(reverse("logout"))
        with self.subTest():
            self.assertEqual(response.status_code, 204)
            self.assertEqual(Token.objects.count(), 0)
        self.assertEqual(response.content, b"")
