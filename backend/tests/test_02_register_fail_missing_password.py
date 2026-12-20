"""
User story: As a visitor, if I forget to send a password when registering, I want to be told
what is wrong with my request so that I can fix it, and no account should be created.

The test sends a POST request to the endpoint named "register" with the body
{"email": "fr@fr.com"} (no password).

The endpoint must respond with a status code of 400 and a body that has a "password" key
describing the problem. No token may be created.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework.authtoken.models import Token


class Test_register_fail_missing_password(APITestCase):
    def test_002_register_fail_missing_password(self):
        response = self.client.post(
            reverse("register"),
            data={"email": "fr@fr.com"},
            format="json",
        )
        with self.subTest():
            self.assertEqual(response.status_code, 400)
            self.assertEqual(Token.objects.count(), 0)
        self.assertIn("password", response.json())
