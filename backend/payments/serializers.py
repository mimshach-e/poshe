from rest_framework import serializers


class CreateCheckoutSessionSerializer(serializers.Serializer):
    order_id = serializers.IntegerField()


class PaystackInitializeSerializer(serializers.Serializer):
    order_id = serializers.IntegerField()
    phone_number = serializers.CharField(max_length=20, required=False, allow_blank=True)
    provider = serializers.ChoiceField(
        choices=["mtn", "vodafone", "airteltigo"],
        required=False,
        allow_blank=True,
    )
