"""
User story: As a reseller, I want to save my research so that I can review it later.

POST to "all_research" with a valid body returns 201 with the saved research, including a
server-computed estimated_profit (expected resale - target purchase) and date_researched.
GET to "all_research" lists only the logged in user's research, and supports ?category=.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, RESEARCH


class Test_research_create_and_list(APITestCase):
    def test_015_create_and_list(self):
        auth(self.client, register(self.client))
        response = self.client.post(reverse("all_research"), data=RESEARCH, format="json")
        with self.subTest():
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.json()["estimated_profit"], "60.00")
            self.assertIn("date_researched", response.json())
        listed = self.client.get(reverse("all_research"))
        with self.subTest():
            self.assertEqual(listed.status_code, 200)
            self.assertEqual(len(listed.json()), 1)
        self.assertEqual(len(self.client.get(reverse("all_research") + "?category=video games").json()), 1)
        self.assertEqual(len(self.client.get(reverse("all_research") + "?category=books").json()), 0)
