from decimal import Decimal

from rest_framework.test import APITestCase

from .models import Category, Product, ProductImage, ProductVariant


class ProductApiTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Hoodies", slug="hoodies")
        self.product = Product.objects.create(
            name="Oversized Hoodie",
            slug="oversized-hoodie",
            description="Heavyweight cotton hoodie",
            description_html="<p>Heavyweight cotton hoodie</p>",
            category=self.category,
            base_price=Decimal("89.99"),
            tags="bestseller,new",
            featured=True,
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            title="M / Black",
            size="M",
            color="Black",
            sku="oversized-hoodie-m-black",
            stock_quantity=5,
        )
        ProductImage.objects.create(
            variant=self.variant,
            image_url="https://example.com/hoodie.jpg",
            alt_text="Hoodie",
            width=800,
            height=1000,
            is_primary=True,
        )

    def test_list_products(self):
        response = self.client.get("/api/products/")

        self.assertEqual(response.status_code, 200)
        results = response.json()["results"]
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["slug"], "oversized-hoodie")
        self.assertEqual(
            results[0]["primary_image"]["url"], "https://example.com/hoodie.jpg"
        )

    def test_product_detail_and_price(self):
        response = self.client.get("/api/products/oversized-hoodie/")

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["name"], "Oversized Hoodie")
        self.assertEqual(Decimal(data["variants"][0]["price"]), Decimal("89.99"))

    def test_search_and_category_filter(self):
        response = self.client.get("/api/products/?search=bestseller")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["results"]), 1)

        response = self.client.get("/api/products/?category=hoodies")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["results"]), 1)

        response = self.client.get("/api/products/?category=missing")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["results"]), 0)

    def test_missing_product_returns_404(self):
        response = self.client.get("/api/products/does-not-exist/")
        self.assertEqual(response.status_code, 404)
