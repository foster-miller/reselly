"""
User story: As a logged in user, if I try to change my email to something that is not an
email address, I want to be told so that my account never ends up with invalid data.

The test registers "fr@fr.com" and sends the token in the Authorization header
("Token <key>"), then sends a PATCH request to the endpoint named "me" with the body
{"email": "not-an-email"}.

The endpoint must respond with a status code of 400 and a body that has an "email" key
describing the problem. The user's email must not change.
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


class Test_me_patch_fail_invalid_email(APITestCase):
    def test_013_me_patch_fail_invalid_email(self):
        token = register(self.client)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        response = self.client.patch(
            reverse("me"),
            data={"email": "not-an-email"},
            format="json",
        )
        with self.subTest():
            self.assertEqual(response.status_code, 400)
            self.assertEqual(self.client.get(reverse("me")).json(), {"email": "fr@fr.com"})
        self.assertIn("email", response.json())
