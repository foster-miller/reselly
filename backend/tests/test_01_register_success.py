"""
User story: As a visitor to the app, I want to register with my email and a password
so that I have an account, a token to start appping with.

The test sends a POST request to the endpoint named "register" with the body
{"email": "fr@fr.com", "password": "fr"} and no Authorization header.

The endpoint must respond with a status code of 201 and the body
{"client": "fr@fr.com", "token": "<the key of the token created for the user>"}.
Registering must create exactly one token.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework.authtoken.models import Token


class Test_register_success(APITestCase):
    def test_001_register_success(self):
        response = self.client.post(
            reverse("register"),
            data={"email": "fr@fr.com", "password": "fr"},
            format="json",
        )
        with self.subTest():
            self.assertEqual(response.status_code, 201)
            self.assertEqual(Token.objects.count(), 1)
        expected_data = {"client": "fr@fr.com", "token": Token.objects.get().key}
        self.assertEqual(response.json(), expected_data)
