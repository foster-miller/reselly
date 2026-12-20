"""
User story: As a visitor who is not logged in, I want to be refused when I try to update
user information so that nobody can change an account without logging in.

The test sends a PATCH request to the endpoint named "me" with the body
{"email": "new@fr.com"} and NO Authorization header.

The endpoint must respond with a status code of 401 and the body
{"detail": "Authentication credentials were not provided."}.
"""

from django.urls import reverse
from rest_framework.test import APITestCase


class Test_me_patch_fail_no_token(APITestCase):
    def test_014_me_patch_fail_no_token(self):
        response = self.client.patch(
            reverse("me"),
            data={"email": "new@fr.com"},
            format="json",
        )
        with self.subTest():
            self.assertEqual(response.status_code, 401)
        expected_data = {
            "detail": "Authentication credentials were not provided."
        }
        self.assertEqual(response.json(), expected_data)
