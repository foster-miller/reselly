"""
User story: As a user, I can change my password and delete my account.

Changing the password needs the current password, enforces Django's password rules and rotates the
token. Deleting the account needs the password and removes all of my data (and only mine).
"""

from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase
from user_app.models import Client
from research_app.models import SavedResearch
from inventory_app.models import InventoryItem
from .helpers import register, auth, RESEARCH, INVENTORY

OLD = "Str0ng-old-pass-1"
NEW = "Str0ng-new-pass-2"
LOCMEM = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}


@override_settings(CACHES=LOCMEM)
class Test_change_password(APITestCase):
  def setUp(self):
    cache.clear()
    self.token = register(self.client, password=OLD)
    auth(self.client, self.token)

  def change(self, old=OLD, new=NEW):
    return self.client.post(reverse("change_password"), {"old_password": old, "new_password": new}, format="json")

  def test_077_change_password_success_rotates_token(self):
    response = self.change()
    self.assertEqual(response.status_code, 200)
    new_token = response.json()["token"]
    self.assertNotEqual(new_token, self.token)
    self.assertEqual(self.client.get(reverse("me")).status_code, 401)  # old token no longer works
    auth(self.client, new_token)
    self.assertEqual(self.client.get(reverse("me")).status_code, 200)

  def test_078_login_uses_the_new_password(self):
    self.change()
    self.client.credentials()
    ok = self.client.post(reverse("login"), {"email": "fr@fr.com", "password": NEW}, format="json")
    old = self.client.post(reverse("login"), {"email": "fr@fr.com", "password": OLD}, format="json")
    self.assertEqual(ok.status_code, 200)
    self.assertEqual(old.status_code, 401)

  def test_079_wrong_old_password_is_400_and_changes_nothing(self):
    response = self.change(old="not-my-password")
    self.assertEqual(response.status_code, 400)
    self.assertIn("old_password", response.json())
    self.assertEqual(self.client.get(reverse("me")).status_code, 200)  # token still valid

  def test_080_weak_new_password_is_rejected(self):
    for weak in ("short", "12345678", "password", ""):
      with self.subTest(new=weak):
        response = self.change(new=weak)
        self.assertEqual(response.status_code, 400)
        self.assertIn("new_password", response.json())

  def test_081_change_password_requires_token(self):
    self.client.credentials()
    self.assertEqual(self.change().status_code, 401)


@override_settings(CACHES=LOCMEM)
class Test_delete_account(APITestCase):
  def setUp(self):
    cache.clear()
    self.token = register(self.client, password=OLD)
    auth(self.client, self.token)
    self.client.post(reverse("all_research"), RESEARCH, format="json")
    self.client.post(reverse("all_inventory"), INVENTORY, format="json")

  def delete(self, password=OLD):
    return self.client.delete(reverse("me"), {"password": password}, format="json")

  def test_082_delete_account_removes_the_user_and_their_data(self):
    self.assertEqual(self.delete().status_code, 204)
    self.assertFalse(Client.objects.filter(email="fr@fr.com").exists())
    self.assertEqual(SavedResearch.objects.count(), 0)
    self.assertEqual(InventoryItem.objects.count(), 0)
    self.client.credentials()
    login = self.client.post(reverse("login"), {"email": "fr@fr.com", "password": OLD}, format="json")
    self.assertEqual(login.status_code, 401)

  def test_083_wrong_or_missing_password_is_400_and_keeps_everything(self):
    self.assertEqual(self.delete(password="nope").status_code, 400)
    self.assertEqual(self.client.delete(reverse("me")).status_code, 400)
    self.assertTrue(Client.objects.filter(email="fr@fr.com").exists())
    self.assertEqual(SavedResearch.objects.count(), 1)

  def test_084_other_users_data_survives(self):
    auth(self.client, register(self.client, email="other@fr.com", password=OLD))
    self.client.post(reverse("all_research"), RESEARCH, format="json")
    auth(self.client, self.token)
    self.assertEqual(self.delete().status_code, 204)
    self.assertEqual(SavedResearch.objects.filter(owner__email="other@fr.com").count(), 1)

  def test_085_delete_account_requires_token(self):
    self.client.credentials()
    self.assertEqual(self.delete().status_code, 401)


  def test_096_password_checks_are_rate_limited(self):
    codes = [self.delete(password="wrong").status_code for _ in range(7)]
    self.assertEqual(codes[:5], [400] * 5)
    self.assertEqual(codes[5:], [429, 429])
    self.assertTrue(Client.objects.filter(email="fr@fr.com").exists())

  def test_097_non_text_password_is_400_not_500(self):
    response = self.client.delete(reverse("me"), {"password": ["a", "b"]}, format="json")
    self.assertEqual(response.status_code, 400)
    change = self.client.post(reverse("change_password"), {"old_password": {"x": 1}, "new_password": 5}, format="json")
    self.assertEqual(change.status_code, 400)


@override_settings(CACHES=LOCMEM)
class Test_patch_me_cannot_change_password(APITestCase):
  def test_098_patch_me_ignores_password_and_still_updates_email(self):
    cache.clear()
    auth(self.client, register(self.client, password=OLD))
    response = self.client.patch(reverse("me"), {"email": "new@fr.com", "password": "Hacked-pass-99"}, format="json")
    self.assertEqual(response.status_code, 200)
    self.assertEqual(response.json()["email"], "new@fr.com")
    self.client.credentials()
    still_old = self.client.post(reverse("login"), {"email": "new@fr.com", "password": OLD}, format="json")
    hacked = self.client.post(reverse("login"), {"email": "new@fr.com", "password": "Hacked-pass-99"}, format="json")
    self.assertEqual(still_old.status_code, 200)
    self.assertEqual(hacked.status_code, 401)
