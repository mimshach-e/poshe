from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.db.models import Sum
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response

from products.models import Product, ProductVariant

from .models import Cart, CartItem, Order, OrderItem
from .serializers import (
    AdminOrderStatusSerializer,
    CartAddItemSerializer,
    CartSerializer,
    CartUpdateItemSerializer,
    CreateOrderSerializer,
    OrderSerializer,
)

MONEY = Decimal("0.01")


def get_or_create_cart(request):
    user = request.user if request.user.is_authenticated else None
    header_session_id = (request.META.get("HTTP_X_SESSION_ID") or "").strip()

    if user:
        cart, _ = Cart.objects.get_or_create(user=user)
    else:
        session_id = header_session_id[:100] if header_session_id else None
        if not session_id:
            if not request.session.session_key:
                request.session.save()
            session_id = request.session.session_key
        cart, _ = Cart.objects.get_or_create(session_id=session_id, defaults={"session_id": session_id})

    if cart.user is None and user:
        cart.user = user
        cart.save(update_fields=["user"])
    return cart


@api_view(["GET"])
@permission_classes([AllowAny])
def cart_detail(request):
    cart = get_or_create_cart(request)
    return Response(CartSerializer(cart).data)


@api_view(["POST"])
@permission_classes([AllowAny])
def cart_add_item(request):
    serializer = CartAddItemSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    variant = get_object_or_404(ProductVariant, id=serializer.validated_data["variant_id"])
    cart = get_or_create_cart(request)
    quantity = serializer.validated_data["quantity"]

    if not variant.available_for_sale:
        return Response({"error": "This variant is out of stock"}, status=status.HTTP_400_BAD_REQUEST)

    cart_item, _ = CartItem.objects.get_or_create(cart=cart, variant=variant, defaults={"quantity": 0})
    new_quantity = cart_item.quantity + quantity
    if new_quantity > variant.stock_quantity:
        return Response(
            {"error": f"Only {variant.stock_quantity} item(s) available"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    cart_item.quantity = new_quantity
    cart_item.save(update_fields=["quantity"])
    return Response(CartSerializer(cart).data)


@api_view(["POST"])
@permission_classes([AllowAny])
def cart_update_item(request):
    serializer = CartUpdateItemSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    cart = get_or_create_cart(request)
    item = get_object_or_404(CartItem, id=serializer.validated_data["item_id"], cart=cart)
    quantity = serializer.validated_data["quantity"]

    if quantity == 0:
        item.delete()
    else:
        if quantity > item.variant.stock_quantity:
            return Response(
                {"error": f"Only {item.variant.stock_quantity} item(s) available"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        item.quantity = quantity
        item.save(update_fields=["quantity"])

    return Response(CartSerializer(cart).data)


@api_view(["DELETE"])
@permission_classes([AllowAny])
def cart_remove_item(request, item_id):
    cart = get_or_create_cart(request)
    item = get_object_or_404(CartItem, id=item_id, cart=cart)
    item.delete()
    return Response(CartSerializer(cart).data)


@api_view(["POST"])
@permission_classes([AllowAny])
@transaction.atomic
def create_order(request):
    cart = get_or_create_cart(request)
    items = list(cart.items.select_related("variant__product"))
    if not items:
        return Response({"error": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST)

    serializer = CreateOrderSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    variant_ids = [item.variant_id for item in items]
    locked_variants = {
        variant.id: variant
        for variant in ProductVariant.objects.select_for_update().filter(id__in=variant_ids)
    }

    subtotal = Decimal("0")
    for item in items:
        variant = locked_variants.get(item.variant_id)
        if variant is None or not variant.available_for_sale or variant.stock_quantity < item.quantity:
            return Response({"error": f"Not enough stock for {item.variant}"}, status=status.HTTP_400_BAD_REQUEST)
        subtotal += variant.price * item.quantity

    shipping_cost = Decimal("0") if subtotal >= Decimal("100") else Decimal("9.99")
    tax_amount = (subtotal * Decimal("0.08")).quantize(MONEY, rounding=ROUND_HALF_UP)
    total = (subtotal + shipping_cost + tax_amount).quantize(MONEY, rounding=ROUND_HALF_UP)

    order = Order.objects.create(
        user=request.user if request.user.is_authenticated else None,
        total_amount=total,
        subtotal=subtotal,
        shipping_cost=shipping_cost,
        tax_amount=tax_amount,
        shipping_address=serializer.validated_data["shipping_address"],
        email=serializer.validated_data["email"],
        delivery_method=serializer.validated_data.get("delivery_method", "personal"),
    )

    for item in items:
        variant = locked_variants[item.variant_id]
        OrderItem.objects.create(order=order, variant=variant, quantity=item.quantity, price=variant.price)
        variant.stock_quantity -= item.quantity
        variant.available_for_sale = variant.stock_quantity > 0
        variant.save(update_fields=["stock_quantity", "available_for_sale"])

    cart.items.all().delete()
    return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def order_list(request):
    orders = Order.objects.filter(user=request.user).prefetch_related("items__variant__product")
    return Response(OrderSerializer(orders, many=True).data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def order_detail(request, order_id):
    order = get_object_or_404(Order.objects.prefetch_related("items__variant__product"), id=order_id, user=request.user)
    return Response(OrderSerializer(order).data)


@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_orders(request):
    orders = Order.objects.prefetch_related("items__variant__product").all()
    return Response(OrderSerializer(orders, many=True).data)


@api_view(["GET", "PATCH"])
@permission_classes([IsAdminUser])
def admin_order_detail(request, order_id):
    order = get_object_or_404(Order.objects.prefetch_related("items__variant__product"), id=order_id)

    if request.method == "GET":
        return Response(OrderSerializer(order).data)

    serializer = AdminOrderStatusSerializer(order, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(OrderSerializer(order).data)


@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_stats(request):
    total_orders = Order.objects.count()
    total_sales = Order.objects.aggregate(total=Sum("total_amount"))["total"] or 0
    total_products = Product.objects.count()
    low_stock_variants = (
        ProductVariant.objects.select_related("product")
        .filter(stock_quantity__lte=5, available_for_sale=True)
        .order_by("stock_quantity", "product__name")[:8]
    )
    pending_orders = Order.objects.filter(status="pending").count()
    recent_orders = Order.objects.prefetch_related("items__variant__product").order_by("-created_at")[:6]

    return Response(
        {
            "total_orders": total_orders,
            "total_sales": float(total_sales),
            "total_products": total_products,
            "low_stock_items": ProductVariant.objects.filter(stock_quantity__lte=5, available_for_sale=True).count(),
            "pending_orders": pending_orders,
            "recent_orders": OrderSerializer(recent_orders, many=True).data,
            "low_stock_variants": [
                {
                    "id": v.id,
                    "product_name": v.product.name,
                    "product_slug": v.product.slug,
                    "size": v.size,
                    "color": v.color,
                    "stock_quantity": v.stock_quantity,
                }
                for v in low_stock_variants
            ],
        }
    )
