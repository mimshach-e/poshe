import hashlib
import requests
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand

from products.models import Product, ProductImage

# Curated Unsplash images (stock, license-friendly). Two images per product+color.
IMAGE_MAP = {
    "oversized-logo-hoodie": {
        "Black": [
            "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Heather Grey": [
            "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1542406775-ade58c52d2e4?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Navy": [
            "https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1565693413579-8ff3fdc1b03b?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
    },
    "classic-fit-sweatshirt": {
        "Black": [
            "https://images.unsplash.com/photo-1578587018452-892bacefd3f2?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1554568218-0f1715e72254?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "White": [
            "https://images.unsplash.com/photo-1620799139834-6b8f844fbe61?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Olive": [
            "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
    },
    "cuffed-fleece-sweatpants": {
        "Black": [
            "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1517438476312-10d79c077509?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Heather Grey": [
            "https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1580906853203-f493cea9ff28?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Navy": [
            "https://images.unsplash.com/photo-1584865288642-42078afe6942?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
    },
    "essential-logo-tee": {
        "Black": [
            "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "White": [
            "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1562157873-818bc0726f68?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Burgundy": [
            "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
    },
    "cropped-box-tee": {
        "Black": [
            "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1618354691438-25bc04584c23?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "White": [
            "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
    },
    "wide-leg-baggy-jean": {
        "Light Wash": [
            "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1475178626620-a4d074967452?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Dark Wash": [
            "https://images.unsplash.com/photo-1542272604-787c3835535d?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Black Denim": [
            "https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
    },
    "court-low-sneaker": {
        "White/Black": [
            "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Triple Black": [
            "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
    },
    "cozy-knit-two-piece-set": {
        "Black": [
            "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Heather Grey": [
            "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
        "Burgundy": [
            "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=1000&h=1250&fit=crop&auto=format&q=80",
            "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=1000&h=1250&fit=crop&auto=format&q=80",
        ],
    },
}


class Command(BaseCommand):
    help = "Downloads curated Unsplash stock images and assigns them to product variants by color"

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true", help="Redownload even if a local image exists")
        parser.add_argument("--slug", help="Only process one product slug")

    def handle(self, *args, **options):
        force = options["force"]
        only_slug = options.get("slug")
        cache: dict[str, bytes] = {}
        updated_products = 0
        updated_images = 0

        products = Product.objects.prefetch_related("variants__images").all()
        if only_slug:
            products = products.filter(slug=only_slug)

        for product in products:
            mapping = IMAGE_MAP.get(product.slug)
            if not mapping:
                self.stdout.write(self.style.WARNING(f"skip {product.slug}: no image mapping"))
                continue

            product_changed = False
            for variant in product.variants.all():
                urls = mapping.get(variant.color)
                if not urls:
                    self.stdout.write(
                        self.style.WARNING(f"  skip {product.slug} {variant.color}: no color mapping")
                    )
                    continue

                images = list(variant.images.order_by("-is_primary", "sort_order", "id"))
                # Ensure we have at least len(urls) image rows
                while len(images) < len(urls):
                    img = ProductImage.objects.create(
                        variant=variant,
                        alt_text=f"{product.name} - {variant.size} / {variant.color}",
                        is_primary=len(images) == 0,
                        sort_order=len(images),
                    )
                    images.append(img)

                for idx, url in enumerate(urls):
                    img = images[idx]
                    if img.image and not force and not img.image_url:
                        continue
                    data = self._download(url, cache)
                    ext = "jpg"
                    digest = hashlib.sha1(url.encode("utf-8")).hexdigest()[:10]
                    color_slug = variant.color.lower().replace("/", "-").replace(" ", "-")
                    filename = f"{product.slug}-{color_slug}-{idx + 1}-{digest}.{ext}"
                    img.image.save(filename, ContentFile(data), save=False)
                    img.image_url = ""
                    img.alt_text = f"{product.name} - {variant.color}"
                    img.is_primary = idx == 0
                    img.sort_order = idx
                    if not img.width or not img.height:
                        img.width, img.height = 1000, 1250
                    img.save()
                    updated_images += 1
                    product_changed = True

                # Remove extra old placeholder images beyond what we set
                for extra in images[len(urls):]:
                    extra.delete()

            if product_changed:
                updated_products += 1
                self.stdout.write(self.style.SUCCESS(f"updated {product.slug}"))

        self.stdout.write(
            self.style.SUCCESS(
                f"Done. Updated {updated_images} images across {updated_products} products."
            )
        )

    def _download(self, url: str, cache: dict[str, bytes]) -> bytes:
        if url in cache:
            return cache[url]
        resp = requests.get(url, timeout=30, headers={"User-Agent": "Mozilla/5.0"})
        resp.raise_for_status()
        cache[url] = resp.content
        return resp.content
