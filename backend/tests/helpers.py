from django.urls import reverse


def register(client, email="fr@fr.com", password="fr"):
    """Registers a user through the API and returns the token from the response."""
    response = client.post(reverse("register"), data={"email": email, "password": password}, format="json")
    return response.json()["token"]


def auth(client, token):
    client.credentials(HTTP_AUTHORIZATION=f"Token {token}")


RESEARCH = {
    "product_name": "Nintendo Switch",
    "category": "Video Games",
    "condition": "used",
    "target_purchase_price": "150.00",
    "expected_resale_price": "210.00",
}

INVENTORY = {
    "product_name": "Nintendo Switch",
    "category": "Video Games",
    "purchase_price": "150.00",
    "date_purchased": "2026-12-01",
}
