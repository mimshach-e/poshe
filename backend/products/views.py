from django.db.models import Q
from rest_framework import viewsets, filters, status, parsers
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from .models import Category, Product, ProductVariant, ProductImage
from .serializers import (
    AdminCategorySerializer,
    AdminProductSerializer,
    CategorySerializer,
    ProductListSerializer,
    ProductDetailSerializer,
)

# --- Public viewsets (unchanged) ---


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    lookup_field = "slug"


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Product.objects.prefetch_related("variants__images", "category").all()
    lookup_field = "slug"
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description", "tags", "category__name"]
    ordering_fields = ["created_at", "base_price", "name"]
    ordering = ["-created_at"]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return ProductDetailSerializer
        return ProductListSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.query_params.get("category")
        size = self.request.query_params.get("size")
        color = self.request.query_params.get("color")
        min_price = self.request.query_params.get("min_price")
        max_price = self.request.query_params.get("max_price")
        featured = self.request.query_params.get("featured")

        if category:
            qs = qs.filter(category__slug=category)
        if size:
            qs = qs.filter(variants__size=size)
        if color:
            qs = qs.filter(variants__color=color)
        if min_price:
            qs = qs.filter(base_price__gte=min_price)
        if max_price:
            qs = qs.filter(base_price__lte=max_price)
        if featured:
            qs = qs.filter(featured=True)

        return qs.distinct()

    @action(detail=False)
    def featured(self, request):
        qs = self.get_queryset().filter(featured=True)[:8]
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False)
    def filters(self, request):
        sizes = (
            Product.objects.values_list("variants__size", flat=True)
            .distinct()
            .order_by("variants__size")
        )
        colors = (
            Product.objects.values_list("variants__color", flat=True)
            .distinct()
            .order_by("variants__color")
        )
        return Response({
            "sizes": [s for s in sizes if s],
            "colors": [c for c in colors if c],
        })


# --- Admin views ---


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def admin_categories(request):
    if request.method == "GET":
        categories = Category.objects.all()
        serializer = AdminCategorySerializer(categories, many=True)
        return Response(serializer.data)

    serializer = AdminCategorySerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAdminUser])
def admin_category_detail(request, slug):
    try:
        category = Category.objects.get(slug=slug)
    except Category.DoesNotExist:
        return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        return Response(AdminCategorySerializer(category).data)

    serializer = AdminCategorySerializer(category, data=request.data, partial=request.method == "PATCH")
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def admin_products(request):
    if request.method == "GET":
        products = Product.objects.prefetch_related("variants__images", "category").all()
        serializer = AdminProductSerializer(products, many=True, context={"request": request})
        return Response(serializer.data)

    serializer = AdminProductSerializer(data=request.data, context={"request": request})
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAdminUser])
def admin_product_detail(request, slug):
    try:
        product = Product.objects.prefetch_related("variants__images", "category").get(slug=slug)
    except Product.DoesNotExist:
        return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        return Response(AdminProductSerializer(product, context={"request": request}).data)

    serializer = AdminProductSerializer(product, data=request.data, partial=request.method == "PATCH", context={"request": request})
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["POST"])
@permission_classes([IsAdminUser])
def admin_product_upload_image(request, slug):
    try:
        product = Product.objects.get(slug=slug)
    except Product.DoesNotExist:
        return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)

    image_file = request.FILES.get("image")
    if not image_file:
        return Response({"detail": "No image file provided"}, status=status.HTTP_400_BAD_REQUEST)

    variant = product.variants.first()
    if not variant:
        return Response({"detail": "Product has no variants"}, status=status.HTTP_400_BAD_REQUEST)

    # Remove existing primary images for this variant
    variant.images.filter(is_primary=True).update(is_primary=False)

    image = ProductImage.objects.create(
        variant=variant,
        image=image_file,
        alt_text=f"{product.name} image",
        is_primary=True,
    )

    return Response({
        "id": image.id,
        "url": image.url,
        "image_url": request.build_absolute_uri(image.url),
        "alt_text": image.alt_text,
        "is_primary": image.is_primary,
    }, status=status.HTTP_201_CREATED)
