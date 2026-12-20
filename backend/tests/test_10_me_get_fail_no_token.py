"""
User story: As a visitor who is not logged in, I want to be refused when I ask for user
information so that account details are never shown to anonymous visitors.

The test sends a GET request to the endpoint named "me" with NO Authorization header.

The endpoint must respond with a status code of 401 and the body
{"detail": "Authentication credentials were not provided."}.
"""

from django.urls import reverse
from rest_framework.test import APITestCase


class Test_me_get_fail_no_token(APITestCase):
    def test_010_me_get_fail_no_token(self):
        response = self.client.get(reverse("me"))
        with self.subTest():
            self.assertEqual(response.status_code, 401)
        expected_data = {
            "detail": "Authentication credentials were not provided."
        }
        self.assertEqual(response.json(), expected_data)
