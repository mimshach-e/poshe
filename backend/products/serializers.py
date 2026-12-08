from django.utils.text import slugify
from rest_framework import serializers
from .models import Category, Product, ProductVariant, ProductImage


class ProductImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "image_url", "alt_text", "width", "height", "is_primary"]

    def get_image_url(self, obj):
        request = self.context.get("request")
        if obj.image:
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return obj.image_url


class ProductVariantSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = ProductVariant
        fields = [
            "id", "title", "size", "color", "sku",
            "available_for_sale", "stock_quantity",
            "price_adjustment", "price", "sort_order", "images",
        ]


class ProductListSerializer(serializers.ModelSerializer):
    category = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    primary_image = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "description", "category",
            "base_price", "tags", "featured", "created_at", "primary_image",
        ]

    def get_primary_image(self, obj):
        variant = next(iter(obj.variants.all()), None)
        if variant:
            # ProductImage.Meta orders by -is_primary, sort_order, so the
            # first prefetched image is the intended primary image.
            image = next(iter(variant.images.all()), None)
            if image:
                url = image.url
                request = self.context.get("request")
                if url and url.startswith("/") and request:
                    url = request.build_absolute_uri(url)
                return {
                    "url": url,
                    "alt_text": image.alt_text,
                    "width": image.width,
                    "height": image.height,
                }
        return None


class ProductDetailSerializer(serializers.ModelSerializer):
    category = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "description", "description_html",
            "category", "base_price", "tags", "featured",
            "variants", "created_at", "updated_at",
        ]


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]


# --- Admin serializers ---


class AdminCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]

    def create(self, validated_data):
        if not validated_data.get("slug"):
            validated_data["slug"] = slugify(validated_data["name"])
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if not validated_data.get("slug"):
            validated_data["slug"] = slugify(validated_data["name"])
        return super().update(instance, validated_data)


class AdminProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = [
            "id", "title", "size", "color", "sku",
            "available_for_sale", "stock_quantity",
            "price_adjustment", "sort_order",
        ]


class AdminProductSerializer(serializers.ModelSerializer):
    category = serializers.SlugRelatedField(
        slug_field="slug", queryset=Category.objects.all()
    )
    variants = AdminProductVariantSerializer(many=True, required=False)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "description", "description_html",
            "category", "base_price", "tags", "featured", "variants", "image_url",
        ]
        extra_kwargs = {"slug": {"required": False}}

    def get_image_url(self, obj):
        variant = next(iter(obj.variants.all()), None)
        if not variant:
            return None
        image = next(iter(variant.images.all()), None)
        if not image:
            return None
        url = image.url
        request = self.context.get("request")
        if url and url.startswith("/") and request:
            return request.build_absolute_uri(url)
        return url or None

    def _prepare_variant(self, product, vdata, index, instance_id=None):
        vdata = dict(vdata)
        vdata.pop("id", None)
        sku = (vdata.get("sku") or "").strip()
        if not sku:
            base = slugify(f"{product.slug}-{vdata.get('size','')}-{vdata.get('color','')}-{index+1}")
            sku = base or f"{product.slug}-v{index+1}"
        candidate = sku
        n = 2
        while True:
            qs = ProductVariant.objects.filter(sku=candidate)
            if instance_id:
                qs = qs.exclude(id=instance_id)
            if not qs.exists():
                break
            candidate = f"{sku}-{n}"
            n += 1
        vdata["sku"] = candidate
        if not vdata.get("title"):
            vdata["title"] = " / ".join([p for p in [vdata.get("size",""), vdata.get("color","")] if p])
        vdata.setdefault("sort_order", index)
        return vdata

    def create(self, validated_data):
        if not validated_data.get("slug"):
            validated_data["slug"] = slugify(validated_data["name"])
        variants_data = validated_data.pop("variants", [])
        product = Product.objects.create(**validated_data)
        for i, vdata in enumerate(variants_data):
            ProductVariant.objects.create(product=product, **self._prepare_variant(product, vdata, i))

        return product

    def update(self, instance, validated_data):
        if not validated_data.get("slug"):
            validated_data["slug"] = slugify(validated_data["name"])
        variants_data = validated_data.pop("variants", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if variants_data is not None:
            # preserve existing variant IDs where possible by matching size+color, else recreate
            existing = list(instance.variants.all())
            kept_ids = set()
            for i, vdata in enumerate(variants_data):
                vdata = dict(vdata)
                match = None
                vid = vdata.get("id")
                if vid:
                    match = next((v for v in existing if v.id == vid), None)
                if not match:
                    match = next((v for v in existing if v.id not in kept_ids and v.size == (vdata.get("size") or "") and v.color == (vdata.get("color") or "")), None)
                prepared = self._prepare_variant(instance, vdata, i, instance_id=getattr(match, "id", None))
                if match:
                    for k, val in prepared.items():
                        setattr(match, k, val)
                    match.save()
                    kept_ids.add(match.id)
                else:
                    new_v = ProductVariant.objects.create(product=instance, **prepared)
                    kept_ids.add(new_v.id)
            # delete removed variants; move their images to first kept variant
            removed = [v for v in existing if v.id not in kept_ids]
            if removed:
                first = instance.variants.filter(id__in=kept_ids).order_by("sort_order", "id").first() or instance.variants.order_by("sort_order", "id").first()
                for v in removed:
                    if first and first.id != v.id:
                        v.images.update(variant=first)
                    v.delete()

        return instance
