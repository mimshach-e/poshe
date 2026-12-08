from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=50)
    slug = models.SlugField(unique=True)

    class Meta:
        verbose_name_plural = "Categories"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    description_html = models.TextField(blank=True)
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name="products")
    base_price = models.DecimalField(max_digits=10, decimal_places=2)
    tags = models.TextField(blank=True, help_text="Comma-separated tags for search/filter")
    featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name


class ProductVariant(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    title = models.CharField(max_length=100, blank=True)
    size = models.CharField(max_length=10, blank=True)
    color = models.CharField(max_length=30, blank=True)
    sku = models.CharField(max_length=50, unique=True, blank=True)
    available_for_sale = models.BooleanField(default=True)
    stock_quantity = models.PositiveIntegerField(default=0)
    price_adjustment = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ["sort_order"]

    def __str__(self):
        return f"{self.product.name} - {self.size} / {self.color}"

    @property
    def price(self):
        return self.product.base_price + self.price_adjustment


def _upload_path(instance: "ProductImage", filename: str) -> str:
    variant = instance.variant
    prefix = f"{variant.product.slug}/{variant.sku}" if variant.sku else f"variant_{variant.id}"
    return f"products/{prefix}/{filename}"


class ProductImage(models.Model):
    variant = models.ForeignKey(ProductVariant, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to=_upload_path, max_length=500, blank=True)
    image_url = models.URLField(max_length=500, blank=True, help_text="External URL (Cloudinary, etc.) — used if no image file uploaded")
    alt_text = models.CharField(max_length=200, blank=True)
    width = models.IntegerField(default=0, editable=False)
    height = models.IntegerField(default=0, editable=False)
    is_primary = models.BooleanField(default=False)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ["-is_primary", "sort_order"]

    def __str__(self):
        return f"Image for {self.variant}"

    def save(self, *args, **kwargs):
        if self.image and not (self.width and self.height):
            try:
                from PIL import Image as PILImage
                img = PILImage.open(self.image)
                self.width, self.height = img.size
            except Exception:
                pass
        super().save(*args, **kwargs)

    @property
    def url(self) -> str:
        if self.image:
            return self.image.url
        return self.image_url
