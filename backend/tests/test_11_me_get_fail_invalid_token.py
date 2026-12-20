"""
User story: As a user whose token is no longer valid (or was made up), I want to be refused
so that a bad token never gives access to an account.

The test sends the header "Authorization: Token not-a-real-token" and a GET request to the
endpoint named "me".

The endpoint must respond with a status code of 401 and the body {"detail": "Invalid token."}.
"""

from django.urls import reverse
from rest_framework.test import APITestCase


class Test_me_get_fail_invalid_token(APITestCase):
    def test_011_me_get_fail_invalid_token(self):
        self.client.credentials(HTTP_AUTHORIZATION="Token not-a-real-token")
        response = self.client.get(reverse("me"))
        with self.subTest():
            self.assertEqual(response.status_code, 401)
        expected_data = {"detail": "Invalid token."}
        self.assertEqual(response.json(), expected_data)
