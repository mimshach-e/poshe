from decimal import Decimal

from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from products.models import Category, Product, ProductVariant

from .models import Order


class CartAndOrderApiTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="T-Shirts", slug="t-shirts")
        self.product = Product.objects.create(
            name="Essential Tee",
            slug="essential-tee",
            category=self.category,
            base_price=Decimal("40.00"),
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            title="M / Black",
            size="M",
            color="Black",
            sku="essential-tee-m-black",
            stock_quantity=2,
            available_for_sale=True,
        )
        self.client.defaults["HTTP_X_SESSION_ID"] = "test-session-id"

    def add_item(self, quantity=1):
        return self.client.post(
            "/api/orders/cart/add/",
            {"variant_id": self.variant.id, "quantity": quantity},
            format="json",
        )

    def test_cart_includes_product_details(self):
        response = self.add_item()

        self.assertEqual(response.status_code, 200)
        item = response.json()["items"][0]
        self.assertEqual(item["variant"]["product"]["name"], "Essential Tee")
        self.assertEqual(item["variant"]["product"]["slug"], "essential-tee")

    def test_cannot_add_more_than_stock(self):
        response = self.add_item(quantity=2)
        self.assertEqual(response.status_code, 200)

        response = self.add_item(quantity=1)
        self.assertEqual(response.status_code, 400)
        self.assertIn("available", response.json()["error"])

    def test_create_order_decrements_stock_and_clears_cart(self):
        self.add_item(quantity=2)

        response = self.client.post(
            "/api/orders/create/",
            {
                "email": "buyer@example.com",
                "shipping_address": {
                    "name": "Buyer",
                    "address1": "1 Main St",
                    "city": "Accra",
                    "state": "GA",
                    "zip": "00000",
                    "country": "GH",
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        order = Order.objects.get(id=response.json()["id"])
        self.assertEqual(order.status, "pending")
        self.assertEqual(order.items.count(), 1)
        self.assertEqual(order.total_amount, Decimal("96.39"))

        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, 0)
        self.assertFalse(self.variant.available_for_sale)

        cart = self.client.get("/api/orders/cart/")
        self.assertEqual(cart.status_code, 200)
        self.assertEqual(cart.json()["items"], [])

    def test_create_order_with_empty_cart_is_rejected(self):
        response = self.client.post(
            "/api/orders/create/",
            {
                "email": "buyer@example.com",
                "shipping_address": {
                    "name": "Buyer",
                    "address1": "1 Main St",
                    "city": "Accra",
                    "zip": "00000",
                },
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_order_list_requires_auth(self):
        response = self.client.get("/api/orders/")
        self.assertEqual(response.status_code, 401)

        user = User.objects.create_user(username="buyer", password="secret-pass-123")
        self.client.force_authenticate(user=user)
        response = self.client.get("/api/orders/")
        self.assertEqual(response.status_code, 200)
