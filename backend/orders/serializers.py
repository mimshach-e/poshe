from rest_framework import serializers

from products.serializers import ProductVariantSerializer

from .models import Cart, CartItem, Order, OrderItem


class CartVariantSerializer(ProductVariantSerializer):
    product = serializers.SerializerMethodField()

    class Meta(ProductVariantSerializer.Meta):
        fields = ProductVariantSerializer.Meta.fields + ["product"]

    def get_product(self, obj):
        product = obj.product
        return {
            "id": product.id,
            "name": product.name,
            "slug": product.slug,
        }


class CartItemSerializer(serializers.ModelSerializer):
    variant = CartVariantSerializer(read_only=True)
    variant_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = CartItem
        fields = ["id", "variant", "variant_id", "quantity"]


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)

    class Meta:
        model = Cart
        fields = ["id", "user", "session_id", "items", "created_at", "updated_at"]


class CartAddItemSerializer(serializers.Serializer):
    variant_id = serializers.IntegerField()
    quantity = serializers.IntegerField(default=1, min_value=1)


class CartUpdateItemSerializer(serializers.Serializer):
    item_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=0)


class OrderItemSerializer(serializers.ModelSerializer):
    variant = ProductVariantSerializer(read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "variant", "quantity", "price"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "user",
            "total_amount",
            "subtotal",
            "shipping_cost",
            "tax_amount",
            "status",
            "shipping_address",
            "email",
            "delivery_method",
            "items",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["user", "created_at", "updated_at"]


class AdminOrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["status"]

    def validate_status(self, value):
        allowed = {choice[0] for choice in Order.STATUS_CHOICES}
        if value not in allowed:
            raise serializers.ValidationError("Invalid status.")
        return value


class CreateOrderSerializer(serializers.Serializer):
    shipping_address = serializers.JSONField()
    email = serializers.EmailField()
    delivery_method = serializers.ChoiceField(
        choices=[choice[0] for choice in Order.DELIVERY_CHOICES],
        default="personal",
    )

    def validate_shipping_address(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Expected an object")
        required = ["name", "address1", "city", "zip"]
        missing = [field for field in required if not value.get(field)]
        if missing:
            raise serializers.ValidationError(
                f"Missing required fields: {', '.join(missing)}"
            )
        return value
