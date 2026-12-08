from django.core.management.base import BaseCommand
from products.models import Category, Product, ProductVariant, ProductImage


CATEGORIES = [
    {"name": "Hoodies", "slug": "hoodies"},
    {"name": "Sweatshirts", "slug": "sweatshirts"},
    {"name": "Sweatpants", "slug": "sweatpants"},
    {"name": "T-Shirts", "slug": "t-shirts"},
    {"name": "Crop-Tops", "slug": "crop-tops"},
    {"name": "Baggy Jeans", "slug": "baggy-jeans"},
    {"name": "Sneakers", "slug": "sneakers"},
    {"name": "2-Pieces", "slug": "2-pieces"},
]

SIZES = ["XS", "S", "M", "L", "XL", "XXL"]
COLORS = ["Black", "White", "Heather Grey", "Navy", "Olive", "Burgundy"]

PRODUCTS = [
    {
        "name": "Oversized Logo Hoodie",
        "slug": "oversized-logo-hoodie",
        "description": "Premium heavyweight cotton hoodie with signature Poshe branding. Drop-shoulder construction with ribbed cuffs and hem. Features a kangaroo pocket with hidden media channel.",
        "description_html": "<p>Premium heavyweight cotton hoodie with signature Poshe branding. Drop-shoulder construction with ribbed cuffs and hem. Features a kangaroo pocket with hidden media channel.</p>",
        "category": "Hoodies",
        "base_price": 89.99,
        "featured": True,
        "tags": "bestseller,new",
        "variants": [
            {"size": "S", "color": "Black", "price_adj": 0, "stock": 25},
            {"size": "M", "color": "Black", "price_adj": 0, "stock": 50},
            {"size": "L", "color": "Black", "price_adj": 0, "stock": 45},
            {"size": "XL", "color": "Black", "price_adj": 2, "stock": 30},
            {"size": "S", "color": "Heather Grey", "price_adj": 0, "stock": 15},
            {"size": "M", "color": "Heather Grey", "price_adj": 0, "stock": 40},
            {"size": "L", "color": "Heather Grey", "price_adj": 0, "stock": 35},
            {"size": "XL", "color": "Heather Grey", "price_adj": 2, "stock": 20},
            {"size": "S", "color": "Navy", "price_adj": 0, "stock": 10},
            {"size": "M", "color": "Navy", "price_adj": 0, "stock": 30},
            {"size": "L", "color": "Navy", "price_adj": 0, "stock": 25},
            {"size": "XL", "color": "Navy", "price_adj": 2, "stock": 15},
        ],
    },
    {
        "name": "Classic Fit Sweatshirt",
        "slug": "classic-fit-sweatshirt",
        "description": "Timeless crewneck sweatshirt crafted from mid-weight french terry. Clean finish with minimal Poshe embroidery at the chest.",
        "description_html": "<p>Timeless crewneck sweatshirt crafted from mid-weight french terry. Clean finish with minimal Poshe embroidery at the chest.</p>",
        "category": "Sweatshirts",
        "base_price": 74.99,
        "featured": True,
        "tags": "bestseller",
        "variants": [
            {"size": "S", "color": "Black", "price_adj": 0, "stock": 20},
            {"size": "M", "color": "Black", "price_adj": 0, "stock": 45},
            {"size": "L", "color": "Black", "price_adj": 0, "stock": 40},
            {"size": "XL", "color": "Black", "price_adj": 2, "stock": 25},
            {"size": "S", "color": "White", "price_adj": 0, "stock": 15},
            {"size": "M", "color": "White", "price_adj": 0, "stock": 35},
            {"size": "L", "color": "White", "price_adj": 0, "stock": 30},
            {"size": "XL", "color": "White", "price_adj": 2, "stock": 18},
            {"size": "S", "color": "Olive", "price_adj": 0, "stock": 12},
            {"size": "M", "color": "Olive", "price_adj": 0, "stock": 28},
            {"size": "L", "color": "Olive", "price_adj": 0, "stock": 22},
            {"size": "XL", "color": "Olive", "price_adj": 2, "stock": 10},
        ],
    },
    {
        "name": "Cuffed Fleece Sweatpants",
        "slug": "cuffed-fleece-sweatpants",
        "description": "Relaxed-fit sweatpants with elastic cuffs, drawstring waist, and side pockets. Made from heavyweight brushed fleece for maximum comfort.",
        "description_html": "<p>Relaxed-fit sweatpants with elastic cuffs, drawstring waist, and side pockets. Made from heavyweight brushed fleece for maximum comfort.</p>",
        "category": "Sweatpants",
        "base_price": 69.99,
        "featured": False,
        "tags": "new",
        "variants": [
            {"size": "S", "color": "Black", "price_adj": 0, "stock": 30},
            {"size": "M", "color": "Black", "price_adj": 0, "stock": 55},
            {"size": "L", "color": "Black", "price_adj": 0, "stock": 45},
            {"size": "XL", "color": "Black", "price_adj": 2, "stock": 20},
            {"size": "S", "color": "Heather Grey", "price_adj": 0, "stock": 20},
            {"size": "M", "color": "Heather Grey", "price_adj": 0, "stock": 40},
            {"size": "L", "color": "Heather Grey", "price_adj": 0, "stock": 30},
            {"size": "XL", "color": "Heather Grey", "price_adj": 2, "stock": 15},
            {"size": "M", "color": "Navy", "price_adj": 0, "stock": 25},
            {"size": "L", "color": "Navy", "price_adj": 0, "stock": 20},
        ],
    },
    {
        "name": "Essential Logo Tee",
        "slug": "essential-logo-tee",
        "description": "Your new favorite t-shirt. Pre-shrunk 100% ring-spun cotton with a relaxed fit. Features a large Poshe screen print on the back.",
        "description_html": "<p>Your new favorite t-shirt. Pre-shrunk 100% ring-spun cotton with a relaxed fit. Features a large Poshe screen print on the back.</p>",
        "category": "T-Shirts",
        "base_price": 39.99,
        "featured": True,
        "tags": "bestseller,essential",
        "variants": [
            {"size": "S", "color": "Black", "price_adj": 0, "stock": 50},
            {"size": "M", "color": "Black", "price_adj": 0, "stock": 100},
            {"size": "L", "color": "Black", "price_adj": 0, "stock": 80},
            {"size": "XL", "color": "Black", "price_adj": 0, "stock": 40},
            {"size": "XXL", "color": "Black", "price_adj": 2, "stock": 20},
            {"size": "S", "color": "White", "price_adj": 0, "stock": 40},
            {"size": "M", "color": "White", "price_adj": 0, "stock": 90},
            {"size": "L", "color": "White", "price_adj": 0, "stock": 70},
            {"size": "XL", "color": "White", "price_adj": 0, "stock": 35},
            {"size": "XXL", "color": "White", "price_adj": 2, "stock": 15},
            {"size": "S", "color": "Burgundy", "price_adj": 0, "stock": 25},
            {"size": "M", "color": "Burgundy", "price_adj": 0, "stock": 50},
            {"size": "L", "color": "Burgundy", "price_adj": 0, "stock": 40},
            {"size": "XL", "color": "Burgundy", "price_adj": 0, "stock": 20},
        ],
    },
    {
        "name": "Cropped Box Tee",
        "slug": "cropped-box-tee",
        "description": "Trending cropped silhouette in heavyweight cotton. Relaxed boxy fit with a ribbed neckline. Signature Poshe graphic on front.",
        "description_html": "<p>Trending cropped silhouette in heavyweight cotton. Relaxed boxy fit with a ribbed neckline. Signature Poshe graphic on front.</p>",
        "category": "Crop-Tops",
        "base_price": 34.99,
        "featured": True,
        "tags": "trending,new",
        "variants": [
            {"size": "XS", "color": "Black", "price_adj": 0, "stock": 15},
            {"size": "S", "color": "Black", "price_adj": 0, "stock": 35},
            {"size": "M", "color": "Black", "price_adj": 0, "stock": 40},
            {"size": "L", "color": "Black", "price_adj": 0, "stock": 25},
            {"size": "XS", "color": "White", "price_adj": 0, "stock": 10},
            {"size": "S", "color": "White", "price_adj": 0, "stock": 30},
            {"size": "M", "color": "White", "price_adj": 0, "stock": 35},
            {"size": "L", "color": "White", "price_adj": 0, "stock": 20},
        ],
    },
    {
        "name": "Wide-Leg Baggy Jean",
        "slug": "wide-leg-baggy-jean",
        "description": "Y2K-inspired wide-leg jeans with a mid-rise waist. Crafted from rigid denim with a slight stretch for comfort. Features classic 5-pocket construction.",
        "description_html": "<p>Y2K-inspired wide-leg jeans with a mid-rise waist. Crafted from rigid denim with a slight stretch for comfort. Features classic 5-pocket construction.</p>",
        "category": "Baggy Jeans",
        "base_price": 94.99,
        "featured": False,
        "tags": "trending",
        "variants": [
            {"size": "XS", "color": "Light Wash", "price_adj": 0, "stock": 10},
            {"size": "S", "color": "Light Wash", "price_adj": 0, "stock": 25},
            {"size": "M", "color": "Light Wash", "price_adj": 0, "stock": 35},
            {"size": "L", "color": "Light Wash", "price_adj": 0, "stock": 20},
            {"size": "XL", "color": "Light Wash", "price_adj": 2, "stock": 10},
            {"size": "S", "color": "Dark Wash", "price_adj": 0, "stock": 20},
            {"size": "M", "color": "Dark Wash", "price_adj": 0, "stock": 30},
            {"size": "L", "color": "Dark Wash", "price_adj": 0, "stock": 20},
            {"size": "XL", "color": "Dark Wash", "price_adj": 2, "stock": 8},
            {"size": "S", "color": "Black Denim", "price_adj": 5, "stock": 15},
            {"size": "M", "color": "Black Denim", "price_adj": 5, "stock": 25},
            {"size": "L", "color": "Black Denim", "price_adj": 5, "stock": 18},
        ],
    },
    {
        "name": "Court Low Sneaker",
        "slug": "court-low-sneaker",
        "description": "Minimalist court-inspired low-top sneaker with a premium leather upper. Memory foam insole and rubber cupsole for all-day wear. Poshe branding on heel tab and tongue.",
        "description_html": "<p>Minimalist court-inspired low-top sneaker with a premium leather upper. Memory foam insole and rubber cupsole for all-day wear. Poshe branding on heel tab and tongue.</p>",
        "category": "Sneakers",
        "base_price": 129.99,
        "featured": True,
        "tags": "bestseller,new",
        "variants": [
            {"size": "S", "color": "White/Black", "price_adj": 0, "stock": 30},
            {"size": "M", "color": "White/Black", "price_adj": 0, "stock": 60},
            {"size": "L", "color": "White/Black", "price_adj": 0, "stock": 50},
            {"size": "XL", "color": "White/Black", "price_adj": 0, "stock": 25},
            {"size": "S", "color": "Triple Black", "price_adj": 10, "stock": 20},
            {"size": "M", "color": "Triple Black", "price_adj": 10, "stock": 40},
            {"size": "L", "color": "Triple Black", "price_adj": 10, "stock": 35},
            {"size": "XL", "color": "Triple Black", "price_adj": 10, "stock": 15},
        ],
    },
    {
        "name": "Cozy Knit Two-Piece Set",
        "slug": "cozy-knit-two-piece-set",
        "description": "Matching knit set featuring a relaxed crewneck sweater and wide-leg pants. Made from a soft cotton-acrylic blend with ribbed finishes. Wear together or mix and match.",
        "description_html": "<p>Matching knit set featuring a relaxed crewneck sweater and wide-leg pants. Made from a soft cotton-acrylic blend with ribbed finishes. Wear together or mix and match.</p>",
        "category": "2-Pieces",
        "base_price": 149.99,
        "featured": True,
        "tags": "bestseller,trending",
        "variants": [
            {"size": "S", "color": "Black", "price_adj": 0, "stock": 15},
            {"size": "M", "color": "Black", "price_adj": 0, "stock": 30},
            {"size": "L", "color": "Black", "price_adj": 0, "stock": 25},
            {"size": "XL", "color": "Black", "price_adj": 0, "stock": 10},
            {"size": "S", "color": "Heather Grey", "price_adj": 0, "stock": 12},
            {"size": "M", "color": "Heather Grey", "price_adj": 0, "stock": 25},
            {"size": "L", "color": "Heather Grey", "price_adj": 0, "stock": 20},
            {"size": "XL", "color": "Heather Grey", "price_adj": 0, "stock": 8},
            {"size": "M", "color": "Burgundy", "price_adj": 10, "stock": 20},
            {"size": "L", "color": "Burgundy", "price_adj": 10, "stock": 15},
        ],
    },
]

