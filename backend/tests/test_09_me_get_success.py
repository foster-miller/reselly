"""
User story: As a logged in user, I want to see my own information so that I can confirm
which account I am using.

The test registers "fr@fr.com" and sends the token in the Authorization header
("Token <key>"), then sends a GET request to the endpoint named "me".

The endpoint must respond with a status code of 200 and the body {"email": "fr@fr.com"}.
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


class Test_me_get_success(APITestCase):
    def test_009_me_get_success(self):
        token = register(self.client)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        response = self.client.get(reverse("me"))
        with self.subTest():
            self.assertEqual(response.status_code, 200)
        expected_data = {"email": "fr@fr.com"}
        self.assertEqual(response.json(), expected_data)
