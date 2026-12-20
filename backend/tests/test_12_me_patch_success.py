"""
User story: As a logged in user, I want to change my email so that my account reflects my
current details.

The test registers "fr@fr.com" and sends the token in the Authorization header
("Token <key>"), then sends a PATCH request to the endpoint named "me" with the body
{"email": "new@fr.com"}. Only the email is sent, so this is a partial update.

The endpoint must respond with a status code of 200 and the body {"email": "new@fr.com"}.
The change must be saved, so a GET request to "me" afterwards returns the new email.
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


class Test_me_patch_success(APITestCase):
    def test_012_me_patch_success(self):
        token = register(self.client)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        response = self.client.patch(
            reverse("me"),
            data={"email": "new@fr.com"},
            format="json",
        )
        with self.subTest():
            self.assertEqual(response.status_code, 200)
            self.assertEqual(self.client.get(reverse("me")).json(), {"email": "new@fr.com"})
        expected_data = {"email": "new@fr.com"}
        self.assertEqual(response.json(), expected_data)