class Command(BaseCommand):
    help = "Seeds the database with Poshe catalog data"

    def handle(self, *args, **options):
        self._create_categories()
        self._create_products()
        self.stdout.write(self.style.SUCCESS("Seed complete. Run `python manage.py seed_real_images` to download product images."))

    def _create_categories(self):
        for cat in CATEGORIES:
            Category.objects.update_or_create(
                slug=cat["slug"],
                defaults={"name": cat["name"]},
            )
        self.stdout.write(f"  Created {len(CATEGORIES)} categories")

    def _create_products(self):
        created = 0
        for data in PRODUCTS:
            category = Category.objects.get(slug=data["category"].lower().replace(" ", "-"))
            product, was_created = Product.objects.update_or_create(
                slug=data["slug"],
                defaults={
                    "name": data["name"],
                    "description": data["description"],
                    "description_html": data["description_html"],
                    "category": category,
                    "base_price": data["base_price"],
                    "tags": data["tags"],
                    "featured": data["featured"],
                },
            )

            existing_variant_ids = set(product.variants.values_list("id", flat=True))

            variant_sort = 0
            for vdata in data["variants"]:
                title = f"{vdata['size']} / {vdata['color']}"
                sku = f"{data['slug']}-{vdata['size']}-{vdata['color']}".replace(" ", "-").lower()

                variant, _ = ProductVariant.objects.update_or_create(
                    sku=sku,
                    defaults={
                        "product": product,
                        "title": title,
                        "size": vdata["size"],
                        "color": vdata["color"],
                        "available_for_sale": vdata["stock"] > 0,
                        "stock_quantity": vdata["stock"],
                        "price_adjustment": vdata["price_adj"],
                        "sort_order": variant_sort,
                    },
                )
                existing_variant_ids.discard(variant.id)
                variant_sort += 1

            ProductVariant.objects.filter(id__in=existing_variant_ids).delete()
            created += 1
            status = "Created" if was_created else "Updated"
            self.stdout.write(f"  {status}: {data['name']}")

        self.stdout.write(f"  {created} products seeded")
