from django.contrib import admin
from django.utils.html import format_html
from .models import Category, Product, ProductVariant, ProductImage


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ["image", "image_url", "alt_text", "is_primary", "sort_order", "image_preview"]
    readonly_fields = ["image_preview"]

    def image_preview(self, obj):
        url = obj.url
        if url:
            return format_html('<img src="{}" style="max-height: 80px; max-width: 80px;" />', url)
        return ""
    image_preview.short_description = "Preview"


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1
    show_change_link = True
    fields = ["size", "color", "sku", "available_for_sale", "stock_quantity", "price_adjustment", "sort_order"]
    readonly_fields = ["variant_images"]

    def variant_images(self, obj):
        images = obj.images.filter(is_primary=True)[:1]
        if images:
            url = images[0].url
            return format_html('<img src="{}" style="max-height: 40px; max-width: 40px; border-radius: 4px;" />', url)
        count = obj.images.count()
        return f"{count} image(s)" if count else "No images"
    variant_images.short_description = "Images"


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "category", "base_price", "featured", "created_at", "product_image"]
    list_filter = ["category", "featured"]
    search_fields = ["name", "description"]
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ProductVariantInline]

    def product_image(self, obj):
        variant = obj.variants.filter(images__is_primary=True).first()
        if variant:
            img = variant.images.filter(is_primary=True).first()
            if img and img.url:
                return format_html('<img src="{}" style="max-height: 40px; max-width: 40px; border-radius: 4px;" />', img.url)
        return ""
    product_image.short_description = "Image"


@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = ["__str__", "product", "price", "stock_quantity", "available_for_sale", "thumb"]
    list_filter = ["product__category", "available_for_sale"]
    search_fields = ["sku", "product__name"]
    autocomplete_fields = ["product"]
    inlines = [ProductImageInline]
    fieldsets = [
        (None, {"fields": ["product", "title", "size", "color", "sku"]}),
        ("Pricing & Stock", {"fields": ["price_adjustment", "stock_quantity", "available_for_sale", "sort_order"]}),
    ]

    def price(self, obj):
        return f"${obj.price:.2f}"
    price.short_description = "Price"

    def thumb(self, obj):
        img = obj.images.filter(is_primary=True).first()
        if img and img.url:
            return format_html('<img src="{}" style="max-height: 40px; max-width: 40px; border-radius: 4px;" />', img.url)
        return ""
    thumb.short_description = "Image"
